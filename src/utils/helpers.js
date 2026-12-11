// Devuelve la fecha actual en Bolivia en formato YYYY-MM-DD
export function hoyBolivia() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

// Formatea YYYY-MM-DD a texto legible (ej. "11 dic 2026")
export function formatearFechaCorta(fechaStr) {
  if (!fechaStr) return ''
  const [y, m, d] = fechaStr.split('-')
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${parseInt(d, 10)} ${meses[parseInt(m, 10) - 1]} ${y}`
}

// Comprime una imagen en el navegador antes de enviarla a la API
export function comprimirImagen(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target.result
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width)
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        const base64 = dataUrl.split(',')[1]
        resolve({ base64, dataUrl, mimeType: 'image/jpeg' })
      }
      img.onerror = reject
    }
    reader.onerror = reject
  })
}

// Devuelve la hora actual en Bolivia (0 a 23)
export function horaActualBolivia() {
  const horaStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/La_Paz',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date())
  return parseInt(horaStr, 10)
}