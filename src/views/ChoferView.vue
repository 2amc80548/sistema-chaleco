<template>
  <div
    class="min-h-screen bg-slate-200/75 text-slate-900 pb-12 selection:bg-slate-900 selection:text-white"
  >
    <!-- Barra superior oscura elegante -->
    <header class="bg-slate-900 text-white sticky top-0 z-20 shadow-sm">
      <div class="max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <div
            class="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <span class="font-semibold tracking-tight text-sm">Control de Chaleco</span>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="eventoInstalacion"
            @click="instalarApp"
            class="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1.5 rounded-lg transition"
          >
            <svg
              class="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Instalar
          </button>
          <span
            v-if="config?.tarifa_diaria"
            class="text-[11px] font-medium bg-slate-800 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-lg tabular-nums"
          >
            {{ config.tarifa_diaria }} Bs/día
          </span>
        </div>
      </div>
    </header>

    <main class="max-w-md mx-auto px-4 pt-5 space-y-5">
      <!-- 1. Skeleton de carga inicial -->
      <div v-if="cargandoInicial" class="space-y-4 animate-pulse">
        <div class="h-8 w-52 bg-slate-300 rounded-lg"></div>
        <div class="h-44 bg-slate-800/80 rounded-2xl"></div>
        <div class="h-72 bg-white rounded-2xl border border-slate-200"></div>
      </div>

      <!-- 2. Estado: Chaleco guardado -->
      <div
        v-else-if="config?.estado_chaleco !== 'asignado'"
        class="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 mt-6 shadow-xs"
      >
        <div
          class="w-14 h-14 rounded-2xl bg-slate-100 text-slate-600 mx-auto flex items-center justify-center border border-slate-200"
        >
          <svg
            class="w-7 h-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="1.75"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        </div>
        <h1 class="text-lg font-bold text-slate-900">Chaleco en resguardo</h1>
        <p class="text-sm text-slate-500 leading-relaxed">
          Actualmente este chaleco no tiene un conductor asignado y no está generando cobros
          diarios.
        </p>
      </div>

      <!-- 3. Vista activa del chofer -->
      <template v-else>
        <!-- Saludo directo sin etiqueta previa -->
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">
          Bienvenido, {{ config.chofer_actual_nombre }}
        </h1>

        <!-- Tarjeta Principal de Estado (Contraste oscuro elegante) -->
        <section
          class="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 shadow-lg shadow-slate-900/15 space-y-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-xs font-medium text-slate-300">Estado de cuenta</span>
              <div class="mt-1 flex items-baseline gap-2">
                <span
                  class="text-3xl font-bold tracking-tight tabular-nums"
                  :class="
                    resumen.deudaBs > 0
                      ? 'text-rose-400'
                      : resumen.adelantados > 0
                        ? 'text-sky-300'
                        : 'text-emerald-400'
                  "
                >
                  {{
                    resumen.deudaBs > 0
                      ? `Debes ${resumen.deudaBs} Bs`
                      : resumen.adelantados > 0
                        ? `${resumen.adelantados} días a favor`
                        : "Al día"
                  }}
                </span>
              </div>
              <p class="text-xs text-slate-300/90 mt-1.5">
                <template v-if="resumen.diasDebe > 0">
                  Corresponde a {{ resumen.diasDebe }}
                  {{ resumen.diasDebe === 1 ? "día pendiente" : "días pendientes" }} de pago.
                </template>
                <template v-else-if="resumen.adelantados > 0">
                  Tienes cubierto hasta el {{ formatearFechaCorta(resumen.ultimoDiaCubierto) }}.
                </template>
                <template v-else> No tienes saldos pendientes hasta hoy. </template>
              </p>
            </div>

            <!-- Botón Ver QR compacto a un lado -->
            <button
              v-if="config.qr_cobro_url"
              @click="mostrarModalQR = true"
              class="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 text-white px-3 py-2 rounded-xl active:scale-[0.98] transition backdrop-blur-xs"
            >
              <svg
                class="w-4 h-4 text-emerald-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M3 3h6v6H3V3zm12 0h6v6h-6V3zM3 15h6v6H3v-6zm12 3h3v3h-3v-3zm3-3h3v3h-3v-3zm-3 0h.01"
                />
              </svg>
              Ver QR
            </button>
          </div>

          <!-- Progreso de subida y validación -->
          <div
            v-if="subiendoPago"
            class="bg-slate-950/60 border border-white/10 rounded-xl p-4 space-y-2.5"
          >
            <div class="flex items-center justify-between text-xs font-medium">
              <span class="text-slate-100 flex items-center gap-2">
                <svg class="w-4 h-4 animate-spin text-emerald-400" fill="none" viewBox="0 0 24 24">
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="3"
                  ></circle>
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                  ></path>
                </svg>
                {{ pasosSubida[pasoActualSubida].texto }}
              </span>
              <span class="text-emerald-300 tabular-nums"
                >{{ pasosSubida[pasoActualSubida].porcentaje }}%</span
              >
            </div>
            <div class="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                class="h-full bg-emerald-400 transition-all duration-500 ease-out"
                :style="{ width: pasosSubida[pasoActualSubida].porcentaje + '%' }"
              ></div>
            </div>
            <p class="text-[11px] text-slate-300">
              No cierres esta ventana, estamos verificando tu comprobante...
            </p>
          </div>

          <!-- Acciones principales -->
          <div class="pt-3 border-t border-white/10 grid grid-cols-1 gap-2.5">
            <label
              class="w-full cursor-pointer flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm py-3.5 px-4 rounded-xl transition shadow-md shadow-emerald-950/30"
              :class="{ 'opacity-50 pointer-events-none': subiendoPago }"
            >
              <svg
                class="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              Subir comprobante de pago
              <input
                type="file"
                accept="image/*"
                class="hidden"
                @change="procesarComprobante"
                :disabled="subiendoPago"
              />
            </label>

            <button
              v-if="puedePedirDiaLibreHoy"
              @click="mostrarModalDiaLibre = true"
              class="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 font-medium text-xs py-2.5 px-4 rounded-xl transition"
            >
              <svg
                class="w-4 h-4 text-amber-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Hoy no trabajaré (Enviar evidencia)
            </button>
            <p
              v-else-if="horaActualBolivia() >= 10"
              class="text-[11px] text-center text-slate-400 pt-0.5"
            >
              El horario para reportar día sin trabajo cerró a las 10:00 AM.
            </p>
          </div>
        </section>

        <!-- Calendario Mensual -->
        <section class="bg-slate-50 rounded-2xl border border-slate-300/70 p-5 shadow-xs space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <svg
                class="w-4 h-4 text-slate-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <h2 class="font-bold text-sm text-slate-900 capitalize">{{ nombreMesActual }}</h2>
            </div>
            <div class="flex items-center gap-1">
              <button
                @click="cambiarMes(-1)"
                class="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                aria-label="Mes anterior"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                @click="cambiarMes(1)"
                class="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600"
                aria-label="Mes siguiente"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400">
            <span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span
            ><span>Sá</span><span>Do</span>
          </div>

          <div class="grid grid-cols-7 gap-1.5">
            <div v-for="n in offsetPrimerDia" :key="'empty-' + n" class="aspect-square"></div>
            <button
              v-for="dia in diasDelMes"
              :key="dia.fecha"
              @click="
                diaSeleccionado = dia.registro || { fecha: dia.fecha, estado: 'sin_registro' }
              "
              class="aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-bold tabular-nums transition relative border"
              :class="claseEstadoDia(dia.registro?.estado, dia.fecha === hoy)"
            >
              <span>{{ dia.numero }}</span>
              <span v-if="dia.fecha === hoy" class="w-1 h-1 rounded-full bg-current mt-0.5"></span>
            </button>
          </div>

          <div
            class="pt-3 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600"
          >
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded bg-emerald-100 border border-emerald-400"></span> Pagado
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded bg-sky-100 border border-sky-400"></span> Adelantado
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded bg-rose-100 border border-rose-400"></span> Debe ({{
                config.tarifa_diaria || 10
              }}
              Bs)
            </div>
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded bg-amber-100 border border-amber-400"></span> En revisión
            </div>
          </div>

          <div
            v-if="diaSeleccionado"
            class="bg-white rounded-xl p-3.5 border border-slate-200 flex items-center justify-between text-xs shadow-2xs"
          >
            <div>
              <p class="font-bold text-slate-900">
                {{ formatearFechaCorta(diaSeleccionado.fecha) }}
              </p>
              <p class="text-slate-600 mt-0.5">{{ textoEstadoDia(diaSeleccionado.estado) }}</p>
            </div>
            <button
              @click="diaSeleccionado = null"
              class="p-1.5 text-slate-400 hover:text-slate-700"
              aria-label="Cerrar"
            >
              <svg
                class="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </section>
      </template>
    </main>

    <!-- MODAL ALERTA GRANDE: Resultado del comprobante (Aprobado / En revisión + WhatsApp / Error) -->
    <div
      v-if="alertaResultado"
      class="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-5"
    >
      <div
        class="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl border border-slate-200"
      >
        <!-- Ícono principal -->
        <div
          class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center"
          :class="{
            'bg-emerald-100 text-emerald-700': alertaResultado.tipo === 'aprobado',
            'bg-amber-100 text-amber-700': alertaResultado.tipo === 'pendiente_revision',
            'bg-rose-100 text-rose-700': alertaResultado.tipo === 'error',
          }"
        >
          <svg
            v-if="alertaResultado.tipo === 'aprobado'"
            class="w-9 h-9"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <svg
            v-else-if="alertaResultado.tipo === 'pendiente_revision'"
            class="w-9 h-9"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <svg
            v-else
            class="w-9 h-9"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <div class="space-y-1.5">
          <h3 class="text-xl font-bold text-slate-900">
            {{
              alertaResultado.tipo === "aprobado"
                ? "Pago Aprobado"
                : alertaResultado.tipo === "pendiente_revision"
                  ? "Enviado a Revisión"
                  : "Comprobante No Válido"
            }}
          </h3>
          <p class="text-sm text-slate-600 leading-relaxed">
            {{ alertaResultado.mensaje }}
          </p>
        </div>

        <!-- Botón directo a WhatsApp cuando queda en revisión -->
        <div class="pt-2 space-y-2.5">
          <a
            v-if="alertaResultado.tipo === 'pendiente_revision'"
            :href="enlaceWhatsAppRevision"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3.5 px-4 rounded-xl transition shadow-sm"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M12.031 2C6.494 2 2 6.494 2 12.031c0 1.766.461 3.49 1.336 5.012L2 22l5.092-1.336a9.978 9.978 0 004.939 1.305h.004c5.535 0 10.03-4.494 10.03-10.031A9.97 9.97 0 0019.124 4.94 9.96 9.96 0 0012.031 2zm5.812 14.15c-.244.687-1.425 1.314-1.976 1.396-.508.076-1.168.108-1.884-.12-.436-.139-.995-.324-1.713-.634-3.014-1.301-4.982-4.34-5.132-4.54-.15-.2-1.224-1.628-1.224-3.106 0-1.478.774-2.205 1.049-2.505.275-.3.6-.375.8-.375.2 0 .4.002.575.01.184.009.431-.07.674.514.25.6.85 2.075.925 2.225.075.15.125.325.025.525-.1.2-.15.325-.3.5-.15.175-.315.39-.45.525-.15.15-.306.312-.131.612.175.3.778 1.284 1.671 2.08 1.148 1.023 2.116 1.34 2.416 1.49.3.15.475.125.65-.075.175-.2.75-.875.95-1.175.2-.3.4-.25.675-.15.275.1 1.75.825 2.05.975.3.15.5.225.575.35.075.125.075.725-.169 1.412z"
              />
            </svg>
            Avisar por WhatsApp
          </a>

          <button
            @click="alertaResultado = null"
            class="w-full font-semibold text-sm py-3 px-4 rounded-xl transition"
            :class="
              alertaResultado.tipo === 'pendiente_revision'
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            "
          >
            Entendido
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: QR Fijo Grande + Descargar -->
    <div
      v-if="mostrarModalQR"
      class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base text-slate-900">QR para transferencia</h3>
          <button
            @click="mostrarModalQR = false"
            class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            aria-label="Cerrar"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div
          class="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex flex-col items-center"
        >
          <img
            :src="config.qr_cobro_url"
            alt="QR de cobro"
            class="w-64 h-64 object-contain rounded-xl bg-white p-1.5 shadow-2xs"
          />
          <p v-if="config.titular_cuenta" class="text-xs font-semibold text-slate-700 mt-3">
            Titular: {{ config.titular_cuenta }}
          </p>
        </div>

        <button
          @click="descargarQR"
          class="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-xl transition"
        >
          <svg
            v-if="!qrDescargado"
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <svg
            v-else
            class="w-5 h-5 text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          {{ qrDescargado ? "QR descargado" : "Descargar QR" }}
        </button>
      </div>
    </div>

    <!-- MODAL: Reportar Día Libre -->
    <div
      v-if="mostrarModalDiaLibre"
      class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-base text-slate-900">Reportar día sin trabajo</h3>
          <button
            @click="mostrarModalDiaLibre = false"
            class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p class="text-xs text-slate-500 leading-relaxed">
          Toma una foto en el momento (ej. chaleco guardado o moto en taller) y escribe el motivo.
          Quedará sujeto a aprobación del administrador.
        </p>

        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Motivo</label>
            <input
              v-model="motivoDiaLibre"
              type="text"
              placeholder="Ej. Mantenimiento de moto / asunto familiar"
              class="w-full text-sm border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1"
              >Foto de evidencia (Cámara)</label
            >
            <label
              class="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 bg-slate-50 rounded-xl p-4 cursor-pointer hover:bg-slate-100 transition"
            >
              <img
                v-if="previewDiaLibre"
                :src="previewDiaLibre"
                class="h-32 object-cover rounded-lg mb-2"
              />
              <svg
                v-else
                class="w-7 h-7 text-slate-400 mb-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="1.6"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span class="text-xs font-semibold text-slate-700">
                {{ previewDiaLibre ? "Tomar otra foto" : "Abrir cámara del celular" }}
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                @change="capturarFotoDiaLibre"
              />
            </label>
          </div>
        </div>

        <button
          @click="enviarSolicitudDiaLibre"
          :disabled="enviandoDiaLibre || !motivoDiaLibre.trim() || !fotoDiaLibreBase64"
          class="w-full bg-slate-900 disabled:bg-slate-300 text-white font-semibold text-sm py-3 rounded-xl transition"
        >
          {{ enviandoDiaLibre ? "Enviando solicitud..." : "Enviar solicitud de hoy" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { doc, collection, query, where, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import {
  hoyBolivia,
  formatearFechaCorta,
  comprimirImagen,
  horaActualBolivia,
} from "../utils/helpers";

const TELEFONO_ADMIN_WA = "59177813839";

const cargandoInicial = ref(true);
const config = ref(null);
const registrosDias = ref([]);
const hoy = hoyBolivia();

// PWA instalación
const eventoInstalacion = ref(null);

const fechaVista = ref(new Date());
const diaSeleccionado = ref(null);

const subiendoPago = ref(false);
const pasoActualSubida = ref(0);
const pasosSubida = [
  { texto: "Optimizando captura de pantalla...", porcentaje: 35 },
  { texto: "Leyendo datos del banco...", porcentaje: 72 },
  { texto: "Actualizando tu calendario...", porcentaje: 95 },
];
const alertaResultado = ref(null);

const mostrarModalQR = ref(false);
const qrDescargado = ref(false);
const mostrarModalDiaLibre = ref(false);
const motivoDiaLibre = ref("");
const previewDiaLibre = ref(null);
const fotoDiaLibreBase64 = ref(null);
const enviandoDiaLibre = ref(false);

let unsubConfig = null;
let unsubDias = null;

function manejarPromptInstalacion(e) {
  e.preventDefault();
  eventoInstalacion.value = e;
}

async function instalarApp() {
  if (!eventoInstalacion.value) return;
  eventoInstalacion.value.prompt();
  await eventoInstalacion.value.userChoice;
  eventoInstalacion.value = null;
}

onMounted(() => {
  window.addEventListener("beforeinstallprompt", manejarPromptInstalacion);
  fetch("/api/cron-diario").catch(() => {});
  unsubConfig = onSnapshot(doc(db, "configuracion", "general"), (snap) => {
    config.value = snap.exists() ? snap.data() : { estado_chaleco: "guardado" };
    cargandoInicial.value = false;

    if (unsubDias) unsubDias();
    if (config.value?.estado_chaleco === "asignado" && config.value?.asignacion_activa_id) {
      const q = query(
        collection(db, "dias_registro"),
        where("asignacion_id", "==", config.value.asignacion_activa_id),
      );
      unsubDias = onSnapshot(q, (diasSnap) => {
        const lista = [];
        diasSnap.forEach((d) => lista.push({ id: d.id, ...d.data() }));
        lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
        registrosDias.value = lista;
      });
    } else {
      registrosDias.value = [];
    }
  });
});

onUnmounted(() => {
  window.removeEventListener("beforeinstallprompt", manejarPromptInstalacion);
  if (unsubConfig) unsubConfig();
  if (unsubDias) unsubDias();
});

const enlaceWhatsAppRevision = computed(() => {
  const nombre = config.value?.chofer_actual_nombre || "el conductor";
  const detalle = alertaResultado.value?.mensaje || "Quedó pendiente de revisión.";
  const texto = `Hola, soy ${nombre}. Subí un registro al sistema del chaleco y quedó en revisión (${detalle}). ¿Puedes revisarlo por favor?`;
  return `https://wa.me/${TELEFONO_ADMIN_WA}?text=${encodeURIComponent(texto)}`;
});

const resumen = computed(() => {
  const tarifa = config.value?.tarifa_diaria || 10;
  const diasDebe = registrosDias.value.filter((d) => d.estado === "debe").length;
  const adelantadosList = registrosDias.value.filter((d) => d.estado === "adelantado");
  const ultimoDiaCubierto = adelantadosList.length
    ? adelantadosList[adelantadosList.length - 1].fecha
    : null;

  return {
    diasDebe,
    deudaBs: diasDebe * tarifa,
    adelantados: adelantadosList.length,
    ultimoDiaCubierto,
  };
});

const puedePedirDiaLibreHoy = computed(() => {
  if (horaActualBolivia() >= 10) return false;
  const regHoy = registrosDias.value.find((d) => d.fecha === hoy);
  if (!regHoy) return true;
  return regHoy.estado === "debe";
});

const nombreMesActual = computed(() =>
  fechaVista.value.toLocaleDateString("es-BO", { month: "long", year: "numeric" }),
);

const offsetPrimerDia = computed(() => {
  const primerDia = new Date(
    fechaVista.value.getFullYear(),
    fechaVista.value.getMonth(),
    1,
  ).getDay();
  return primerDia === 0 ? 6 : primerDia - 1;
});

const diasDelMes = computed(() => {
  const year = fechaVista.value.getFullYear();
  const month = fechaVista.value.getMonth();
  const totalDias = new Date(year, month + 1, 0).getDate();
  const mapaRegistros = Object.fromEntries(registrosDias.value.map((r) => [r.fecha, r]));

  const lista = [];
  for (let d = 1; d <= totalDias; d++) {
    const fechaStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    lista.push({
      numero: d,
      fecha: fechaStr,
      registro: mapaRegistros[fechaStr] || null,
    });
  }
  return lista;
});

function cambiarMes(delta) {
  fechaVista.value = new Date(
    fechaVista.value.getFullYear(),
    fechaVista.value.getMonth() + delta,
    1,
  );
}

function claseEstadoDia(estado, esHoy) {
  const anillo = esHoy ? "ring-2 ring-slate-900 ring-offset-1" : "";
  switch (estado) {
    case "pagado":
      return `bg-emerald-100 text-emerald-900 border-emerald-300 ${anillo}`;
    case "adelantado":
      return `bg-sky-100 text-sky-900 border-sky-300 ${anillo}`;
    case "debe":
      return `bg-rose-100 text-rose-900 border-rose-300 ${anillo}`;
    case "pendiente_libre":
      return `bg-amber-100 text-amber-900 border-amber-300 ${anillo}`;
    case "libre":
      return `bg-slate-200 text-slate-700 border-slate-300 ${anillo}`;
    default:
      return `bg-white text-slate-400 border-slate-200/70 ${anillo}`;
  }
}

function textoEstadoDia(estado) {
  const textos = {
    pagado: "Día trabajado y pagado",
    adelantado: "Día cubierto por pago adelantado",
    debe: "Pendiente de pago",
    pendiente_libre: "Solicitud de día libre en revisión",
    libre: "Día sin trabajo aprobado (0 Bs)",
    sin_registro: "Sin actividad registrada",
  };
  return textos[estado] || "Sin actividad";
}

async function descargarQR() {
  const url = config.value?.qr_cobro_url;
  if (!url) return;

  try {
    const resp = await fetch(url);
    const blob = await resp.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = "QR-pago-chaleco.jpg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch {
    const link = document.createElement("a");
    link.href = url;
    link.download = "QR-pago-chaleco.jpg";
    link.click();
  }

  qrDescargado.value = true;
  setTimeout(() => {
    qrDescargado.value = false;
  }, 2500);
}

async function procesarComprobante(e) {
  const archivo = e.target.files?.[0];
  if (!archivo) return;

  subiendoPago.value = true;
  alertaResultado.value = null;
  pasoActualSubida.value = 0;

  try {
    const { base64, mimeType } = await comprimirImagen(archivo, 680, 0.68);
    pasoActualSubida.value = 1;

    const res = await fetch("/api/validar-pago", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imagenBase64: base64,
        mimeType,
      }),
    });

    pasoActualSubida.value = 2;
    const textoRespuesta = await res.text();
    let data = {};
    try {
      data = JSON.parse(textoRespuesta);
    } catch {
      throw new Error(`Error del servidor (${res.status}). Revisa las variables y Logs en Vercel.`);
    }

    if (!res.ok) {
      alertaResultado.value = {
        tipo: "error",
        mensaje: data.mensaje || data.error || `No se pudo validar el comprobante (${res.status}).`,
      };
    } else {
      alertaResultado.value = { tipo: data.estado, mensaje: data.mensaje };
    }
  } catch (err) {
    alertaResultado.value = {
      tipo: "error",
      mensaje:
        err.message && err.message !== "Failed to fetch"
          ? err.message
          : "Error de conexión. Revisa tu internet e intenta nuevamente.",
    };
  } finally {
    subiendoPago.value = false;
    e.target.value = "";
  }
}

async function capturarFotoDiaLibre(e) {
  const archivo = e.target.files?.[0];
  if (!archivo) return;
  const { dataUrl } = await comprimirImagen(archivo, 720, 0.72);
  previewDiaLibre.value = dataUrl;
  fotoDiaLibreBase64.value = dataUrl;
}

async function enviarSolicitudDiaLibre() {
  if (!config.value?.asignacion_activa_id) return;
  enviandoDiaLibre.value = true;

  try {
    const asigId = config.value.asignacion_activa_id;
    const diaDocId = `${asigId}_${hoy}`;

    await setDoc(
      doc(db, "dias_registro", diaDocId),
      {
        asignacion_id: asigId,
        chofer_nombre: config.value.chofer_actual_nombre,
        fecha: hoy,
        estado: "pendiente_libre",
        monto_bs: 0,
        dia_libre_info: {
          motivo: motivoDiaLibre.value.trim(),
          foto_url: fotoDiaLibreBase64.value,
          solicitado_en: new Date().toISOString(),
        },
      },
      { merge: true },
    );

    mostrarModalDiaLibre.value = false;
    motivoDiaLibre.value = "";
    previewDiaLibre.value = null;
    fotoDiaLibreBase64.value = null;
    alertaResultado.value = {
      tipo: "pendiente_revision",
      mensaje:
        "Tu solicitud de día sin trabajo fue enviada. El administrador revisará tu evidencia.",
    };
  } finally {
    enviandoDiaLibre.value = false;
  }
}
</script>
