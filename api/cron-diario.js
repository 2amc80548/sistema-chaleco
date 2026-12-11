import admin from 'firebase-admin'

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  })
}

const db = admin.firestore()

export default async function handler(req, res) {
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

  // Solo lo marca como "debe" si el día no existía ya (por ejemplo, si estaba "adelantado")
  if (!diaSnap.exists) {
    await diaRef.set({
      asignacion_id: config.asignacion_activa_id,
      chofer_nombre: config.chofer_actual_nombre,
      fecha: hoy,
      estado: 'debe',
      monto_bs: config.tarifa_diaria || 10,
    })
  }

  return res.status(200).json({ ok: true, fecha: hoy })
}