<template>
  <div class="min-h-screen bg-slate-200/75 text-slate-900 pb-16">
    <!-- Pantalla de acceso con PIN -->
    <div
      v-if="!autenticado"
      class="min-h-screen flex items-center justify-center px-4 bg-slate-900"
    >
      <form
        @submit.prevent="verificarPin"
        class="bg-white w-full max-w-xs rounded-3xl p-6 space-y-5 shadow-2xl"
      >
        <div class="text-center space-y-1.5">
          <div
            class="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 mx-auto flex items-center justify-center"
          >
            <svg
              class="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 class="text-lg font-bold text-slate-900">Panel Administrador</h1>
          <p class="text-xs text-slate-500">Ingresa tu PIN de gestión del chaleco</p>
        </div>
        <input
          v-model="pinIngresado"
          type="password"
          inputmode="numeric"
          placeholder="••••"
          class="w-full text-center tracking-[0.4em] text-lg font-bold bg-slate-50 border border-slate-300 rounded-xl py-2.5 focus:outline-none focus:border-slate-900"
        />
        <p v-if="errorPin" class="text-xs font-medium text-rose-600 text-center">PIN incorrecto</p>
        <button
          type="submit"
          class="w-full bg-slate-900 text-white font-semibold text-sm py-3 rounded-xl hover:bg-slate-800 transition"
        >
          Entrar al panel
        </button>
      </form>
    </div>

    <!-- Panel Principal -->
    <template v-else>
      <header class="bg-slate-900 text-white sticky top-0 z-20 shadow-sm">
        <div class="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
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
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <span class="font-bold text-sm tracking-tight">Administración · Chaleco</span>
          </div>

          <button
            @click="abrirModalConfig"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg transition"
          >
            <svg
              class="w-4 h-4 text-emerald-400"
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
            Configurar QR
          </button>
        </div>
      </header>

      <main class="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        <!-- Aviso temporal -->
        <div
          v-if="mensajeAdmin"
          class="bg-emerald-900 text-emerald-50 text-xs font-medium px-4 py-3 rounded-xl flex items-center justify-between shadow-sm"
        >
          <div class="flex items-center gap-2">
            <svg
              class="w-4 h-4 text-emerald-400 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span>{{ mensajeAdmin }}</span>
          </div>
          <button @click="mensajeAdmin = ''" class="text-emerald-300 hover:text-white">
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

        <!-- 1. Estado del Chaleco -->
        <section
          class="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 shadow-lg shadow-slate-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex items-center gap-2">
              <span
                class="w-2.5 h-2.5 rounded-full"
                :class="config?.estado_chaleco === 'asignado' ? 'bg-emerald-400' : 'bg-slate-400'"
              ></span>
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {{ config?.estado_chaleco === "asignado" ? "Chaleco en uso" : "Chaleco guardado" }}
              </span>
            </div>
            <h2 class="text-xl font-bold mt-1">
              {{
                config?.estado_chaleco === "asignado" && config?.chofer_actual_nombre
                  ? config.chofer_actual_nombre
                  : "Sin chofer asignado"
              }}
            </h2>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              v-if="config?.estado_chaleco === 'asignado'"
              @click="guardarChaleco"
              class="text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 text-white px-3.5 py-2.5 rounded-xl transition"
            >
              Recibir y guardar
            </button>
            <button
              @click="abrirModalAsignar"
              class="text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl transition"
            >
              {{
                config?.estado_chaleco === "asignado" ? "Cambiar de chofer" : "Entregar a chofer"
              }}
            </button>
          </div>
        </section>

        <!-- 2. Alertas Pendientes de Aprobación -->
        <section v-if="pagosPendientes.length || diasLibresPendientes.length" class="space-y-3">
          <div class="flex items-center gap-2 text-amber-800">
            <svg
              class="w-4 h-4"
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
            <h3 class="text-xs font-bold uppercase tracking-wider">Requieren tu revisión</h3>
          </div>

          <!-- Comprobantes en revisión -->
          <div
            v-for="pago in pagosPendientes"
            :key="pago.id"
            class="bg-amber-50 border border-amber-300/80 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 justify-between shadow-xs"
          >
            <div class="flex gap-3 min-w-0">
              <button
                v-if="pago.imagen_url"
                @click="
                  abrirVisor(
                    pago.imagen_url,
                    `Comprobante · ${pago.chofer_nombre}`,
                    pago.motivo_revision,
                  )
                "
                class="relative shrink-0 cursor-pointer"
              >
                <img
                  :src="pago.imagen_url"
                  class="w-16 h-20 object-cover rounded-xl border border-amber-300"
                />
                <span
                  class="absolute inset-x-0 bottom-0 bg-slate-900/80 text-white text-[9px] font-semibold text-center py-0.5 rounded-b-xl"
                >
                  Ampliar
                </span>
              </button>

              <div class="text-xs space-y-1.5 min-w-0">
                <span class="inline-block font-bold text-amber-950"
                  >Comprobante en revisión · {{ pago.chofer_nombre }}</span
                >
                <p class="text-amber-900 break-words">{{ pago.motivo_revision }}</p>

                <div class="flex flex-wrap items-center gap-2 pt-1">
                  <label class="text-[11px] font-semibold text-slate-700"
                    >Monto a aprobar (Bs):</label
                  >
                  <input
                    v-model.number="montosAprobacion[pago.id]"
                    type="number"
                    min="1"
                    step="10"
                    class="w-20 bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold tabular-nums"
                  />
                  <button
                    v-if="pago.imagen_url"
                    @click="
                      abrirVisor(
                        pago.imagen_url,
                        `Comprobante · ${pago.chofer_nombre}`,
                        `Monto leído: ${pago.monto} Bs`,
                      )
                    "
                    class="text-[11px] font-semibold text-slate-800 underline"
                  >
                    Ver imagen grande
                  </button>
                </div>
              </div>
            </div>

            <div class="flex sm:flex-col justify-end gap-2 shrink-0">
              <button
                @click="aprobarPagoManual(pago)"
                class="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl transition"
              >
                Aprobar pago
              </button>
              <button
                @click="rechazarPagoManual(pago.id)"
                class="text-xs font-semibold bg-white border border-slate-300 text-slate-700 px-3.5 py-2 rounded-xl transition"
              >
                Rechazar
              </button>
            </div>
          </div>

          <!-- Solicitudes de días sin trabajo -->
          <div
            v-for="dia in diasLibresPendientes"
            :key="dia.id"
            class="bg-amber-50 border border-amber-300/80 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 justify-between shadow-xs"
          >
            <div class="flex gap-3">
              <button
                v-if="dia.dia_libre_info?.foto_url"
                @click="
                  abrirVisor(
                    dia.dia_libre_info.foto_url,
                    `Evidencia día libre · ${formatearFechaCorta(dia.fecha)}`,
                    dia.dia_libre_info?.motivo,
                  )
                "
                class="relative shrink-0 cursor-pointer"
              >
                <img
                  :src="dia.dia_libre_info.foto_url"
                  class="w-16 h-20 object-cover rounded-xl border border-amber-300"
                />
                <span
                  class="absolute inset-x-0 bottom-0 bg-slate-900/80 text-white text-[9px] font-semibold text-center py-0.5 rounded-b-xl"
                >
                  Ampliar
                </span>
              </button>
              <div class="text-xs space-y-1">
                <span class="inline-block font-bold text-amber-950"
                  >Solicitud día libre · {{ formatearFechaCorta(dia.fecha) }}</span
                >
                <p class="text-slate-700">Chofer: {{ dia.chofer_nombre }}</p>
                <p class="text-slate-600">Motivo: "{{ dia.dia_libre_info?.motivo }}"</p>
              </div>
            </div>
            <div class="flex sm:flex-col justify-end gap-2 shrink-0">
              <button
                @click="resolverDiaLibre(dia.id, 'libre')"
                class="text-xs font-semibold bg-slate-900 text-white px-3.5 py-2 rounded-xl"
              >
                Aprobar libre (0 Bs)
              </button>
              <button
                @click="resolverDiaLibre(dia.id, 'debe')"
                class="text-xs font-semibold bg-white border border-rose-300 text-rose-700 px-3.5 py-2 rounded-xl"
              >
                Rechazar (Cobrar)
              </button>
            </div>
          </div>
        </section>

        <!-- 3. Reporte Histórico y Filtro por Fechas -->
        <section class="bg-slate-50 rounded-2xl border border-slate-300/70 p-5 space-y-4 shadow-xs">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 class="font-bold text-sm text-slate-900">Resumen de Ingresos y Días</h3>
            <div class="flex items-center gap-2 text-xs">
              <input
                v-model="filtroDesde"
                type="date"
                class="bg-white border border-slate-300 rounded-lg px-2 py-1"
              />
              <span class="text-slate-400">a</span>
              <input
                v-model="filtroHasta"
                type="date"
                class="bg-white border border-slate-300 rounded-lg px-2 py-1"
              />
              <button
                v-if="filtroDesde || filtroHasta"
                @click="
                  filtroDesde = '';
                  filtroHasta = '';
                "
                class="text-slate-600 font-semibold underline"
              >
                Todo
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-white p-3.5 rounded-xl border border-slate-200/80">
              <p class="text-[11px] font-medium text-slate-500">Total recaudado</p>
              <p class="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {{ metricasFiltradas.totalBs }} Bs
              </p>
            </div>
            <div class="bg-white p-3.5 rounded-xl border border-slate-200/80">
              <p class="text-[11px] font-medium text-slate-500">Días pagados</p>
              <p class="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                {{ metricasFiltradas.diasPagados }}
              </p>
            </div>
            <div class="bg-white p-3.5 rounded-xl border border-slate-200/80">
              <p class="text-[11px] font-medium text-slate-500">Días libres (0 Bs)</p>
              <p class="text-xl font-bold text-slate-600 tabular-nums mt-0.5">
                {{ metricasFiltradas.diasLibres }}
              </p>
            </div>
            <div class="bg-white p-3.5 rounded-xl border border-slate-200/80">
              <p class="text-[11px] font-medium text-slate-500">Por cobrar</p>
              <p class="text-xl font-bold text-rose-600 tabular-nums mt-0.5">
                {{ metricasFiltradas.deudaBs }} Bs
              </p>
            </div>
          </div>
        </section>

        <!-- 4. Calendario Interactivo del Chofer Actual -->
        <section
          v-if="config?.estado_chaleco === 'asignado'"
          class="bg-slate-50 rounded-2xl border border-slate-300/70 p-5 space-y-4 shadow-xs"
        >
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-bold text-sm text-slate-900 capitalize">
                Calendario actual · {{ nombreMesActual }}
              </h3>
              <p class="text-xs text-slate-500">
                Toca un día para ver su comprobante o editar su estado
              </p>
            </div>
            <div class="flex gap-1">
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
            <div v-for="n in offsetPrimerDia" :key="'adm-empty-' + n"></div>
            <button
              v-for="dia in diasDelMes"
              :key="dia.fecha"
              @click="diaEditando = dia"
              class="h-12 rounded-xl border flex flex-col items-center justify-center text-xs font-bold tabular-nums transition"
              :class="claseEstadoDia(dia.registro?.estado)"
            >
              <span>{{ dia.numero }}</span>
              <span class="text-[9px] font-semibold opacity-80">
                {{
                  dia.registro?.estado === "pagado"
                    ? `${dia.registro.monto_bs || 10} Bs`
                    : dia.registro?.estado === "adelantado"
                      ? "Adel."
                      : dia.registro?.estado === "debe"
                        ? "Debe"
                        : dia.registro?.estado === "libre"
                          ? "Libre"
                          : ""
                }}
              </span>
            </button>
          </div>

          <!-- Acciones sobre el día seleccionado (con advertencia si ya estaba pagado) -->
          <div
            v-if="diaEditando"
            class="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-2xs"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold text-slate-900">
                  Fecha: {{ formatearFechaCorta(diaEditando.fecha) }}
                </p>
                <p class="text-xs text-slate-500">
                  Estado actual: {{ etiquetaEstado(diaEditando.registro?.estado) }}
                </p>
              </div>

              <button
                v-if="pagoDelDiaEditando?.imagen_url"
                @click="
                  abrirVisor(
                    pagoDelDiaEditando.imagen_url,
                    `Comprobante · ${pagoDelDiaEditando.monto} Bs (${pagoDelDiaEditando.banco_origen || 'QR'})`,
                    `Op. ${pagoDelDiaEditando.nro_transaccion || 'N/A'} · Cubre: ${(pagoDelDiaEditando.dias_cubiertos || []).join(', ')}`,
                  )
                "
                class="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 text-white px-3 py-1.5 rounded-lg"
              >
                <svg
                  class="w-4 h-4 text-emerald-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                Ver comprobante ({{ pagoDelDiaEditando.monto }} Bs)
              </button>

              <button
                v-else-if="diaEditando.registro?.dia_libre_info?.foto_url"
                @click="
                  abrirVisor(
                    diaEditando.registro.dia_libre_info.foto_url,
                    `Evidencia día libre · ${formatearFechaCorta(diaEditando.fecha)}`,
                    diaEditando.registro.dia_libre_info.motivo,
                  )
                "
                class="self-start sm:self-auto text-xs font-semibold bg-slate-800 text-white px-3 py-1.5 rounded-lg"
              >
                Ver foto de día libre
              </button>
            </div>

            <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                @click="solicitarCambioDia(diaEditando, 'pagado')"
                class="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg transition"
              >
                Cobrado en efectivo ({{ config.tarifa_diaria || 10 }} Bs)
              </button>
              <button
                @click="solicitarCambioDia(diaEditando, 'libre')"
                class="text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg transition"
              >
                No trabajó (0 Bs)
              </button>
              <button
                @click="solicitarCambioDia(diaEditando, 'debe')"
                class="text-xs font-semibold bg-rose-100 hover:bg-rose-200 text-rose-800 px-3 py-1.5 rounded-lg transition"
              >
                Marcar deuda
              </button>
            </div>
          </div>
        </section>

        <!-- 5. Historial de Conductores (Nombres compactos -> al abrir muestra Calendario con comprobante al toque) -->
        <section
          class="bg-slate-50 rounded-2xl border border-slate-300/70 overflow-hidden shadow-xs"
        >
          <button
            @click="mostrarHistorial = !mostrarHistorial"
            class="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-100/80 transition"
          >
            <div class="flex items-center gap-2.5">
              <svg
                class="w-5 h-5 text-slate-700"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span class="font-bold text-sm text-slate-900">Historial de conductores</span>
              <span
                class="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md tabular-nums"
              >
                {{ historialConductores.length }}
              </span>
            </div>
            <svg
              class="w-4 h-4 text-slate-500 transition-transform"
              :class="{ 'rotate-180': mostrarHistorial }"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <div v-if="mostrarHistorial" class="border-t border-slate-200 bg-white px-5 py-3">
            <p v-if="!historialConductores.length" class="text-xs text-slate-400 text-center py-4">
              Aún no hay conductores registrados.
            </p>

            <div v-else class="divide-y divide-slate-100">
              <div
                v-for="item in historialConductores"
                :key="item.id"
                class="py-2.5 first:pt-1 last:pb-1"
              >
                <!-- Solo nombre y estado -->
                <button
                  @click="alternarConductorHistorial(item)"
                  class="w-full flex items-center justify-between text-left py-1.5"
                >
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-sm text-slate-900">{{ item.chofer_nombre }}</span>
                    <span
                      class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      :class="
                        item.estado === 'activa'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      "
                    >
                      {{ item.estado === "activa" ? "Actual" : "Finalizado" }}
                    </span>
                  </div>
                  <svg
                    class="w-4 h-4 text-slate-400 transition-transform"
                    :class="{ 'rotate-180': historialExpandidoId === item.id }"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <!-- Contenido expandido: Resumen + Calendario interactivo de este conductor -->
                <div
                  v-if="historialExpandidoId === item.id"
                  class="mt-2.5 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p class="text-slate-600">
                      Del <strong>{{ formatearFechaCorta(item.fecha_inicio) }}</strong> al
                      <strong>{{
                        item.fecha_fin ? formatearFechaCorta(item.fecha_fin) : "presente"
                      }}</strong>
                    </p>
                    <p class="font-bold text-emerald-700 tabular-nums text-sm">
                      {{ item.totalRecaudadoBs }} Bs recaudados
                    </p>
                  </div>

                  <div class="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
                    <div class="bg-white rounded-xl p-2 border border-slate-200/80">
                      <p class="text-slate-500">Trabajados</p>
                      <p class="font-bold text-slate-900 text-sm">{{ item.diasTrabajados }}</p>
                    </div>
                    <div class="bg-white rounded-xl p-2 border border-slate-200/80">
                      <p class="text-slate-500">Libres</p>
                      <p class="font-bold text-slate-700 text-sm">{{ item.diasLibres }}</p>
                    </div>
                    <div class="bg-white rounded-xl p-2 border border-slate-200/80">
                      <p class="text-slate-500">Debe</p>
                      <p class="font-bold text-rose-600 text-sm">{{ item.deudaPendienteBs }} Bs</p>
                    </div>
                  </div>

                  <!-- Calendario de pagos de este conductor -->
                  <div class="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                    <div class="flex items-center justify-between">
                      <div>
                        <p class="font-bold text-xs text-slate-900 capitalize">
                          {{ nombreMesHistorial }}
                        </p>
                        <p class="text-[11px] text-slate-500">
                          Toca cualquier día marcado para ver su pago y comprobante
                        </p>
                      </div>
                      <div class="flex gap-1">
                        <button
                          @click="cambiarMesHistorial(-1)"
                          class="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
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
                              d="M15 19l-7-7 7-7"
                            />
                          </svg>
                        </button>
                        <button
                          @click="cambiarMesHistorial(1)"
                          class="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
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

                    <div
                      class="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-400"
                    >
                      <span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span
                      ><span>Sá</span><span>Do</span>
                    </div>

                    <div class="grid grid-cols-7 gap-1">
                      <div v-for="n in offsetMesHistorial" :key="'hist-empty-' + n"></div>
                      <button
                        v-for="dia in diasMesHistorial(item)"
                        :key="dia.fecha"
                        @click="dia.registro && abrirDetalleDiaHistorial(dia, item)"
                        :disabled="!dia.registro"
                        class="h-10 rounded-lg border flex flex-col items-center justify-center text-[11px] font-bold tabular-nums transition"
                        :class="[
                          claseEstadoDia(dia.registro?.estado),
                          dia.registro
                            ? 'cursor-pointer hover:opacity-85 active:scale-95'
                            : 'cursor-default opacity-50',
                        ]"
                      >
                        <span>{{ dia.numero }}</span>
                        <span v-if="dia.registro" class="text-[8px] font-semibold">
                          {{
                            dia.registro.estado === "pagado"
                              ? "Pagó"
                              : dia.registro.estado === "adelantado"
                                ? "Adel."
                                : dia.registro.estado === "debe"
                                  ? "Debe"
                                  : "Libre"
                          }}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </template>

    <!-- MODAL: Detalle de Día + Comprobante directo desde el Historial -->
    <div
      v-if="detalleDiaHistorial"
      @click.self="detalleDiaHistorial = null"
      class="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
        <div class="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-2">
          <div>
            <h4 class="font-bold text-sm">
              {{ detalleDiaHistorial.chofer }} ·
              {{ formatearFechaCorta(detalleDiaHistorial.fecha) }}
            </h4>
            <p class="text-[11px] text-slate-300">
              {{ etiquetaEstado(detalleDiaHistorial.estado) }}
            </p>
          </div>
          <button
            @click="detalleDiaHistorial = null"
            class="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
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

        <div class="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <!-- Datos del pago si existe -->
          <div
            v-if="detalleDiaHistorial.pago"
            class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Monto del comprobante</span>
              <span class="font-bold text-emerald-700 text-sm tabular-nums"
                >{{ detalleDiaHistorial.pago.monto }} Bs</span
              >
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">Banco / Medio</span>
              <span class="font-semibold text-slate-800">{{
                detalleDiaHistorial.pago.banco_origen || "Transferencia QR"
              }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-slate-500">N° de operación</span>
              <span class="font-mono text-slate-800">{{
                detalleDiaHistorial.pago.nro_transaccion || "N/A"
              }}</span>
            </div>
            <div
              v-if="detalleDiaHistorial.pago.dias_cubiertos?.length"
              class="pt-1 border-t border-slate-200 text-slate-600"
            >
              Días cubiertos:
              <strong>{{ detalleDiaHistorial.pago.dias_cubiertos.join(", ") }}</strong>
            </div>
          </div>

          <div
            v-else-if="
              detalleDiaHistorial.estado === 'pagado' || detalleDiaHistorial.estado === 'adelantado'
            "
            class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-900"
          >
            Pago registrado manualmente en efectivo ({{ detalleDiaHistorial.monto_bs || 10 }} Bs)
            desde el panel de administrador.
          </div>

          <div
            v-else-if="detalleDiaHistorial.motivoLibre"
            class="bg-slate-100 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-700"
          >
            Motivo reportado: <strong>"{{ detalleDiaHistorial.motivoLibre }}"</strong>
          </div>

          <!-- Imagen del comprobante o evidencia -->
          <div
            v-if="detalleDiaHistorial.imagenUrl"
            class="bg-slate-100 rounded-2xl p-2 flex justify-center border border-slate-200"
          >
            <img
              :src="detalleDiaHistorial.imagenUrl"
              alt="Comprobante del día"
              class="max-h-[55vh] w-auto object-contain rounded-xl"
            />
          </div>
          <p v-else class="text-xs text-center text-slate-400 py-2">
            No hay imagen adjunta para esta fecha.
          </p>
        </div>
      </div>
    </div>

    <!-- MODAL ADVERTENCIA: Confirmación al modificar un día ya pagado -->
    <div
      v-if="confirmacionCambioDia"
      class="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
        <div
          class="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center"
        >
          <svg
            class="w-8 h-8"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg font-bold text-slate-900">Este día ya está pagado</h3>
          <p class="text-xs text-slate-600 leading-relaxed">
            La fecha <strong>{{ formatearFechaCorta(confirmacionCambioDia.fecha) }}</strong> ya
            figura como <strong>{{ etiquetaEstado(confirmacionCambioDia.estadoActual) }}</strong
            >. ¿Estás seguro de cambiar su estado a
            <strong>{{ etiquetaEstado(confirmacionCambioDia.nuevoEstado) }}</strong
            >?
          </p>
        </div>
        <div class="grid grid-cols-2 gap-2.5 pt-1">
          <button
            @click="confirmacionCambioDia = null"
            class="text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl transition"
          >
            Cancelar
          </button>
          <button
            @click="confirmarCambioDiaPagado"
            class="text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl transition"
          >
            Sí, cambiar
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL VISOR DE IMAGEN EN GRANDE -->
    <div
      v-if="visorImagen"
      @click.self="visorImagen = null"
      class="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h4 class="font-bold text-sm text-slate-900 truncate">{{ visorImagen.titulo }}</h4>
            <p v-if="visorImagen.subtitulo" class="text-[11px] text-slate-500 truncate">
              {{ visorImagen.subtitulo }}
            </p>
          </div>
          <button @click="visorImagen = null" class="p-1.5 text-slate-500 hover:text-slate-900">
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
        <div class="bg-slate-100 p-3 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img
            :src="visorImagen.url"
            alt="Comprobante ampliado"
            class="max-h-[70vh] w-auto object-contain rounded-xl shadow-xs"
          />
        </div>
      </div>
    </div>

    <!-- MODAL: Asignar Nuevo Chofer -->
    <div
      v-if="mostrarModalAsignar"
      class="fixed inset-0 bg-slate-950/65 z-40 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
        <h3 class="font-bold text-base text-slate-900">Asignar chaleco a conductor</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1"
              >Nombre completo del chofer</label
            >
            <input
              v-model="nuevoChoferNombre"
              type="text"
              placeholder="Ej. Juan Pérez"
              class="w-full text-sm border border-slate-300 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Fecha de inicio</label>
            <input
              v-model="nuevoChoferInicio"
              type="date"
              class="w-full text-sm border border-slate-300 rounded-xl px-3 py-2.5"
            />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button
            @click="mostrarModalAsignar = false"
            :disabled="guardandoChofer"
            class="text-xs font-semibold text-slate-500 px-3 py-2"
          >
            Cancelar
          </button>
          <button
            @click="confirmarAsignacionChofer"
            :disabled="guardandoChofer || !nuevoChoferNombre.trim()"
            class="text-xs font-bold bg-slate-900 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-xl"
          >
            {{ guardandoChofer ? "Guardando..." : "Guardar y activar" }}
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: Configuración General -->
    <div
      v-if="mostrarModalConfig"
      class="fixed inset-0 bg-slate-950/65 z-40 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl">
        <h3 class="font-bold text-base text-slate-900">Configuración del sistema</h3>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 mb-1"
              >Tu nombre (Titular cuenta bancaria)</label
            >
            <input
              v-model="formConfig.titular_cuenta"
              type="text"
              class="w-full border border-slate-300 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Tarifa diaria (Bs)</label>
            <input
              v-model.number="formConfig.tarifa_diaria"
              type="number"
              class="w-full border border-slate-300 rounded-xl px-3 py-2.5"
            />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Imagen de tu QR fijo</label>
            <label
              class="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 bg-slate-50 rounded-xl p-3 cursor-pointer hover:bg-slate-100 transition"
            >
              <template v-if="cargandoQr">
                <span class="text-amber-700 font-semibold py-4">Cargando imagen del QR...</span>
              </template>
              <template v-else>
                <img
                  v-if="formConfig.qr_cobro_url"
                  :src="formConfig.qr_cobro_url"
                  alt="Vista previa QR"
                  class="w-28 h-28 object-contain rounded-lg mb-2 border border-slate-200 bg-white p-1"
                />
                <span class="font-semibold text-slate-800">
                  {{
                    formConfig.qr_cobro_url ? "Cambiar imagen del QR" : "Seleccionar imagen del QR"
                  }}
                </span>
                <span
                  v-if="estadoCargaQr"
                  class="mt-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full"
                >
                  {{ estadoCargaQr }}
                </span>
              </template>
              <input
                type="file"
                accept="image/*"
                @change="subirQrConfig"
                class="hidden"
                :disabled="cargandoQr"
              />
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button
            @click="mostrarModalConfig = false"
            :disabled="guardandoConfig"
            class="text-xs font-semibold text-slate-500 px-3 py-2"
          >
            Cerrar
          </button>
          <button
            @click="guardarConfiguracion"
            :disabled="guardandoConfig || cargandoQr"
            class="text-xs font-bold bg-slate-900 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-xl"
          >
            {{ guardandoConfig ? "Guardando..." : "Guardar cambios" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  addDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { hoyBolivia, formatearFechaCorta, comprimirImagen } from "../utils/helpers";

const PIN_CORRECTO = import.meta.env.VITE_ADMIN_PIN || "1234";
const autenticado = ref(false);
const pinIngresado = ref("");
const errorPin = ref(false);

const config = ref(null);
const todosLosDias = ref([]);
const todosLosPagos = ref([]);
const montosAprobacion = ref({});
const asignaciones = ref([]);

const mostrarHistorial = ref(false);
const historialExpandidoId = ref(null);
const fechaVistaHistorial = ref(new Date());
const detalleDiaHistorial = ref(null);

const confirmacionCambioDia = ref(null);
const visorImagen = ref(null);
const mensajeAdmin = ref("");
const hoy = hoyBolivia();

const filtroDesde = ref("");
const filtroHasta = ref("");
const fechaVista = ref(new Date());
const diaEditando = ref(null);

const mostrarModalAsignar = ref(false);
const nuevoChoferNombre = ref("");
const nuevoChoferInicio = ref(hoy);
const guardandoChofer = ref(false);

const mostrarModalConfig = ref(false);
const formConfig = ref({ titular_cuenta: "", tarifa_diaria: 10, qr_cobro_url: "" });
const cargandoQr = ref(false);
const estadoCargaQr = ref("");
const guardandoConfig = ref(false);

function mostrarNotificacion(texto) {
  mensajeAdmin.value = texto;
  setTimeout(() => {
    if (mensajeAdmin.value === texto) mensajeAdmin.value = "";
  }, 3500);
}

function abrirVisor(url, titulo, subtitulo = "") {
  visorImagen.value = { url, titulo, subtitulo };
}

function etiquetaEstado(estado) {
  const mapa = {
    pagado: "Pagado",
    adelantado: "Pago adelantado",
    debe: "Pendiente de pago (Debe)",
    pendiente_libre: "Día libre en revisión",
    libre: "Día libre (0 Bs)",
  };
  return mapa[estado] || "Sin registro";
}

function verificarPin() {
  if (pinIngresado.value === PIN_CORRECTO) {
    autenticado.value = true;
    iniciarEscuchas();
  } else {
    errorPin.value = true;
  }
}

function iniciarEscuchas() {
  fetch("/api/cron-diario").catch(() => {});

  onSnapshot(doc(db, "configuracion", "general"), (snap) => {
    if (snap.exists()) {
      config.value = snap.data();
      formConfig.value = {
        titular_cuenta: snap.data().titular_cuenta || "",
        tarifa_diaria: snap.data().tarifa_diaria || 10,
        qr_cobro_url: snap.data().qr_cobro_url || "",
      };
    }
  });

  onSnapshot(collection(db, "dias_registro"), (snap) => {
    const lista = [];
    snap.forEach((d) => lista.push({ id: d.id, ...d.data() }));
    todosLosDias.value = lista;
  });

  onSnapshot(collection(db, "pagos"), (snap) => {
    const lista = [];
    const tarifa = config.value?.tarifa_diaria || 10;
    snap.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      lista.push(data);
      if (data.estado === "pendiente_revision" && montosAprobacion.value[d.id] === undefined) {
        montosAprobacion.value[d.id] = data.monto > 0 ? data.monto : tarifa;
      }
    });
    lista.sort((a, b) => (b.creado_en?.seconds || 0) - (a.creado_en?.seconds || 0));
    todosLosPagos.value = lista;
  });

  onSnapshot(collection(db, "asignaciones"), (snap) => {
    const lista = [];
    snap.forEach((d) => lista.push({ id: d.id, ...d.data() }));
    lista.sort((a, b) => (b.fecha_inicio || "").localeCompare(a.fecha_inicio || ""));
    asignaciones.value = lista;
  });
}

const pagosPendientes = computed(() =>
  todosLosPagos.value.filter((p) => p.estado === "pendiente_revision"),
);

const diasLibresPendientes = computed(() =>
  todosLosDias.value.filter((d) => d.estado === "pendiente_libre"),
);

const pagoDelDiaEditando = computed(() => {
  const pagoId = diaEditando.value?.registro?.pago_id;
  if (!pagoId) return null;
  return todosLosPagos.value.find((p) => p.id === pagoId) || null;
});

const metricasFiltradas = computed(() => {
  const tarifa = config.value?.tarifa_diaria || 10;
  const filtrados = todosLosDias.value.filter((d) => {
    if (filtroDesde.value && d.fecha < filtroDesde.value) return false;
    if (filtroHasta.value && d.fecha > filtroHasta.value) return false;
    return true;
  });

  const diasPagados = filtrados.filter(
    (d) => d.estado === "pagado" || d.estado === "adelantado",
  ).length;
  const diasLibres = filtrados.filter((d) => d.estado === "libre").length;
  const diasDebe = filtrados.filter((d) => d.estado === "debe").length;

  return {
    diasPagados,
    diasLibres,
    totalBs: diasPagados * tarifa,
    deudaBs: diasDebe * tarifa,
  };
});

const historialConductores = computed(() => {
  return asignaciones.value.map((asig) => {
    const tarifa = asig.tarifa_diaria || config.value?.tarifa_diaria || 10;
    const diasAsig = todosLosDias.value
      .filter((d) => d.asignacion_id === asig.id)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));

    const diasTrabajados = diasAsig.filter(
      (d) => d.estado === "pagado" || d.estado === "adelantado",
    ).length;
    const diasLibres = diasAsig.filter((d) => d.estado === "libre").length;
    const diasDebe = diasAsig.filter((d) => d.estado === "debe").length;

    return {
      ...asig,
      diasAsig,
      diasTrabajados,
      diasLibres,
      totalRecaudadoBs: diasTrabajados * tarifa,
      deudaPendienteBs: diasDebe * tarifa,
    };
  });
});

// Calendario del historial por conductor
function alternarConductorHistorial(item) {
  if (historialExpandidoId.value === item.id) {
    historialExpandidoId.value = null;
    return;
  }
  historialExpandidoId.value = item.id;
  const fechaRef = item.diasAsig.length
    ? item.diasAsig[item.diasAsig.length - 1].fecha
    : item.fecha_inicio || hoy;
  const [y, m] = fechaRef.split("-").map(Number);
  fechaVistaHistorial.value = new Date(y, m - 1, 1);
}

const nombreMesHistorial = computed(() =>
  fechaVistaHistorial.value.toLocaleDateString("es-BO", { month: "long", year: "numeric" }),
);

const offsetMesHistorial = computed(() => {
  const primerDia = new Date(
    fechaVistaHistorial.value.getFullYear(),
    fechaVistaHistorial.value.getMonth(),
    1,
  ).getDay();
  return primerDia === 0 ? 6 : primerDia - 1;
});

function cambiarMesHistorial(delta) {
  fechaVistaHistorial.value = new Date(
    fechaVistaHistorial.value.getFullYear(),
    fechaVistaHistorial.value.getMonth() + delta,
    1,
  );
}

function diasMesHistorial(conductorItem) {
  const year = fechaVistaHistorial.value.getFullYear();
  const month = fechaVistaHistorial.value.getMonth();
  const totalDias = new Date(year, month + 1, 0).getDate();
  const mapa = Object.fromEntries(conductorItem.diasAsig.map((r) => [r.fecha, r]));

  const lista = [];
  for (let d = 1; d <= totalDias; d++) {
    const fechaStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    lista.push({ numero: d, fecha: fechaStr, registro: mapa[fechaStr] || null });
  }
  return lista;
}

function abrirDetalleDiaHistorial(dia, conductorItem) {
  const reg = dia.registro;
  if (!reg) return;
  const pago = reg.pago_id ? todosLosPagos.value.find((p) => p.id === reg.pago_id) : null;
  const imagenUrl = pago?.imagen_url || reg.dia_libre_info?.foto_url || "";

  detalleDiaHistorial.value = {
    chofer: conductorItem.chofer_nombre,
    fecha: dia.fecha,
    estado: reg.estado,
    monto_bs: reg.monto_bs,
    pago,
    motivoLibre: reg.dia_libre_info?.motivo || "",
    imagenUrl,
  };
}

// Calendario del chofer activo
const diasChoferActivo = computed(() =>
  todosLosDias.value.filter((d) => d.asignacion_id === config.value?.asignacion_activa_id),
);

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
  const mapa = Object.fromEntries(diasChoferActivo.value.map((r) => [r.fecha, r]));

  const lista = [];
  for (let d = 1; d <= totalDias; d++) {
    const fechaStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    lista.push({ numero: d, fecha: fechaStr, registro: mapa[fechaStr] || null });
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

function claseEstadoDia(estado) {
  switch (estado) {
    case "pagado":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "adelantado":
      return "bg-sky-100 text-sky-900 border-sky-300";
    case "debe":
      return "bg-rose-100 text-rose-900 border-rose-300";
    case "pendiente_libre":
      return "bg-amber-100 text-amber-900 border-amber-300";
    case "libre":
      return "bg-slate-200 text-slate-700 border-slate-300";
    default:
      return "bg-white text-slate-400 border-slate-200/70";
  }
}

function abrirModalAsignar() {
  nuevoChoferNombre.value = "";
  nuevoChoferInicio.value = hoyBolivia();
  mostrarModalAsignar.value = true;
}

function abrirModalConfig() {
  estadoCargaQr.value = formConfig.value.qr_cobro_url ? "QR guardado actualmente" : "";
  mostrarModalConfig.value = true;
}

// Advertencia obligatoria si el día ya está pagado o adelantado
function solicitarCambioDia(diaObj, nuevoEstado) {
  const estadoActual = diaObj?.registro?.estado;
  if (estadoActual === "pagado" || estadoActual === "adelantado") {
    confirmacionCambioDia.value = {
      fecha: diaObj.fecha,
      estadoActual,
      nuevoEstado,
    };
    return;
  }
  marcarDiaAdmin(diaObj.fecha, nuevoEstado);
}

async function confirmarCambioDiaPagado() {
  if (!confirmacionCambioDia.value) return;
  const { fecha, nuevoEstado } = confirmacionCambioDia.value;
  confirmacionCambioDia.value = null;
  await marcarDiaAdmin(fecha, nuevoEstado);
}

async function guardarChaleco() {
  if (config.value?.asignacion_activa_id) {
    try {
      await updateDoc(doc(db, "asignaciones", config.value.asignacion_activa_id), {
        estado: "finalizada",
        fecha_fin: hoy,
      });
    } catch {
      // Ignora si el documento anterior fue eliminado
    }
  }
  await setDoc(
    doc(db, "configuracion", "general"),
    {
      estado_chaleco: "guardado",
      asignacion_activa_id: null,
      chofer_actual_nombre: "",
    },
    { merge: true },
  );
  mostrarNotificacion("Chaleco marcado como guardado.");
}

async function confirmarAsignacionChofer() {
  const nombre = nuevoChoferNombre.value.trim();
  if (!nombre || guardandoChofer.value) return;

  guardandoChofer.value = true;
  try {
    if (config.value?.asignacion_activa_id) {
      try {
        await updateDoc(doc(db, "asignaciones", config.value.asignacion_activa_id), {
          estado: "finalizada",
          fecha_fin: hoy,
        });
      } catch {
        // Ignora si no existe
      }
    }

    const tarifaActual = config.value?.tarifa_diaria || 10;
    const nuevaAsigRef = await addDoc(collection(db, "asignaciones"), {
      chofer_nombre: nombre,
      tarifa_diaria: tarifaActual,
      fecha_inicio: nuevoChoferInicio.value,
      fecha_fin: null,
      estado: "activa",
    });

    await setDoc(
      doc(db, "configuracion", "general"),
      {
        estado_chaleco: "asignado",
        asignacion_activa_id: nuevaAsigRef.id,
        chofer_actual_nombre: nombre,
      },
      { merge: true },
    );

    await setDoc(doc(db, "dias_registro", `${nuevaAsigRef.id}_${nuevoChoferInicio.value}`), {
      asignacion_id: nuevaAsigRef.id,
      chofer_nombre: nombre,
      fecha: nuevoChoferInicio.value,
      estado: "debe",
      monto_bs: tarifaActual,
    });

    nuevoChoferNombre.value = "";
    mostrarModalAsignar.value = false;
    mostrarNotificacion(`Chaleco asignado a ${nombre}.`);
  } finally {
    guardandoChofer.value = false;
  }
}

async function marcarDiaAdmin(fecha, nuevoEstado) {
  const asigId = config.value?.asignacion_activa_id;
  if (!asigId) return;
  const tarifa = config.value?.tarifa_diaria || 10;

  await setDoc(
    doc(db, "dias_registro", `${asigId}_${fecha}`),
    {
      asignacion_id: asigId,
      chofer_nombre: config.value.chofer_actual_nombre,
      fecha,
      estado: nuevoEstado,
      monto_bs: nuevoEstado === "libre" ? 0 : tarifa,
    },
    { merge: true },
  );
  diaEditando.value = null;
  mostrarNotificacion(`Estado del ${formatearFechaCorta(fecha)} actualizado.`);
}

async function resolverDiaLibre(diaDocId, estadoFinal) {
  await updateDoc(doc(db, "dias_registro", diaDocId), {
    estado: estadoFinal,
    monto_bs: estadoFinal === "libre" ? 0 : config.value?.tarifa_diaria || 10,
  });
}

async function aprobarPagoManual(pago) {
  const tarifa = config.value?.tarifa_diaria || 10;
  const montoFinal = Number(montosAprobacion.value[pago.id]) || pago.monto || tarifa;
  const diasPagados = Math.max(1, Math.floor(montoFinal / tarifa));

  const diasAsig = todosLosDias.value
    .filter((d) => d.asignacion_id === pago.asignacion_id)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const deudas = diasAsig.filter((d) => d.estado === "debe").slice(0, diasPagados);
  const batch = writeBatch(db);
  const diasCubiertos = [];

  for (const d of deudas) {
    batch.update(doc(db, "dias_registro", d.id), {
      estado: "pagado",
      monto_bs: tarifa,
      pago_id: pago.id,
    });
    diasCubiertos.push(d.fecha);
  }

  const restantes = diasPagados - diasCubiertos.length;
  if (restantes > 0) {
    const ultimaFecha = diasAsig.length ? diasAsig[diasAsig.length - 1].fecha : hoy;
    const cursor = new Date(`${ultimaFecha}T12:00:00Z`);
    for (let i = 0; i < restantes; i++) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      const fechaStr = cursor.toISOString().split("T")[0];
      batch.set(
        doc(db, "dias_registro", `${pago.asignacion_id}_${fechaStr}`),
        {
          asignacion_id: pago.asignacion_id,
          chofer_nombre: pago.chofer_nombre,
          fecha: fechaStr,
          estado: "adelantado",
          monto_bs: tarifa,
          pago_id: pago.id,
        },
        { merge: true },
      );
      diasCubiertos.push(fechaStr);
    }
  }

  batch.update(doc(db, "pagos", pago.id), {
    estado: "aprobado",
    monto: montoFinal,
    dias_cubiertos: diasCubiertos,
  });

  await batch.commit();
  mostrarNotificacion(`Pago de ${montoFinal} Bs aprobado (${diasCubiertos.length} día/s).`);
}

async function rechazarPagoManual(pagoId) {
  await updateDoc(doc(db, "pagos", pagoId), { estado: "rechazado" });
  mostrarNotificacion("Comprobante rechazado.");
}

async function subirQrConfig(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  cargandoQr.value = true;
  estadoCargaQr.value = "";
  try {
    const { dataUrl } = await comprimirImagen(file, 600, 0.85);
    formConfig.value.qr_cobro_url = dataUrl;
    estadoCargaQr.value = "QR cargado. Presiona Guardar cambios";
  } finally {
    cargandoQr.value = false;
    e.target.value = "";
  }
}

async function guardarConfiguracion() {
  guardandoConfig.value = true;
  try {
    await setDoc(doc(db, "configuracion", "general"), formConfig.value, { merge: true });
    mostrarModalConfig.value = false;
    mostrarNotificacion("Configuración y QR guardados correctamente.");
  } finally {
    guardandoConfig.value = false;
  }
}
</script>
