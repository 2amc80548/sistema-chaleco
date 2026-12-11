import { GoogleGenAI, Type } from '@google/genai'
import admin from 'firebase-admin'

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  })
}

const db = admin.firestore()
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const comprobanteSchema = {
  type: Type.OBJECT,
  properties: {
    es_comprobante: { type: Type.BOOLEAN },
    monto: { type: Type.NUMBER },
    fecha: { type: Type.STRING },
    nro_transaccion: { type: Type.STRING },
    destinatario: { type: Type.STRING },
    banco_origen: { type: Type.STRING },
    imagen_legible: { type: Type.BOOLEAN },
  },
  required: ['es_comprobante', 'monto', 'nro_transaccion', 'destinatario', 'imagen_legible'],
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' })

  try {
    const { imagenBase64, mimeType, imagenUrl } = req.body
    const configSnap = await db.doc('configuracion/general').get()
    const config = configSnap.data()

    if (!config || config.estado_chaleco !== 'asignado' || !config.asignacion_activa_id) {
      return res.status(400).json({ error: 'El chaleco no tiene un chofer asignado actualmente.' })
    }

    const { asignacion_activa_id, chofer_actual_nombre, tarifa_diaria, titular_cuenta, modelo_ia } = config

    let datosIA = null
    let errorIA = false

    try {
      const response = await ai.models.generateContent({
        model: modelo_ia || 'gemini-3.8-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Analiza esta captura de transferencia bancaria en Bolivia. Extrae monto, fecha (YYYY-MM-DD), número de transacción/referencia, destinatario y banco. Si está borrosa o no es comprobante, marca imagen_legible o es_comprobante en false.',
              },
              { inlineData: { data: imagenBase64, mimeType: mimeType || 'image/jpeg' } },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: comprobanteSchema,
          temperature: 0.1,
        },
      })
      datosIA = JSON.parse(response.text)
    } catch (err) {
      errorIA = true
    }

    if (errorIA || !datosIA?.es_comprobante || !datosIA?.imagen_legible) {
      await db.collection('pagos').add({
        asignacion_id: asignacion_activa_id,
        chofer_nombre: chofer_actual_nombre,
        monto: datosIA?.monto || 0,
        nro_transaccion: datosIA?.nro_transaccion || `REV_${Date.now()}`,
        imagen_url: imagenUrl,
        estado: 'pendiente_revision',
        motivo_revision: errorIA ? 'IA no disponible temporalmente' : 'Captura borrosa o poco legible',
        creado_en: admin.firestore.FieldValue.serverTimestamp(),
      })

      return res.status(200).json({
        estado: 'pendiente_revision',
        mensaje: 'Comprobante recibido. Quedó en revisión para aprobación del administrador.',
      })
    }

    // Verificar comprobante duplicado
    const dupSnap = await db
      .collection('pagos')
      .where('nro_transaccion', '==', datosIA.nro_transaccion.trim())
      .limit(1)
      .get()

    if (!dupSnap.empty) {
      return res.status(400).json({
        estado: 'rechazado',
        mensaje: `Este comprobante (Op. ${datosIA.nro_transaccion}) ya fue registrado antes.`,
      })
    }

    const diasPagados = Math.floor(datosIA.monto / tarifa_diaria)
    if (diasPagados < 1) {
      return res.status(400).json({
        estado: 'rechazado',
        mensaje: `El monto (${datosIA.monto} Bs) es menor a la tarifa diaria de ${tarifa_diaria} Bs.`,
      })
    }

    // Validar nombre parcial del titular
    const primerNombreTitular = (titular_cuenta || '').toLowerCase().trim().split(' ')[0]
    const destinatarioLeido = (datosIA.destinatario || '').toLowerCase()
    if (primerNombreTitular && !destinatarioLeido.includes(primerNombreTitular)) {
      await db.collection('pagos').add({
        asignacion_id: asignacion_activa_id,
        chofer_nombre: chofer_actual_nombre,
        monto: datosIA.monto,
        nro_transaccion: datosIA.nro_transaccion.trim(),
        imagen_url: imagenUrl,
        estado: 'pendiente_revision',
        motivo_revision: `Destinatario (${datosIA.destinatario}) no coincide con ${titular_cuenta}`,
        creado_en: admin.firestore.FieldValue.serverTimestamp(),
      })

      return res.status(200).json({
        estado: 'pendiente_revision',
        mensaje: 'Enviado a revisión porque el destinatario no coincide con el titular.',
      })
    }

    // Obtener días de la asignación y ordenar en memoria (sin índice compuesto)
    const diasSnap = await db
      .collection('dias_registro')
      .where('asignacion_id', '==', asignacion_activa_id)
      .get()

    const todosDias = []
    diasSnap.forEach((doc) => todosDias.push({ ref: doc.ref, ...doc.data() }))
    todosDias.sort((a, b) => a.fecha.localeCompare(b.fecha))

    const deudas = todosDias.filter((d) => d.estado === 'debe').slice(0, diasPagados)
    const batch = db.batch()
    const pagoRef = db.collection('pagos').doc()
    const diasCubiertos = []

    for (const deuda of deudas) {
      batch.update(deuda.ref, { estado: 'pagado', monto_bs: tarifa_diaria, pago_id: pagoRef.id })
      diasCubiertos.push(deuda.fecha)
    }

    const restantes = diasPagados - diasCubiertos.length
    if (restantes > 0) {
      const ultimaFecha = todosDias.length
        ? todosDias[todosDias.length - 1].fecha
        : new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date())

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
            monto_bs: tarifa_diaria,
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
      nro_transaccion: datosIA.nro_transaccion.trim(),
      banco_origen: datosIA.banco_origen || 'Banco',
      imagen_url: imagenUrl,
      estado: 'aprobado',
      dias_cubiertos: diasCubiertos,
      creado_en: admin.firestore.FieldValue.serverTimestamp(),
    })

    await batch.commit()

    return res.status(200).json({
      estado: 'aprobado',
      mensaje: `Pago de ${datosIA.monto} Bs aprobado. Cubre ${diasPagados} día(s): ${diasCubiertos.join(', ')}.`,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'Error interno al procesar el comprobante.' })
  }
}