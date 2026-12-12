import { getApps, initializeApp, cert } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

function obtenerFirestoreAdmin() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) throw new Error('Falta FIREBASE_SERVICE_ACCOUNT')
    const serviceAccount = JSON.parse(raw)
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n')
    }
    initializeApp({
      credential: cert(serviceAccount),
    })
  }
  return getFirestore()
}

export default async function handler(req, res) {
  try {
    const db = obtenerFirestoreAdmin()
    const configSnap = await db.doc('configuracion/general').get()
    const config = configSnap.data()

    if (!config || config.estado_chaleco !== 'asignado' || !config.asignacion_activa_id) {
      return res.status(200).json({ mensaje: 'Chaleco guardado, no se genera cobro hoy.' })
    }

    const hoy = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())

    const diaId = `${config.asignacion_activa_id}_${hoy}`
    const diaRef = db.doc(`dias_registro/${diaId}`)
    const diaSnap = await diaRef.get()

    if (!diaSnap.exists) {
      await diaRef.set({
        asignacion_id: config.asignacion_activa_id,
        chofer_nombre: config.chofer_actual_nombre,
        fecha: hoy,
        estado: 'debe',
        monto_bs: config.tarifa_diaria || 10,
      })
    } else if (diaSnap.data().estado === 'adelantado') {
      await diaRef.update({ estado: 'pagado' })
    }

    return res.status(200).json({ ok: true, fecha: hoy })
  } catch (error) {
    console.error('Error en cron-diario:', error)
    return res.status(500).json({ error: error.message })
  }
}
