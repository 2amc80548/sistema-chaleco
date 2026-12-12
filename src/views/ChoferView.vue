<template>
  <div class="min-h-screen bg-stone-100 text-stone-900 pb-12 selection:bg-stone-900 selection:text-white">
    <!-- Barra superior minimalista -->
    <header class="bg-white border-b border-stone-200/80 sticky top-0 z-20">
      <div class="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <span class="w-2.5 h-2.5 rounded-full" :class="config?.estado_chaleco === 'asignado' ? 'bg-emerald-600' : 'bg-stone-400'"></span>
          <span class="font-semibold tracking-tight text-sm text-stone-800">Control de Chaleco</span>
        </div>
        <span v-if="config?.tarifa_diaria" class="text-xs font-medium bg-stone-100 text-stone-600 px-2.5 py-1 rounded-md tabular-nums">
          Tarifa: {{ config.tarifa_diaria }} Bs/día
        </span>
      </div>
    </header>

    <main class="max-w-md mx-auto px-4 pt-5 space-y-5">
      <!-- 1. Skeleton de carga inicial -->
      <div v-if="cargandoInicial" class="space-y-4 animate-pulse">
        <div class="h-7 w-48 bg-stone-200 rounded-md"></div>
        <div class="h-32 bg-white rounded-2xl border border-stone-200/60"></div>
        <div class="h-64 bg-white rounded-2xl border border-stone-200/60"></div>
      </div>

      <!-- 2. Estado: Chaleco guardado (Sin chofer activo) -->
      <div v-else-if="config?.estado_chaleco !== 'asignado'" class="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3 mt-6">
        <div class="w-12 h-12 rounded-xl bg-stone-100 text-stone-600 mx-auto flex items-center justify-center">
          <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>
        <h1 class="text-lg font-semibold text-stone-900">Chaleco en resguardo</h1>
        <p class="text-sm text-stone-500 leading-relaxed">
          Actualmente este chaleco no tiene un conductor asignado y no está generando cobros diarios.
        </p>
      </div>

      <!-- 3. Vista activa del chofer -->
      <template v-else>
        <!-- Saludo -->
        <div>
          <p class="text-xs uppercase tracking-wider text-stone-500 font-medium">Conductor activo</p>
          <h1 class="text-2xl font-bold tracking-tight text-stone-900 mt-0.5">
            Bienvenido, {{ config.chofer_actual_nombre }}
          </h1>
        </div>

        <!-- Tarjeta de Estado Financiero -->
        <section class="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-2xs">
          <div>
            <span class="text-xs font-medium text-stone-500">Estado de cuenta</span>
            <div class="mt-1 flex items-baseline gap-2">
              <span
                class="text-3xl font-bold tracking-tight tabular-nums"
                :class="resumen.deudaBs > 0 ? 'text-rose-600' : resumen.adelantados > 0 ? 'text-sky-700' : 'text-emerald-700'"
              >
                {{ resumen.deudaBs > 0 ? `Debes ${resumen.deudaBs} Bs` : resumen.adelantados > 0 ? `${resumen.adelantados} días a favor` : 'Al día' }}
              </span>
            </div>
            <p class="text-xs text-stone-500 mt-1.5">
              <template v-if="resumen.diasDebe > 0">
                Corresponde a {{ resumen.diasDebe }} {{ resumen.diasDebe === 1 ? 'día pendiente' : 'días pendientes' }} de pago.
              </template>
              <template v-else-if="resumen.adelantados > 0">
                Tienes cubierto hasta el {{ formatearFechaCorta(resumen.ultimoDiaCubierto) }}.
              </template>
              <template v-else>
                No tienes saldos pendientes hasta hoy.
              </template>
            </p>
          </div>

          <!-- Progreso de subida y validación con IA -->
          <div v-if="subiendoPago" class="mt-4 bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2.5">
            <div class="flex items-center justify-between text-xs font-medium">
              <span class="text-stone-800 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                {{ pasosSubida[pasoActualSubida].texto }}
              </span>
              <span class="text-stone-500 tabular-nums">{{ pasosSubida[pasoActualSubida].porcentaje }}%</span>
            </div>
            <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
              <div
                class="h-full bg-stone-900 transition-all duration-500 ease-out"
                :style="{ width: pasosSubida[pasoActualSubida].porcentaje + '%' }"
              ></div>
            </div>
            <p class="text-[11px] text-stone-500">No cierres esta ventana, estamos verificando tu comprobante...</p>
          </div>

          <!-- Alerta de resultado tras subir -->
          <div
            v-if="alertaResultado"
            class="mt-4 rounded-xl p-3.5 text-xs leading-relaxed border flex items-start justify-between gap-2"
            :class="{
              'bg-emerald-50 border-emerald-200 text-emerald-900': alertaResultado.tipo === 'aprobado',
              'bg-amber-50 border-amber-200 text-amber-900': alertaResultado.tipo === 'pendiente_revision',
              'bg-rose-50 border-rose-200 text-rose-900': alertaResultado.tipo === 'error',
            }"
          >
            <span>{{ alertaResultado.mensaje }}</span>
            <button @click="alertaResultado = null" class="font-bold opacity-60 hover:opacity-100">✕</button>
          </div>

          <!-- Botones principales de acción -->
          <div class="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 gap-2.5">
            <button
              v-if="config.qr_cobro_url"
              @click="mostrarModalQR = true"
              class="w-full flex items-center justify-center gap-2 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-xl transition shadow-2xs"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h6v6H3V3zm12 0h6v6h-6V3zM3 15h6v6H3v-6zm12 3h3v3h-3v-3zm3-3h3v3h-3v-3zm-3 0h.01" />
              </svg>
              Ver QR para pagar
            </button>

            <label
              class="w-full cursor-pointer flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-xl transition shadow-2xs"
              :class="{ 'opacity-50 pointer-events-none': subiendoPago }"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Subir comprobante de pago
              <input type="file" accept="image/*" class="hidden" @change="procesarComprobante" :disabled="subiendoPago" />
            </label>

            <button
              v-if="puedePedirDiaLibreHoy"
              @click="mostrarModalDiaLibre = true"
              class="w-full flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 font-medium text-xs py-2.5 px-4 rounded-xl transition"
            >
              Hoy no trabajaré (Enviar evidencia)
            </button>
            <p v-else-if="horaActualBolivia() >= 10" class="text-[11px] text-center text-stone-400 pt-1">
              El horario para reportar día sin trabajo cerró a las 10:00 AM.
            </p>
          </div>
        </section>

        <!-- Calendario Mensual -->
        <section class="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-2xs space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-semibold text-sm text-stone-900 capitalize">{{ nombreMesActual }}</h2>
            <div class="flex items-center gap-1">
              <button @click="cambiarMes(-1)" class="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600" aria-label="Mes anterior">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button @click="cambiarMes(1)" class="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600" aria-label="Mes siguiente">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Cabecera días semana -->
          <div class="grid grid-cols-7 text-center text-[11px] font-medium text-stone-400">
            <span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span><span>Sá</span><span>Do</span>
          </div>

          <!-- Grilla de días -->
          <div class="grid grid-cols-7 gap-1.5">
            <div v-for="n in offsetPrimerDia" :key="'empty-' + n" class="aspect-square"></div>
            <button
              v-for="dia in diasDelMes"
              :key="dia.fecha"
              @click="diaSeleccionado = dia.registro || { fecha: dia.fecha, estado: 'sin_registro' }"
              class="aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-semibold tabular-nums transition relative border"
              :class="claseEstadoDia(dia.registro?.estado, dia.fecha === hoy)"
            >
              <span>{{ dia.numero }}</span>
              <span v-if="dia.fecha === hoy" class="w-1 h-1 rounded-full bg-current mt-0.5"></span>
            </button>
          </div>

          <!-- Leyenda compacta -->
          <div class="pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 text-[11px] text-stone-600">
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-emerald-100 border border-emerald-300"></span> Pagado</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-sky-100 border border-sky-300"></span> Adelantado</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-rose-100 border border-rose-300"></span> Debe (10 Bs)</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-amber-100 border border-amber-300"></span> En revisión</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-stone-200 border border-stone-300"></span> Día libre (0 Bs)</div>
          </div>

          <!-- Detalle rápido al tocar un día -->
          <div v-if="diaSeleccionado" class="bg-stone-50 rounded-xl p-3 border border-stone-200/80 flex items-center justify-between text-xs">
            <div>
              <p class="font-semibold text-stone-800">{{ formatearFechaCorta(diaSeleccionado.fecha) }}</p>
              <p class="text-stone-500 mt-0.5">{{ textoEstadoDia(diaSeleccionado.estado) }}</p>
            </div>
            <button @click="diaSeleccionado = null" class="text-stone-400 hover:text-stone-700 px-2">Cerrar</button>
          </div>
        </section>
      </template>
    </main>

    <!-- MODAL: QR Fijo Grande + Descargar -->
    <div v-if="mostrarModalQR" class="fixed inset-0 bg-stone-900/60 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4">
      <div class="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base text-stone-900">QR para transferencia</h3>
          <button @click="mostrarModalQR = false" class="text-stone-400 hover:text-stone-700 text-sm font-bold px-2 py-1">✕</button>
        </div>

        <div class="bg-stone-50 border border-stone-200 rounded-xl p-4 flex flex-col items-center">
          <img :src="config.qr_cobro_url" alt="QR de cobro" class="w-64 h-64 object-contain rounded-lg bg-white p-1" />
          <p v-if="config.titular_cuenta" class="text-xs font-semibold text-stone-700 mt-3">
            Titular: {{ config.titular_cuenta }}
          </p>
        </div>

        <button
          @click="descargarQR"
          class="w-full flex items-center justify-center gap-2 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-xl transition"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {{ qrDescargado ? 'QR descargado ✓' : 'Descargar QR' }}
        </button>
      </div>
    </div>

    <!-- MODAL: Reportar Día Libre (Cámara en vivo) -->
    <div v-if="mostrarModalDiaLibre" class="fixed inset-0 bg-stone-900/50 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4">
      <div class="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-xl">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base text-stone-900">Reportar día sin trabajo</h3>
          <button @click="mostrarModalDiaLibre = false" class="text-stone-400 hover:text-stone-700 text-sm font-bold">✕</button>
        </div>

        <p class="text-xs text-stone-500 leading-relaxed">
          Toma una foto en el momento (ej. chaleco guardado o moto en taller) y escribe el motivo. Quedará sujeto a aprobación del administrador.
        </p>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-stone-700 mb-1">Motivo</label>
            <input
              v-model="motivoDiaLibre"
              type="text"
              placeholder="Ej. Mantenimiento de moto / asunto familiar"
              class="w-full text-sm border border-stone-300 rounded-xl px-3 py-2 focus:outline-none focus:border-stone-900"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-stone-700 mb-1">Foto de evidencia (Cámara)</label>
            <label class="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-xl p-4 cursor-pointer hover:bg-stone-50">
              <img v-if="previewDiaLibre" :src="previewDiaLibre" class="h-32 object-cover rounded-lg mb-2" />
              <span class="text-xs font-semibold text-stone-700">
                {{ previewDiaLibre ? 'Tomar otra foto' : 'Abrir cámara del celular' }}
              </span>
              <input type="file" accept="image/*" capture="environment" class="hidden" @change="capturarFotoDiaLibre" />
            </label>
          </div>
        </div>

        <button
          @click="enviarSolicitudDiaLibre"
          :disabled="enviandoDiaLibre || !motivoDiaLibre.trim() || !fotoDiaLibreBase64"
          class="w-full bg-stone-900 disabled:bg-stone-300 text-white font-semibold text-sm py-3 rounded-xl transition"
        >
          {{ enviandoDiaLibre ? 'Enviando solicitud...' : 'Enviar solicitud de hoy' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { doc, collection, query, where, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { hoyBolivia, formatearFechaCorta, comprimirImagen, horaActualBolivia } from '../utils/helpers'

const cargandoInicial = ref(true)
const config = ref(null)
const registrosDias = ref([])
const hoy = hoyBolivia()

// Navegación del calendario
const fechaVista = ref(new Date())
const diaSeleccionado = ref(null)

// Estados de subida de comprobante con feedback por pasos
const subiendoPago = ref(false)
const pasoActualSubida = ref(0)
const pasosSubida = [
  { texto: 'Optimizando captura de pantalla...', porcentaje: 30 },
  { texto: 'Leyendo datos del banco...', porcentaje: 68 },
  { texto: 'Actualizando tu calendario...', porcentaje: 92 },
]
const alertaResultado = ref(null)

// Modales
const mostrarModalQR = ref(false)
const qrDescargado = ref(false)
const mostrarModalDiaLibre = ref(false)
const motivoDiaLibre = ref('')
const previewDiaLibre = ref(null)
const fotoDiaLibreBase64 = ref(null)
const enviandoDiaLibre = ref(false)

let unsubConfig = null
let unsubDias = null

onMounted(() => {
  unsubConfig = onSnapshot(doc(db, 'configuracion', 'general'), (snap) => {
    config.value = snap.exists() ? snap.data() : { estado_chaleco: 'guardado' }
    cargandoInicial.value = false

    if (unsubDias) unsubDias()
    if (config.value?.estado_chaleco === 'asignado' && config.value?.asignacion_activa_id) {
      const q = query(
        collection(db, 'dias_registro'),
        where('asignacion_id', '==', config.value.asignacion_activa_id)
      )
      unsubDias = onSnapshot(q, (diasSnap) => {
        const lista = []
        diasSnap.forEach((d) => lista.push({ id: d.id, ...d.data() }))
        lista.sort((a, b) => a.fecha.localeCompare(b.fecha))
        registrosDias.value = lista
      })
    } else {
      registrosDias.value = []
    }
  })
})

onUnmounted(() => {
  if (unsubConfig) unsubConfig()
  if (unsubDias) unsubDias()
})

// Cálculo en vivo de deuda y días adelantados
const resumen = computed(() => {
  const tarifa = config.value?.tarifa_diaria || 10
  const diasDebe = registrosDias.value.filter((d) => d.estado === 'debe').length
  const adelantadosList = registrosDias.value.filter((d) => d.estado === 'adelantado')
  const ultimoDiaCubierto = adelantadosList.length
    ? adelantadosList[adelantadosList.length - 1].fecha
    : null

  return {
    diasDebe,
    deudaBs: diasDebe * tarifa,
    adelantados: adelantadosList.length,
    ultimoDiaCubierto,
  }
})

// Permite pedir día libre solo antes de las 10:00 AM (hora Bolivia)
const puedePedirDiaLibreHoy = computed(() => {
  if (horaActualBolivia() >= 10) return false

  const regHoy = registrosDias.value.find((d) => d.fecha === hoy)
  if (!regHoy) return true
  return regHoy.estado === 'debe'
})

// Helpers del calendario mensual
const nombreMesActual = computed(() =>
  fechaVista.value.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })
)

const offsetPrimerDia = computed(() => {
  const primerDia = new Date(fechaVista.value.getFullYear(), fechaVista.value.getMonth(), 1).getDay()
  return primerDia === 0 ? 6 : primerDia - 1
})

const diasDelMes = computed(() => {
  const year = fechaVista.value.getFullYear()
  const month = fechaVista.value.getMonth()
  const totalDias = new Date(year, month + 1, 0).getDate()
  const mapaRegistros = Object.fromEntries(registrosDias.value.map((r) => [r.fecha, r]))

  const lista = []
  for (let d = 1; d <= totalDias; d++) {
    const fechaStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    lista.push({
      numero: d,
      fecha: fechaStr,
      registro: mapaRegistros[fechaStr] || null,
    })
  }
  return lista
})

function cambiarMes(delta) {
  fechaVista.value = new Date(fechaVista.value.getFullYear(), fechaVista.value.getMonth() + delta, 1)
}

function claseEstadoDia(estado, esHoy) {
  const anillo = esHoy ? 'ring-2 ring-stone-900 ring-offset-1' : ''
  switch (estado) {
    case 'pagado':
      return `bg-emerald-100 text-emerald-900 border-emerald-300 ${anillo}`
    case 'adelantado':
      return `bg-sky-100 text-sky-900 border-sky-300 ${anillo}`
    case 'debe':
      return `bg-rose-100 text-rose-900 border-rose-300 ${anillo}`
    case 'pendiente_libre':
      return `bg-amber-100 text-amber-900 border-amber-300 ${anillo}`
    case 'libre':
      return `bg-stone-200 text-stone-700 border-stone-300 ${anillo}`
    default:
      return `bg-stone-50 text-stone-400 border-transparent ${anillo}`
  }
}

function textoEstadoDia(estado) {
  const textos = {
    pagado: 'Día trabajado y pagado (10 Bs)',
    adelantado: 'Día cubierto por pago adelantado',
    debe: 'Pendiente de pago (10 Bs)',
    pendiente_libre: 'Solicitud de día libre en revisión',
    libre: 'Día sin trabajo aprobado (0 Bs)',
    sin_registro: 'Sin actividad registrada',
  }
  return textos[estado] || 'Sin actividad'
}

// Descargar imagen del QR directamente en el celular
async function descargarQR() {
  const url = config.value?.qr_cobro_url
  if (!url) return

  try {
    const resp = await fetch(url)
    const blob = await resp.blob()
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = 'QR-pago-chaleco.jpg'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(blobUrl)
  } catch {
    const link = document.createElement('a')
    link.href = url
    link.download = 'QR-pago-chaleco.jpg'
    link.click()
  }

  qrDescargado.value = true
  setTimeout(() => {
    qrDescargado.value = false
  }, 2500)
}

// Subida y validación de comprobante
async function procesarComprobante(e) {
  const archivo = e.target.files?.[0]
  if (!archivo) return

  subiendoPago.value = true
  alertaResultado.value = null
  pasoActualSubida.value = 0

  try {
    const { base64, dataUrl, mimeType } = await comprimirImagen(archivo)
    pasoActualSubida.value = 1

    const res = await fetch('/api/validar-pago', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imagenBase64: base64,
        mimeType,
        imagenUrl: dataUrl,
      }),
    })

    pasoActualSubida.value = 2
    const textoRespuesta = await res.text()
    let data = {}
    try {
      data = JSON.parse(textoRespuesta)
    } catch {
      throw new Error(`Error del servidor (${res.status}). Revisa las variables y Logs en Vercel.`)
    }

    if (!res.ok) {
      alertaResultado.value = {
        tipo: 'error',
        mensaje: data.mensaje || data.error || `No se pudo validar el comprobante (${res.status}).`,
      }
    } else {
      alertaResultado.value = { tipo: data.estado, mensaje: data.mensaje }
    }
  } catch (err) {
    alertaResultado.value = {
      tipo: 'error',
      mensaje:
        err.message && err.message !== 'Failed to fetch'
          ? err.message
          : 'Error de conexión. Revisa tu internet e intenta nuevamente.',
    }
  } finally {
    subiendoPago.value = false
    e.target.value = ''
  }
}

// Captura de cámara para día libre
async function capturarFotoDiaLibre(e) {
  const archivo = e.target.files?.[0]
  if (!archivo) return
  const { dataUrl } = await comprimirImagen(archivo, 720, 0.72)
  previewDiaLibre.value = dataUrl
  fotoDiaLibreBase64.value = dataUrl
}

async function enviarSolicitudDiaLibre() {
  if (!config.value?.asignacion_activa_id) return
  enviandoDiaLibre.value = true

  try {
    const asigId = config.value.asignacion_activa_id
    const diaDocId = `${asigId}_${hoy}`

    await setDoc(
      doc(db, 'dias_registro', diaDocId),
      {
        asignacion_id: asigId,
        chofer_nombre: config.value.chofer_actual_nombre,
        fecha: hoy,
        estado: 'pendiente_libre',
        monto_bs: 0,
        dia_libre_info: {
          motivo: motivoDiaLibre.value.trim(),
          foto_url: fotoDiaLibreBase64.value,
          solicitado_en: new Date().toISOString(),
        },
      },
      { merge: true }
    )

    mostrarModalDiaLibre.value = false
    motivoDiaLibre.value = ''
    previewDiaLibre.value = null
    fotoDiaLibreBase64.value = null
    alertaResultado.value = {
      tipo: 'pendiente_revision',
      mensaje: 'Solicitud enviada. El administrador revisará tu evidencia.',
    }
  } finally {
    enviandoDiaLibre.value = false
  }
}
</script>
