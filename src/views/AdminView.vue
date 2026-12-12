<template>
  <div class="min-h-screen bg-stone-100 text-stone-900 pb-16">
    <!-- Pantalla de acceso con PIN -->
    <div v-if="!autenticado" class="min-h-screen flex items-center justify-center px-4">
      <form @submit.prevent="verificarPin" class="bg-white w-full max-w-xs rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
        <div>
          <h1 class="text-lg font-bold text-stone-900">Panel Administrador</h1>
          <p class="text-xs text-stone-500 mt-0.5">Ingresa tu PIN de gestión del chaleco</p>
        </div>
        <input
          v-model="pinIngresado"
          type="password"
          inputmode="numeric"
          placeholder="••••"
          class="w-full text-center tracking-[0.4em] text-lg font-bold border border-stone-300 rounded-xl py-2.5 focus:outline-none focus:border-stone-900"
        />
        <p v-if="errorPin" class="text-xs text-rose-600 text-center">PIN incorrecto</p>
        <button type="submit" class="w-full bg-stone-900 text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-stone-800">
          Entrar
        </button>
      </form>
    </div>

    <!-- Panel Principal -->
    <template v-else>
      <header class="bg-white border-b border-stone-200 sticky top-0 z-20">
        <div class="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <span class="font-bold text-sm tracking-tight">Administración · Chaleco</span>
          <button @click="abrirModalConfig" class="text-xs font-medium text-stone-600 hover:text-stone-900 bg-stone-100 px-3 py-1.5 rounded-lg">
            Configurar QR
          </button>
        </div>
      </header>

      <main class="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        <!-- Aviso temporal de confirmación -->
        <div v-if="mensajeAdmin" class="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium px-4 py-3 rounded-xl flex items-center justify-between">
          <span>{{ mensajeAdmin }}</span>
          <button @click="mensajeAdmin = ''" class="font-bold opacity-60 hover:opacity-100">✕</button>
        </div>

        <!-- 1. Estado del Chaleco y Cambio de Chofer -->
        <section class="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full" :class="config?.estado_chaleco === 'asignado' ? 'bg-emerald-600' : 'bg-stone-400'"></span>
              <span class="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {{ config?.estado_chaleco === 'asignado' ? 'Chaleco en uso' : 'Chaleco guardado' }}
              </span>
            </div>
            <h2 class="text-xl font-bold text-stone-900 mt-1">
              {{ config?.estado_chaleco === 'asignado' && config?.chofer_actual_nombre ? config.chofer_actual_nombre : 'Sin chofer asignado' }}
            </h2>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              v-if="config?.estado_chaleco === 'asignado'"
              @click="guardarChaleco"
              class="text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 px-3.5 py-2.5 rounded-xl transition"
            >
              Recibir y guardar chaleco
            </button>
            <button
              @click="abrirModalAsignar"
              class="text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 rounded-xl transition"
            >
              {{ config?.estado_chaleco === 'asignado' ? 'Cambiar de chofer' : 'Entregar a chofer' }}
            </button>
          </div>
        </section>

        <!-- 2. Alertas Pendientes de Aprobación -->
        <section v-if="pagosPendientes.length || diasLibresPendientes.length" class="space-y-3">
          <h3 class="text-xs font-bold uppercase tracking-wider text-amber-700">Requieren tu revisión</h3>

          <!-- Comprobantes en revisión -->
          <div v-for="pago in pagosPendientes" :key="pago.id" class="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 justify-between">
            <div class="flex gap-3 min-w-0">
              <button
                v-if="pago.imagen_url"
                @click="abrirVisor(pago.imagen_url, `Comprobante · ${pago.chofer_nombre}`, pago.motivo_revision)"
                class="relative shrink-0 group cursor-pointer"
                title="Toca para ampliar"
              >
                <img :src="pago.imagen_url" class="w-16 h-20 object-cover rounded-lg border border-amber-300" />
                <span class="absolute inset-x-0 bottom-0 bg-stone-900/75 text-white text-[9px] text-center py-0.5 rounded-b-lg">
                  Ampliar
                </span>
              </button>

              <div class="text-xs space-y-1.5 min-w-0">
                <span class="inline-block font-bold text-amber-900">Comprobante en revisión · {{ pago.chofer_nombre }}</span>
                <p class="text-amber-800 break-words line-clamp-2">{{ pago.motivo_revision }}</p>

                <div class="flex flex-wrap items-center gap-2 pt-1">
                  <label class="text-[11px] font-medium text-stone-700">Monto a aprobar (Bs):</label>
                  <input
                    v-model.number="montosAprobacion[pago.id]"
                    type="number"
                    min="1"
                    step="10"
                    class="w-20 bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold tabular-nums"
                  />
                  <button
                    v-if="pago.imagen_url"
                    @click="abrirVisor(pago.imagen_url, `Comprobante · ${pago.chofer_nombre}`, `Monto leído: ${pago.monto} Bs`)"
                    class="text-[11px] font-semibold text-stone-800 underline"
                  >
                    Ver imagen grande
                  </button>
                </div>
              </div>
            </div>

            <div class="flex sm:flex-col justify-end gap-2 shrink-0">
              <button @click="aprobarPagoManual(pago)" class="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg">
                Aprobar pago
              </button>
              <button @click="rechazarPagoManual(pago.id)" class="text-xs font-semibold bg-white border border-stone-300 text-stone-700 px-3 py-1.5 rounded-lg">
                Rechazar
              </button>
            </div>
          </div>

          <!-- Solicitudes de días sin trabajo -->
          <div v-for="dia in diasLibresPendientes" :key="dia.id" class="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 justify-between">
            <div class="flex gap-3">
              <button
                v-if="dia.dia_libre_info?.foto_url"
                @click="abrirVisor(dia.dia_libre_info.foto_url, `Evidencia día libre · ${formatearFechaCorta(dia.fecha)}`, dia.dia_libre_info?.motivo)"
                class="relative shrink-0 cursor-pointer"
              >
                <img :src="dia.dia_libre_info.foto_url" class="w-16 h-20 object-cover rounded-lg border border-amber-300" />
                <span class="absolute inset-x-0 bottom-0 bg-stone-900/75 text-white text-[9px] text-center py-0.5 rounded-b-lg">
                  Ampliar
                </span>
              </button>
              <div class="text-xs space-y-1">
                <span class="inline-block font-bold text-amber-900">Solicitud día libre · {{ formatearFechaCorta(dia.fecha) }}</span>
                <p class="text-stone-700">Chofer: {{ dia.chofer_nombre }}</p>
                <p class="text-stone-600">Motivo: "{{ dia.dia_libre_info?.motivo }}"</p>
              </div>
            </div>
            <div class="flex sm:flex-col justify-end gap-2 shrink-0">
              <button @click="resolverDiaLibre(dia.id, 'libre')" class="text-xs font-semibold bg-stone-900 text-white px-3 py-1.5 rounded-lg">
                Aprobar libre (0 Bs)
              </button>
              <button @click="resolverDiaLibre(dia.id, 'debe')" class="text-xs font-semibold bg-white border border-rose-300 text-rose-700 px-3 py-1.5 rounded-lg">
                Rechazar (Cobrar 10 Bs)
              </button>
            </div>
          </div>
        </section>

        <!-- 3. Reporte Histórico y Filtro por Rango de Fechas -->
        <section class="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 class="font-bold text-sm text-stone-900">Resumen de Ingresos y Días</h3>
            <div class="flex items-center gap-2 text-xs">
              <input v-model="filtroDesde" type="date" class="border border-stone-200 rounded-lg px-2 py-1" />
              <span class="text-stone-400">a</span>
              <input v-model="filtroHasta" type="date" class="border border-stone-200 rounded-lg px-2 py-1" />
              <button v-if="filtroDesde || filtroHasta" @click="filtroDesde = ''; filtroHasta = ''" class="text-stone-500 underline">
                Todo
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-stone-50 p-3.5 rounded-xl border border-stone-100">
              <p class="text-[11px] text-stone-500">Total recaudado</p>
              <p class="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">{{ metricasFiltradas.totalBs }} Bs</p>
            </div>
            <div class="bg-stone-50 p-3.5 rounded-xl border border-stone-100">
              <p class="text-[11px] text-stone-500">Días pagados</p>
              <p class="text-xl font-bold text-stone-900 tabular-nums mt-0.5">{{ metricasFiltradas.diasPagados }}</p>
            </div>
            <div class="bg-stone-50 p-3.5 rounded-xl border border-stone-100">
              <p class="text-[11px] text-stone-500">Días libres (0 Bs)</p>
              <p class="text-xl font-bold text-stone-600 tabular-nums mt-0.5">{{ metricasFiltradas.diasLibres }}</p>
            </div>
            <div class="bg-stone-50 p-3.5 rounded-xl border border-stone-100">
              <p class="text-[11px] text-stone-500">Por cobrar</p>
              <p class="text-xl font-bold text-rose-600 tabular-nums mt-0.5">{{ metricasFiltradas.deudaBs }} Bs</p>
            </div>
          </div>
        </section>

        <!-- 4. Calendario Interactivo del Chofer Actual -->
        <section v-if="config?.estado_chaleco === 'asignado'" class="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-bold text-sm text-stone-900 capitalize">Calendario · {{ nombreMesActual }}</h3>
              <p class="text-xs text-stone-500">Toca un día para ver su comprobante, marcar efectivo o día libre</p>
            </div>
            <div class="flex gap-1">
              <button @click="cambiarMes(-1)" class="px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-bold">‹</button>
              <button @click="cambiarMes(1)" class="px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-bold">›</button>
            </div>
          </div>

          <div class="grid grid-cols-7 text-center text-[11px] font-medium text-stone-400">
            <span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span><span>Sá</span><span>Do</span>
          </div>

          <div class="grid grid-cols-7 gap-1.5">
            <div v-for="n in offsetPrimerDia" :key="'adm-empty-' + n"></div>
            <button
              v-for="dia in diasDelMes"
              :key="dia.fecha"
              @click="diaEditando = dia"
              class="h-12 rounded-xl border flex flex-col items-center justify-center text-xs font-semibold tabular-nums transition"
              :class="claseEstadoDia(dia.registro?.estado)"
            >
              <span>{{ dia.numero }}</span>
              <span class="text-[9px] font-normal opacity-80">
                {{ dia.registro?.estado === 'pagado' ? '10 Bs' : dia.registro?.estado === 'adelantado' ? 'Adel.' : dia.registro?.estado === 'debe' ? 'Debe' : dia.registro?.estado === 'libre' ? 'Libre' : '' }}
              </span>
            </button>
          </div>

          <!-- Acciones rápidas y comprobante del día seleccionado -->
          <div v-if="diaEditando" class="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold text-stone-900">Fecha: {{ formatearFechaCorta(diaEditando.fecha) }}</p>
                <p class="text-xs text-stone-500">Estado actual: {{ diaEditando.registro?.estado || 'Sin registro' }}</p>
              </div>

              <!-- Ver comprobante si este día fue cubierto por un pago con imagen -->
              <button
                v-if="pagoDelDiaEditando?.imagen_url"
                @click="abrirVisor(
                  pagoDelDiaEditando.imagen_url,
                  `Comprobante · ${pagoDelDiaEditando.monto} Bs (${pagoDelDiaEditando.banco_origen || 'QR'})`,
                  `Op. ${pagoDelDiaEditando.nro_transaccion || 'N/A'} · Cubre: ${(pagoDelDiaEditando.dias_cubiertos || []).join(', ')}`
                )"
                class="self-start sm:self-auto text-xs font-semibold bg-stone-900 text-white px-3 py-1.5 rounded-lg"
              >
                Ver comprobante ({{ pagoDelDiaEditando.monto }} Bs)
              </button>

              <!-- Ver foto si fue día libre con evidencia -->
              <button
                v-else-if="diaEditando.registro?.dia_libre_info?.foto_url"
                @click="abrirVisor(
                  diaEditando.registro.dia_libre_info.foto_url,
                  `Evidencia día libre · ${formatearFechaCorta(diaEditando.fecha)}`,
                  diaEditando.registro.dia_libre_info.motivo
                )"
                class="self-start sm:self-auto text-xs font-semibold bg-stone-800 text-white px-3 py-1.5 rounded-lg"
              >
                Ver foto de día libre
              </button>
            </div>

            <div class="flex flex-wrap gap-2 pt-1 border-t border-stone-200/70">
              <button @click="marcarDiaAdmin(diaEditando.fecha, 'pagado')" class="text-xs font-semibold bg-emerald-600 text-white px-3 py-1.5 rounded-lg">
                Cobrado en efectivo (10 Bs)
              </button>
              <button @click="marcarDiaAdmin(diaEditando.fecha, 'libre')" class="text-xs font-semibold bg-stone-700 text-white px-3 py-1.5 rounded-lg">
                No trabajó (0 Bs)
              </button>
              <button @click="marcarDiaAdmin(diaEditando.fecha, 'debe')" class="text-xs font-semibold bg-rose-100 text-rose-800 px-3 py-1.5 rounded-lg">
                Marcar deuda
              </button>
            </div>
          </div>
        </section>

        <!-- 5. Botón Compacto: Comprobantes Recibidos (Para auditar aprobaciones automáticas y manuales) -->
        <section class="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <button
            @click="mostrarComprobantes = !mostrarComprobantes"
            class="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-stone-50 transition"
          >
            <div class="flex items-center gap-2.5">
              <span class="font-bold text-sm text-stone-900">Comprobantes recibidos</span>
              <span class="text-xs font-medium bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md tabular-nums">
                {{ todosLosPagos.length }}
              </span>
            </div>
            <span class="text-stone-400 text-xs font-bold">{{ mostrarComprobantes ? '▲' : '▼' }}</span>
          </button>

          <div v-if="mostrarComprobantes" class="border-t border-stone-100 px-5 py-3">
            <p v-if="!todosLosPagos.length" class="text-xs text-stone-400 text-center py-4">
              Aún no se han subido comprobantes.
            </p>

            <div v-else class="divide-y divide-stone-100">
              <div v-for="pago in todosLosPagos" :key="pago.id" class="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                <div class="min-w-0 text-xs space-y-0.5">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-stone-900 tabular-nums">{{ pago.monto }} Bs</span>
                    <span class="text-stone-600">· {{ pago.chofer_nombre }}</span>
                    <span
                      class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      :class="{
                        'bg-emerald-100 text-emerald-800': pago.estado === 'aprobado',
                        'bg-amber-100 text-amber-800': pago.estado === 'pendiente_revision',
                        'bg-rose-100 text-rose-800': pago.estado === 'rechazado',
                      }"
                    >
                      {{ pago.estado === 'aprobado' ? 'Aprobado' : pago.estado === 'pendiente_revision' ? 'En revisión' : 'Rechazado' }}
                    </span>
                  </div>
                  <p class="text-[11px] text-stone-500 truncate">
                    {{ pago.banco_origen || 'Transferencia' }} · Op. {{ pago.nro_transaccion || 'N/A' }}
                    <template v-if="pago.dias_cubiertos?.length">
                      · Días: {{ pago.dias_cubiertos.join(', ') }}
                    </template>
                  </p>
                </div>

                <button
                  v-if="pago.imagen_url"
                  @click="abrirVisor(
                    pago.imagen_url,
                    `${pago.chofer_nombre} · ${pago.monto} Bs (${pago.estado})`,
                    `Op. ${pago.nro_transaccion || 'N/A'} · ${pago.dias_cubiertos?.length ? 'Días: ' + pago.dias_cubiertos.join(', ') : (pago.motivo_revision || '')}`
                  )"
                  class="shrink-0 text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 px-3 py-1.5 rounded-lg transition"
                >
                  Ver foto
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. Botón Compacto: Historial de Conductores -->
        <section class="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <button
            @click="mostrarHistorial = !mostrarHistorial"
            class="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-stone-50 transition"
          >
            <div class="flex items-center gap-2.5">
              <span class="font-bold text-sm text-stone-900">Historial de conductores</span>
              <span class="text-xs font-medium bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md tabular-nums">
                {{ historialConductores.length }}
              </span>
            </div>
            <span class="text-stone-400 text-xs font-bold">{{ mostrarHistorial ? '▲' : '▼' }}</span>
          </button>

          <div v-if="mostrarHistorial" class="border-t border-stone-100 px-5 py-3">
            <p v-if="!historialConductores.length" class="text-xs text-stone-400 text-center py-4">
              Aún no hay conductores registrados.
            </p>

            <div v-else class="divide-y divide-stone-100">
              <div v-for="item in historialConductores" :key="item.id" class="py-2.5 first:pt-1 last:pb-1">
                <button
                  @click="historialExpandidoId = historialExpandidoId === item.id ? null : item.id"
                  class="w-full flex items-center justify-between text-left py-1"
                >
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-sm text-stone-900">{{ item.chofer_nombre }}</span>
                    <span
                      class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      :class="item.estado === 'activa' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'"
                    >
                      {{ item.estado === 'activa' ? 'Actual' : 'Finalizado' }}
                    </span>
                  </div>
                  <span class="text-stone-400 text-[11px]">{{ historialExpandidoId === item.id ? 'Ocultar' : 'Ver detalle' }}</span>
                </button>

                <div v-if="historialExpandidoId === item.id" class="mt-2 bg-stone-50 rounded-xl p-3.5 border border-stone-200/70 space-y-2.5 text-xs">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-stone-600">
                      Periodo: <strong>{{ formatearFechaCorta(item.fecha_inicio) }}</strong> al <strong>{{ item.fecha_fin ? formatearFechaCorta(item.fecha_fin) : 'presente' }}</strong>
                    </p>
                    <p class="font-bold text-emerald-700 tabular-nums">{{ item.totalRecaudadoBs }} Bs recaudados</p>
                  </div>

                  <p class="text-stone-500 tabular-nums">
                    {{ item.diasTrabajados }} días trabajados · {{ item.diasLibres }} libres
                    <span v-if="item.deudaPendienteBs > 0" class="text-rose-600 font-semibold">
                      · Debe {{ item.deudaPendienteBs }} Bs
                    </span>
                  </p>

                  <div v-if="item.diasAsig.length" class="flex flex-wrap gap-1.5 pt-1">
                    <span
                      v-for="dia in item.diasAsig"
                      :key="dia.id"
                      class="text-[11px] px-2 py-0.5 rounded-md border tabular-nums"
                      :class="claseEstadoDia(dia.estado)"
                    >
                      {{ formatearFechaCorta(dia.fecha) }} ({{ dia.estado }})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </template>

    <!-- MODAL VISOR DE IMAGEN EN GRANDE (Comprobantes y Evidencias) -->
    <div
      v-if="visorImagen"
      @click.self="visorImagen = null"
      class="fixed inset-0 bg-stone-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-stone-200 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <h4 class="font-bold text-sm text-stone-900 truncate">{{ visorImagen.titulo }}</h4>
            <p v-if="visorImagen.subtitulo" class="text-[11px] text-stone-500 truncate">{{ visorImagen.subtitulo }}</p>
          </div>
          <button @click="visorImagen = null" class="text-stone-500 hover:text-stone-900 font-bold text-sm px-2 py-1">✕</button>
        </div>
        <div class="bg-stone-100 p-3 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img :src="visorImagen.url" alt="Comprobante ampliado" class="max-h-[70vh] w-auto object-contain rounded-lg shadow-xs" />
        </div>
      </div>
    </div>

    <!-- MODAL: Asignar Nuevo Chofer -->
    <div v-if="mostrarModalAsignar" class="fixed inset-0 bg-stone-900/50 z-40 flex items-center justify-center p-4">
      <div class="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4">
        <h3 class="font-bold text-base">Asignar chaleco a conductor</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-stone-600 mb-1">Nombre completo del chofer</label>
            <input v-model="nuevoChoferNombre" type="text" placeholder="Ej. Juan Pérez" class="w-full text-sm border border-stone-300 rounded-xl px-3 py-2" />
          </div>
          <div>
            <label class="block text-xs font-medium text-stone-600 mb-1">Fecha de inicio</label>
            <input v-model="nuevoChoferInicio" type="date" class="w-full text-sm border border-stone-300 rounded-xl px-3 py-2" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="mostrarModalAsignar = false" :disabled="guardandoChofer" class="text-xs font-medium text-stone-500 px-3 py-2">Cancelar</button>
          <button
            @click="confirmarAsignacionChofer"
            :disabled="guardandoChofer || !nuevoChoferNombre.trim()"
            class="text-xs font-semibold bg-stone-900 disabled:bg-stone-300 text-white px-4 py-2 rounded-xl"
          >
            {{ guardandoChofer ? 'Guardando...' : 'Guardar y activar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL: Configuración General -->
    <div v-if="mostrarModalConfig" class="fixed inset-0 bg-stone-900/50 z-40 flex items-center justify-center p-4">
      <div class="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4">
        <h3 class="font-bold text-base">Configuración del sistema</h3>
        <div class="space-y-3 text-xs">
          <div>
            <label class="block font-medium text-stone-600 mb-1">Tu nombre (Titular cuenta bancaria)</label>
            <input v-model="formConfig.titular_cuenta" type="text" class="w-full border border-stone-300 rounded-xl px-3 py-2" />
          </div>
          <div>
            <label class="block font-medium text-stone-600 mb-1">Tarifa diaria (Bs)</label>
            <input v-model.number="formConfig.tarifa_diaria" type="number" class="w-full border border-stone-300 rounded-xl px-3 py-2" />
          </div>
          <div>
            <label class="block font-medium text-stone-600 mb-1">Imagen de tu QR fijo</label>
            <label class="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-xl p-3 cursor-pointer hover:bg-stone-50 transition">
              <template v-if="cargandoQr">
                <span class="text-amber-700 font-semibold py-4">Cargando imagen del QR...</span>
              </template>
              <template v-else>
                <img v-if="formConfig.qr_cobro_url" :src="formConfig.qr_cobro_url" alt="Vista previa QR" class="w-28 h-28 object-contain rounded-lg mb-2 border border-stone-200 bg-white p-1" />
                <span class="font-semibold text-stone-800">
                  {{ formConfig.qr_cobro_url ? 'Cambiar imagen del QR' : 'Seleccionar imagen del QR' }}
                </span>
                <span v-if="estadoCargaQr" class="mt-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {{ estadoCargaQr }}
                </span>
              </template>
              <input type="file" accept="image/*" @change="subirQrConfig" class="hidden" :disabled="cargandoQr" />
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button @click="mostrarModalConfig = false" :disabled="guardandoConfig" class="text-xs font-medium text-stone-500 px-3 py-2">Cerrar</button>
          <button
            @click="guardarConfiguracion"
            :disabled="guardandoConfig || cargandoQr"
            class="text-xs font-semibold bg-stone-900 disabled:bg-stone-300 text-white px-4 py-2 rounded-xl"
          >
            {{ guardandoConfig ? 'Guardando...' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { doc, collection, onSnapshot, setDoc, updateDoc, addDoc, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'
import { hoyBolivia, formatearFechaCorta, comprimirImagen } from '../utils/helpers'

const PIN_CORRECTO = import.meta.env.VITE_ADMIN_PIN || '1234'
const autenticado = ref(false)
const pinIngresado = ref('')
const errorPin = ref(false)

const config = ref(null)
const todosLosDias = ref([])
const todosLosPagos = ref([])
const montosAprobacion = ref({})
const asignaciones = ref([])

const mostrarComprobantes = ref(false)
const mostrarHistorial = ref(false)
const historialExpandidoId = ref(null)
const visorImagen = ref(null)
const mensajeAdmin = ref('')
const hoy = hoyBolivia()

// Filtros y calendario
const filtroDesde = ref('')
const filtroHasta = ref('')
const fechaVista = ref(new Date())
const diaEditando = ref(null)

// Modales
const mostrarModalAsignar = ref(false)
const nuevoChoferNombre = ref('')
const nuevoChoferInicio = ref(hoy)
const guardandoChofer = ref(false)

const mostrarModalConfig = ref(false)
const formConfig = ref({ titular_cuenta: '', tarifa_diaria: 10, qr_cobro_url: '' })
const cargandoQr = ref(false)
const estadoCargaQr = ref('')
const guardandoConfig = ref(false)

function mostrarNotificacion(texto) {
  mensajeAdmin.value = texto
  setTimeout(() => {
    if (mensajeAdmin.value === texto) mensajeAdmin.value = ''
  }, 3500)
}

function abrirVisor(url, titulo, subtitulo = '') {
  visorImagen.value = { url, titulo, subtitulo }
}

function verificarPin() {
  if (pinIngresado.value === PIN_CORRECTO) {
    autenticado.value = true
    iniciarEscuchas()
  } else {
    errorPin.value = true
  }
}

function iniciarEscuchas() {
  onSnapshot(doc(db, 'configuracion', 'general'), (snap) => {
    if (snap.exists()) {
      config.value = snap.data()
      formConfig.value = {
        titular_cuenta: snap.data().titular_cuenta || '',
        tarifa_diaria: snap.data().tarifa_diaria || 10,
        qr_cobro_url: snap.data().qr_cobro_url || '',
      }
    }
  })

  onSnapshot(collection(db, 'dias_registro'), (snap) => {
    const lista = []
    snap.forEach((d) => lista.push({ id: d.id, ...d.data() }))
    todosLosDias.value = lista
  })

  // Escucha TODOS los pagos (pendientes, aprobados y rechazados) para ver sus fotos
  onSnapshot(collection(db, 'pagos'), (snap) => {
    const lista = []
    const tarifa = config.value?.tarifa_diaria || 10
    snap.forEach((d) => {
      const data = { id: d.id, ...d.data() }
      lista.push(data)
      if (data.estado === 'pendiente_revision' && montosAprobacion.value[d.id] === undefined) {
        montosAprobacion.value[d.id] = data.monto > 0 ? data.monto : tarifa
      }
    })
    lista.sort((a, b) => (b.creado_en?.seconds || 0) - (a.creado_en?.seconds || 0))
    todosLosPagos.value = lista
  })

  onSnapshot(collection(db, 'asignaciones'), (snap) => {
    const lista = []
    snap.forEach((d) => lista.push({ id: d.id, ...d.data() }))
    lista.sort((a, b) => (b.fecha_inicio || '').localeCompare(a.fecha_inicio || ''))
    asignaciones.value = lista
  })
}

const pagosPendientes = computed(() =>
  todosLosPagos.value.filter((p) => p.estado === 'pendiente_revision')
)

const diasLibresPendientes = computed(() =>
  todosLosDias.value.filter((d) => d.estado === 'pendiente_libre')
)

const pagoDelDiaEditando = computed(() => {
  const pagoId = diaEditando.value?.registro?.pago_id
  if (!pagoId) return null
  return todosLosPagos.value.find((p) => p.id === pagoId) || null
})

const metricasFiltradas = computed(() => {
  const tarifa = config.value?.tarifa_diaria || 10
  const filtrados = todosLosDias.value.filter((d) => {
    if (filtroDesde.value && d.fecha < filtroDesde.value) return false
    if (filtroHasta.value && d.fecha > filtroHasta.value) return false
    return true
  })

  const diasPagados = filtrados.filter((d) => d.estado === 'pagado' || d.estado === 'adelantado').length
  const diasLibres = filtrados.filter((d) => d.estado === 'libre').length
  const diasDebe = filtrados.filter((d) => d.estado === 'debe').length

  return {
    diasPagados,
    diasLibres,
    totalBs: diasPagados * tarifa,
    deudaBs: diasDebe * tarifa,
  }
})

const historialConductores = computed(() => {
  return asignaciones.value.map((asig) => {
    const tarifa = asig.tarifa_diaria || config.value?.tarifa_diaria || 10
    const diasAsig = todosLosDias.value
      .filter((d) => d.asignacion_id === asig.id)
      .sort((a, b) => a.fecha.localeCompare(b.fecha))

    const diasTrabajados = diasAsig.filter((d) => d.estado === 'pagado' || d.estado === 'adelantado').length
    const diasLibres = diasAsig.filter((d) => d.estado === 'libre').length
    const diasDebe = diasAsig.filter((d) => d.estado === 'debe').length

    return {
      ...asig,
      diasAsig,
      diasTrabajados,
      diasLibres,
      totalRecaudadoBs: diasTrabajados * tarifa,
      deudaPendienteBs: diasDebe * tarifa,
    }
  })
})

const diasChoferActivo = computed(() =>
  todosLosDias.value.filter((d) => d.asignacion_id === config.value?.asignacion_activa_id)
)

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
  const mapa = Object.fromEntries(diasChoferActivo.value.map((r) => [r.fecha, r]))

  const lista = []
  for (let d = 1; d <= totalDias; d++) {
    const fechaStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    lista.push({ numero: d, fecha: fechaStr, registro: mapa[fechaStr] || null })
  }
  return lista
})

function cambiarMes(delta) {
  fechaVista.value = new Date(fechaVista.value.getFullYear(), fechaVista.value.getMonth() + delta, 1)
}

function claseEstadoDia(estado) {
  switch (estado) {
    case 'pagado': return 'bg-emerald-100 text-emerald-900 border-emerald-300'
    case 'adelantado': return 'bg-sky-100 text-sky-900 border-sky-300'
    case 'debe': return 'bg-rose-100 text-rose-900 border-rose-300'
    case 'pendiente_libre': return 'bg-amber-100 text-amber-900 border-amber-300'
    case 'libre': return 'bg-stone-200 text-stone-700 border-stone-300'
    default: return 'bg-stone-50 text-stone-400 border-stone-100'
  }
}

function abrirModalAsignar() {
  nuevoChoferNombre.value = ''
  nuevoChoferInicio.value = hoyBolivia()
  mostrarModalAsignar.value = true
}

function abrirModalConfig() {
  estadoCargaQr.value = formConfig.value.qr_cobro_url ? 'QR guardado actualmente ✓' : ''
  mostrarModalConfig.value = true
}

async function guardarChaleco() {
  if (config.value?.asignacion_activa_id) {
    try {
      await updateDoc(doc(db, 'asignaciones', config.value.asignacion_activa_id), {
        estado: 'finalizada',
        fecha_fin: hoy,
      })
    } catch (e) {
      // Ignora si fue borrado manualmente
    }
  }
  await setDoc(
    doc(db, 'configuracion', 'general'),
    {
      estado_chaleco: 'guardado',
      asignacion_activa_id: null,
      chofer_actual_nombre: '',
    },
    { merge: true }
  )
  mostrarNotificacion('Chaleco marcado como guardado.')
}

async function confirmarAsignacionChofer() {
  const nombre = nuevoChoferNombre.value.trim()
  if (!nombre || guardandoChofer.value) return

  guardandoChofer.value = true
  try {
    if (config.value?.asignacion_activa_id) {
      try {
        await updateDoc(doc(db, 'asignaciones', config.value.asignacion_activa_id), {
          estado: 'finalizada',
          fecha_fin: hoy,
        })
      } catch (e) {
        // Ignora si no existe
      }
    }

    const tarifaActual = config.value?.tarifa_diaria || 10
    const nuevaAsigRef = await addDoc(collection(db, 'asignaciones'), {
      chofer_nombre: nombre,
      tarifa_diaria: tarifaActual,
      fecha_inicio: nuevoChoferInicio.value,
      fecha_fin: null,
      estado: 'activa',
    })

    await setDoc(
      doc(db, 'configuracion', 'general'),
      {
        estado_chaleco: 'asignado',
        asignacion_activa_id: nuevaAsigRef.id,
        chofer_actual_nombre: nombre,
      },
      { merge: true }
    )

    await setDoc(doc(db, 'dias_registro', `${nuevaAsigRef.id}_${nuevoChoferInicio.value}`), {
      asignacion_id: nuevaAsigRef.id,
      chofer_nombre: nombre,
      fecha: nuevoChoferInicio.value,
      estado: 'debe',
      monto_bs: tarifaActual,
    })

    nuevoChoferNombre.value = ''
    mostrarModalAsignar.value = false
    mostrarNotificacion(`Chaleco asignado a ${nombre}.`)
  } finally {
    guardandoChofer.value = false
  }
}

async function marcarDiaAdmin(fecha, nuevoEstado) {
  const asigId = config.value?.asignacion_activa_id
  if (!asigId) return
  const tarifa = config.value?.tarifa_diaria || 10

  await setDoc(
    doc(db, 'dias_registro', `${asigId}_${fecha}`),
    {
      asignacion_id: asigId,
      chofer_nombre: config.value.chofer_actual_nombre,
      fecha,
      estado: nuevoEstado,
      monto_bs: nuevoEstado === 'libre' ? 0 : tarifa,
    },
    { merge: true }
  )
  diaEditando.value = null
}

async function resolverDiaLibre(diaDocId, estadoFinal) {
  await updateDoc(doc(db, 'dias_registro', diaDocId), {
    estado: estadoFinal,
    monto_bs: estadoFinal === 'libre' ? 0 : config.value?.tarifa_diaria || 10,
  })
}

// Aprobación manual: cubre días "debe" y, si sobra monto, marca días "adelantado"
async function aprobarPagoManual(pago) {
  const tarifa = config.value?.tarifa_diaria || 10
  const montoFinal = Number(montosAprobacion.value[pago.id]) || pago.monto || tarifa
  const diasPagados = Math.max(1, Math.floor(montoFinal / tarifa))

  const diasAsig = todosLosDias.value
    .filter((d) => d.asignacion_id === pago.asignacion_id)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))

  const deudas = diasAsig.filter((d) => d.estado === 'debe').slice(0, diasPagados)
  const batch = writeBatch(db)
  const diasCubiertos = []

  for (const d of deudas) {
    batch.update(doc(db, 'dias_registro', d.id), {
      estado: 'pagado',
      monto_bs: tarifa,
      pago_id: pago.id,
    })
    diasCubiertos.push(d.fecha)
  }

  const restantes = diasPagados - diasCubiertos.length
  if (restantes > 0) {
    const ultimaFecha = diasAsig.length ? diasAsig[diasAsig.length - 1].fecha : hoy
    const cursor = new Date(`${ultimaFecha}T12:00:00Z`)
    for (let i = 0; i < restantes; i++) {
      cursor.setUTCDate(cursor.getUTCDate() + 1)
      const fechaStr = cursor.toISOString().split('T')[0]
      batch.set(
        doc(db, 'dias_registro', `${pago.asignacion_id}_${fechaStr}`),
        {
          asignacion_id: pago.asignacion_id,
          chofer_nombre: pago.chofer_nombre,
          fecha: fechaStr,
          estado: 'adelantado',
          monto_bs: tarifa,
          pago_id: pago.id,
        },
        { merge: true }
      )
      diasCubiertos.push(fechaStr)
    }
  }

  batch.update(doc(db, 'pagos', pago.id), {
    estado: 'aprobado',
    monto: montoFinal,
    dias_cubiertos: diasCubiertos,
  })

  await batch.commit()
  mostrarNotificacion(`Pago de ${montoFinal} Bs aprobado (${diasCubiertos.length} día/s).`)
}

async function rechazarPagoManual(pagoId) {
  await updateDoc(doc(db, 'pagos', pagoId), { estado: 'rechazado' })
  mostrarNotificacion('Comprobante rechazado.')
}

async function subirQrConfig(e) {
  const file = e.target.files?.[0]
  if (!file) return
  cargandoQr.value = true
  estadoCargaQr.value = ''
  try {
    const { dataUrl } = await comprimirImagen(file, 600, 0.85)
    formConfig.value.qr_cobro_url = dataUrl
    estadoCargaQr.value = 'QR cargado ✓ Presiona Guardar cambios'
  } finally {
    cargandoQr.value = false
    e.target.value = ''
  }
}

async function guardarConfiguracion() {
  guardandoConfig.value = true
  try {
    await setDoc(doc(db, 'configuracion', 'general'), formConfig.value, { merge: true })
    mostrarModalConfig.value = false
    mostrarNotificacion('Configuración y QR guardados correctamente.')
  } finally {
    guardandoConfig.value = false
  }
}
</script>
