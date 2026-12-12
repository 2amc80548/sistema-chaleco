import { GoogleGenAI, Type } from '@google/genai'
import { getApps, initializeApp, cert } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

function obtenerFirestoreAdmin() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) {
      throw new Error('Falta la variable FIREBASE_SERVICE_ACCOUNT en Vercel.')
    }

    let serviceAccount
    try {
      serviceAccount = JSON.parse(raw)
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT en Vercel no es un JSON válido.')
    }

    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n')
    }

    initializeApp({
      credential: cert(serviceAccount),
    })
  }
  return getFirestore()
}

const comprobanteSchema = {
  type: Type.OBJECT,
  properties: {
    es_comprobante: { type: Type.BOOLEAN },
    monto: { type: Type.NUMBER },
    fecha: { type: Type.STRING, description: 'Fecha exacta del comprobante convertida a YYYY-MM-DD' },
    nro_transaccion: { type: Type.STRING },
    destinatario: { type: Type.STRING },
    banco_origen: { type: Type.STRING },
    imagen_legible: { type: Type.BOOLEAN },
  },
  required: ['es_comprobante', 'monto', 'fecha', 'nro_transaccion', 'destinatario', 'imagen_legible'],
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const db = obtenerFirestoreAdmin()

    const apiKeyLimpia = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '')
    if (!apiKeyLimpia) {
      return res.status(500).json({ error: 'Falta la variable GEMINI_API_KEY en Vercel.' })
    }

    const ai = new GoogleGenAI({ apiKey: apiKeyLimpia })
    const { imagenBase64, mimeType, imagenUrl } = req.body || {}

    if (!imagenBase64) {
      return res.status(400).json({ error: 'No se recibió ninguna imagen del comprobante.' })
    }

    const tipoMime = mimeType || 'image/jpeg'
    const imagenUrlFinal = imagenUrl || `data:${tipoMime};base64,${imagenBase64}`

    const configSnap = await db.doc('configuracion/general').get()
    const config = configSnap.data()

    if (!config || config.estado_chaleco !== 'asignado' || !config.asignacion_activa_id) {
      return res.status(400).json({ error: 'El chaleco no tiene un chofer asignado actualmente.' })
    }

    const { asignacion_activa_id, chofer_actual_nombre, tarifa_diaria, titular_cuenta } = config
    const tarifa = tarifa_diaria || 10

    const hoyBolivia = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())

    // Consulta la IA y los días actuales en paralelo
    const tareaIA = (async () => {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: 'Analiza esta captura de transferencia bancaria de Bolivia. Extrae monto en bolivianos, número de transacción/referencia, destinatario, banco y fecha. En Bolivia las fechas suelen venir como DD/MM/AAAA; conviértela obligatoriamente al formato exacto YYYY-MM-DD. Si está borrosa o no es comprobante, marca imagen_legible o es_comprobante en false.',
                },
                { inlineData: { data: imagenBase64, mimeType: tipoMime } },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: comprobanteSchema,
            temperature: 0,
          },
        })
        if (!response?.text) {
          throw new Error('La IA devolvió una respuesta vacía')
        }
        return { datosIA: JSON.parse(response.text), errorIA: false, detalleErrorIA: '' }
      } catch (err) {
        console.error('Error al consultar Gemini:', err)
        return {
          datosIA: null,
          errorIA: true,
          detalleErrorIA: err.message || 'IA no disponible temporalmente',
        }
      }
    })()

    const tareaDias = db
      .collection('dias_registro')
      .where('asignacion_id', '==', asignacion_activa_id)
      .get()

    const [resultadoIA, diasSnap] = await Promise.all([tareaIA, tareaDias])
    const { datosIA, errorIA, detalleErrorIA } = resultadoIA

    // 1. Si falla la IA o la imagen no es válida/legible -> revisión
    if (errorIA || !datosIA?.es_comprobante || !datosIA?.imagen_legible) {
      await db.collection('pagos').add({
        asignacion_id: asignacion_activa_id,
        chofer_nombre: chofer_actual_nombre,
        monto: datosIA?.monto || 0,
        nro_transaccion: datosIA?.nro_transaccion || `REV_${Date.now()}`,
        imagen_url: imagenUrlFinal,
        estado: 'pendiente_revision',
        motivo_revision: errorIA ? `Fallo IA: ${detalleErrorIA}` : 'Captura borrosa o no es un comprobante válido',
        creado_en: FieldValue.serverTimestamp(),
      })

      return res.status(200).json({
        estado: 'pendiente_revision',
        mensaje: 'No se pudo validar automáticamente esta imagen, por lo que entró a revisión del administrador.',
      })
    }

    // 2. Anti-duplicados por número de transacción
    const nroOp = (datosIA.nro_transaccion || '').trim()
    if (nroOp) {
      const dupSnap = await db
        .collection('pagos')
        .where('nro_transaccion', '==', nroOp)
        .limit(1)
        .get()

      if (!dupSnap.empty) {
        return res.status(400).json({
          estado: 'rechazado',
          mensaje: `Este comprobante (Op. ${nroOp}) ya fue registrado anteriormente.`,
        })
      }
    }

    // 3. Control de comprobantes antiguos (fecha distinta a hoy en Bolivia)
    const fechaLeida = (datosIA.fecha || '').trim()
    const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(fechaLeida)

    if (!fechaValida || fechaLeida !== hoyBolivia) {
      const esAntiguo = fechaValida && fechaLeida < hoyBolivia
      const motivoRevision = esAntiguo
        ? `Comprobante antiguo (fecha ${fechaLeida}, hoy es ${hoyBolivia})`
        : `Fecha del comprobante (${fechaLeida || 'no visible'}) no coincide con hoy (${hoyBolivia})`

      await db.collection('pagos').add({
        asignacion_id: asignacion_activa_id,
        chofer_nombre: chofer_actual_nombre,
        monto: datosIA.monto || 0,
        fecha_comprobante: fechaLeida || null,
        nro_transaccion: nroOp || `REV_${Date.now()}`,
        banco_origen: datosIA.banco_origen || 'Banco',
        imagen_url: imagenUrlFinal,
        estado: 'pendiente_revision',
        motivo_revision: motivoRevision,
        creado_en: FieldValue.serverTimestamp(),
      })

      return res.status(200).json({
        estado: 'pendiente_revision',
        mensaje: esAntiguo
          ? `Tu comprobante tiene una fecha anterior (${fechaLeida}). Por seguridad entró en revisión del administrador.`
          : 'No se pudo confirmar que la fecha del comprobante sea de hoy, por lo que entró en revisión del administrador.',
      })
    }

    // 4. Monto mínimo
    const diasPagados = Math.floor((datosIA.monto || 0) / tarifa)
    if (diasPagados < 1) {
      return res.status(400).json({
        estado: 'rechazado',
        mensaje: `El monto (${datosIA.monto} Bs) es menor a la tarifa diaria de ${tarifa} Bs.`,
      })
    }

    // 5. Verificar coincidencia parcial con el titular
    const primerNombreTitular = (titular_cuenta || '').toLowerCase().trim().split(' ')[0]
    const destinatarioLeido = (datosIA.destinatario || '').toLowerCase()
    if (primerNombreTitular && !destinatarioLeido.includes(primerNombreTitular)) {
      await db.collection('pagos').add({
        asignacion_id: asignacion_activa_id,
        chofer_nombre: chofer_actual_nombre,
        monto: datosIA.monto,
        fecha_comprobante: fechaLeida,
        nro_transaccion: nroOp || `REV_${Date.now()}`,
        banco_origen: datosIA.banco_origen || 'Banco',
        imagen_url: imagenUrlFinal,
        estado: 'pendiente_revision',
        motivo_revision: `Destinatario (${datosIA.destinatario}) no coincide con ${titular_cuenta}`,
        creado_en: FieldValue.serverTimestamp(),
      })

      return res.status(200).json({
        estado: 'pendiente_revision',
        mensaje: 'El destinatario del comprobante no coincide claramente con el titular, por lo que entró en revisión.',
      })
    }

    // 6. Aprobación automática y asignación de días
    const todosDias = []
    diasSnap.forEach((d) => todosDias.push({ ref: d.ref, ...d.data() }))
    todosDias.sort((a, b) => a.fecha.localeCompare(b.fecha))

    const deudas = todosDias.filter((d) => d.estado === 'debe').slice(0, diasPagados)
    const batch = db.batch()
    const pagoRef = db.collection('pagos').doc()
    const diasCubiertos = []

    for (const deuda of deudas) {
      batch.update(deuda.ref, { estado: 'pagado', monto_bs: tarifa, pago_id: pagoRef.id })
      diasCubiertos.push(deuda.fecha)
    }

    const restantes = diasPagados - diasCubiertos.length
    if (restantes > 0) {
      const ultimaFecha = todosDias.length ? todosDias[todosDias.length - 1].fecha : hoyBolivia
      let cursor = new Date(`${ultimaFecha}T12:00:00Z`)
      for (let i = 0; i < restantes; i++) {
        cursor.setUTCDate(cursor.getUTCDate() + 1)
        const fechaStr = cursor.toISOString().split('T')[0]
        const diaRef = db.doc(`dias_registro/${asignacion_activa_id}_${fechaStr}`)
        batch.set(
          diaRef,
          {
            asignacion_id: asignacion_activa_id,
            chofer_nombre: chofer_actual_nombre,
            fecha: fechaStr,
            estado: 'adelantado',
            monto_bs: tarifa,
            pago_id: pagoRef.id,
          },
          { merge: true }
        )
        diasCubiertos.push(fechaStr)
      }
    }

    batch.set(pagoRef, {
      asignacion_id: asignacion_activa_id,
      chofer_nombre: chofer_actual_nombre,
      monto: datosIA.monto,
      fecha_comprobante: fechaLeida,
      nro_transaccion: nroOp || `OP_${Date.now()}`,
      banco_origen: datosIA.banco_origen || 'Banco',
      imagen_url: imagenUrlFinal,
      estado: 'aprobado',
      dias_cubiertos: diasCubiertos,
      creado_en: FieldValue.serverTimestamp(),
    })

    await batch.commit()

    return res.status(200).json({
      estado: 'aprobado',
      monto: datosIA.monto,
      diasCubiertos,
      mensaje: `Pago de ${datosIA.monto} Bs aprobado. Cubre ${diasPagados} ${diasPagados === 1 ? 'día' : 'días'}: ${diasCubiertos.join(', ')}.`,
    })
  } catch (error) {
    console.error('Error en validar-pago:', error)
    return res.status(500).json({
      error: error.message || 'Error interno al procesar el comprobante.',
    })
  }
}
