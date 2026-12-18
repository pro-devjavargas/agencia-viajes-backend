<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useNotify } from '../composables/useNotify'

const router = useRouter()
const auth = useAuthStore()
const notify = useNotify()

const vistasSistema = [
  { name: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high' },
  { name: 'registros', label: 'Usuarios Registrados', icon: 'fa-solid fa-users' },
  { name: 'lideres', label: 'Líderes', icon: 'fa-solid fa-user-tie' },
]

// 5 registros estáticos iniciales para visualizar el CRUD y la paginación
const lideres = ref([
  {
    id: 1,
    nombre: 'Ederlith Pacheco',
    whatsapp: '0414-1195839',
    codigo: 'LDR-001',
    activo: true,
    invitados_count: 14,
    created_at: '2026-11-15',
  },
  {
    id: 2,
    nombre: 'Jelisbeth Cordero',
    whatsapp: '0412-7351980',
    codigo: 'LDR-002',
    activo: true,
    invitados_count: 11,
    created_at: '2026-11-18',
  },
  {
    id: 3,
    nombre: 'Edriana Vega',
    whatsapp: '0416-7071630',
    codigo: 'LDR-003',
    activo: true,
    invitados_count: 9,
    created_at: '2026-11-22',
  },
  {
    id: 4,
    nombre: 'Bryan Ramos',
    whatsapp: '0416-6140907',
    codigo: 'LDR-004',
    activo: true,
    invitados_count: 7,
    created_at: '2026-11-28',
  },
  {
    id: 5,
    nombre: 'Mariana Mendoza',
    whatsapp: '0424-2799578',
    codigo: 'LDR-005',
    activo: false,
    invitados_count: 3,
    created_at: '2026-12-01',
  },
])

// Filtros y paginación
const filtroBusqueda = ref('')
const filtroEstado = ref('')
const paginaActual = ref(1)
const porPagina = ref(3) // 3 por página para visualizar el paginador con los 5 registros estáticos

// Estado del modal Crear / Editar
const mostrarModalForm = ref(false)
const modoEdicion = ref(false)
const guardando = ref(false)
const errorForm = ref('')
const formLider = ref({
  id: null,
  nombre: '',
  whatsapp: '',
  codigo: '',
  activo: true,
})

// Estado del modal Eliminar
const liderEliminar = ref(null)
const eliminando = ref(false)

const lideresFiltrados = computed(() => {
  const texto = filtroBusqueda.value.trim().toLowerCase()

  return lideres.value.filter((item) => {
    const coincideTexto =
      !texto ||
      item.nombre.toLowerCase().includes(texto) ||
      String(item.whatsapp || '').toLowerCase().includes(texto) ||
      String(item.codigo || '').toLowerCase().includes(texto)

    const coincideEstado =
      filtroEstado.value === '' ||
      (filtroEstado.value === 'activo' && item.activo) ||
      (filtroEstado.value === 'inactivo' && !item.activo)

    return coincideTexto && coincideEstado
  })
})

const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(lideresFiltrados.value.length / porPagina.value))
)

const lideresPaginados = computed(() => {
  const inicio = (paginaActual.value - 1) * porPagina.value
  return lideresFiltrados.value.slice(inicio, inicio + porPagina.value)
})

const rangoMostrado = computed(() => {
  if (lideresFiltrados.value.length === 0) return '0 de 0'
  const inicio = (paginaActual.value - 1) * porPagina.value + 1
  const fin = Math.min(inicio + porPagina.value - 1, lideresFiltrados.value.length)
  return `${inicio}–${fin} de ${lideresFiltrados.value.length}`
})

watch([filtroBusqueda, filtroEstado, porPagina], () => {
  paginaActual.value = 1
})

watch(totalPaginas, (nuevoTotal) => {
  if (paginaActual.value > nuevoTotal) {
    paginaActual.value = nuevoTotal
  }
})

const totalActivos = computed(() =>
  lideres.value.filter((item) => item.activo).length
)

const totalInactivos = computed(() =>
  lideres.value.filter((item) => !item.activo).length
)

const limpiarWhatsapp = (tel) => String(tel || '').replace(/\D/g, '')

const abrirModalCrear = () => {
  modoEdicion.value = false
  errorForm.value = ''
  const siguienteNum = String(lideres.value.length + 1).padStart(3, '0')
  formLider.value = {
    id: null,
    nombre: '',
    whatsapp: '',
    codigo: `LDR-${siguienteNum}`,
    activo: true,
  }
  mostrarModalForm.value = true
}

const abrirModalEditar = (item) => {
  modoEdicion.value = true
  errorForm.value = ''
  formLider.value = {
    id: item.id,
    nombre: item.nombre,
    whatsapp: item.whatsapp || '',
    codigo: item.codigo || '',
    activo: Boolean(item.activo),
  }
  mostrarModalForm.value = true
}

const cerrarModalForm = () => {
  if (guardando.value) return
  mostrarModalForm.value = false
  errorForm.value = ''
}

const guardarLider = async () => {
  errorForm.value = ''
  const nombreLimpio = formLider.value.nombre.trim()

  if (!nombreLimpio) {
    errorForm.value = 'El nombre del líder es obligatorio.'
    return
  }

  guardando.value = true
  try {
    // Simulación breve para visualizar el estado de carga antes de conectar tu API
    await new Promise((resolve) => setTimeout(resolve, 350))

    if (modoEdicion.value) {
      const idx = lideres.value.findIndex((l) => l.id === formLider.value.id)
      if (idx !== -1) {
        lideres.value[idx] = {
          ...lideres.value[idx],
          nombre: nombreLimpio,
          whatsapp: formLider.value.whatsapp.trim(),
          codigo: formLider.value.codigo.trim(),
          activo: Boolean(formLider.value.activo),
        }
      }
      notify.success(`Líder "${nombreLimpio}" actualizado correctamente.`)
    } else {
      const nuevoId =
        lideres.value.length > 0
          ? Math.max(...lideres.value.map((l) => l.id)) + 1
          : 1

      lideres.value.unshift({
        id: nuevoId,
        nombre: nombreLimpio,
        whatsapp: formLider.value.whatsapp.trim(),
        codigo: formLider.value.codigo.trim() || `LDR-${String(nuevoId).padStart(3, '0')}`,
        activo: Boolean(formLider.value.activo),
        invitados_count: 0,
        created_at: new Date().toISOString().slice(0, 10),
      })
      paginaActual.value = 1
      notify.success(`Líder "${nombreLimpio}" creado correctamente.`)
    }

    mostrarModalForm.value = false
  } finally {
    guardando.value = false
  }
}

const alternarEstado = (item) => {
  item.activo = !item.activo
  if (item.activo) {
    notify.success(`${item.nombre} marcado como Activo.`)
  } else {
    notify.info(`${item.nombre} marcado como Inactivo.`)
  }
}

const solicitarEliminar = (item) => {
  liderEliminar.value = item
}

const cerrarModalEliminar = () => {
  if (eliminando.value) return
  liderEliminar.value = null
}

const confirmarEliminar = async () => {
  if (!liderEliminar.value) return
  const nombre = liderEliminar.value.nombre
  const id = liderEliminar.value.id

  eliminando.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 300))
    lideres.value = lideres.value.filter((l) => l.id !== id)
    liderEliminar.value = null
    notify.success(`Líder "${nombre}" eliminado.`)
  } finally {
    eliminando.value = false
  }
}

const cerrarSesion = async () => {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-vh-100 bg-light">
    <!-- BARRA SUPERIOR CON MENÚ DESPLEGABLE -->
    <nav class="navbar navbar-dark bg-navy py-3 border-bottom border-light border-opacity-10">
      <div class="container">
        <div class="d-flex flex-wrap align-items-center gap-3">
          <router-link
            :to="{ name: 'dashboard' }"
            class="navbar-brand d-flex align-items-center gap-2 fw-bold mb-0 me-0"
          >
            <i class="fa-solid fa-anchor text-gold fs-4"></i>
            <span>
              PANEL ADMIN
              <small class="text-gold fw-normal d-none d-sm-inline">
                | {{ auth.user?.name || 'Administrador' }}
              </small>
            </span>
          </router-link>

          <!-- MENÚ DESPLEGABLE DE VISTAS -->
          <div class="dropdown">
            <button
              id="dropdownLideres"
              class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <i class="fa-solid fa-user-tie"></i>
              <span>Líderes</span>
            </button>

            <ul
              class="dropdown-menu shadow border-0 rounded-3 mt-2"
              aria-labelledby="dropdownLideres"
              style="min-width: 230px; max-height: 70vh; overflow-y: auto;"
            >
              <li>
                <h6 class="dropdown-header text-uppercase small fw-bold text-muted">
                  Navegación
                </h6>
              </li>
              <li v-for="vista in vistasSistema" :key="vista.name">
                <router-link
                  :to="{ name: vista.name }"
                  class="dropdown-item d-flex align-items-center gap-2 py-2 small fw-medium"
                  active-class="active bg-navy text-gold fw-semibold"
                >
                  <i :class="vista.icon" style="width: 18px;"></i>
                  <span>{{ vista.label }}</span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>

        <div class="d-flex gap-2">
          <button
            type="button"
            class="btn btn-sm btn-gold fw-semibold"
            @click="cerrarSesion"
          >
            <i class="fa-solid fa-right-from-bracket me-1"></i> Salir
          </button>
        </div>
      </div>
    </nav>

    <div class="container py-4">
      <!-- CONTADORES RÁPIDOS -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Total Líderes</small>
            <h3 class="fw-bold text-navy mb-0 mt-1">{{ lideres.length }}</h3>
          </div>
        </div>
        <div class="col-6 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Activos</small>
            <h3 class="fw-bold text-success mb-0 mt-1">{{ totalActivos }}</h3>
          </div>
        </div>
        <div class="col-12 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Inactivos</small>
            <h3 class="fw-bold text-secondary mb-0 mt-1">{{ totalInactivos }}</h3>
          </div>
        </div>
      </div>

      <!-- TARJETA PRINCIPAL CRUD -->
      <div class="card border-0 shadow-sm rounded-4 form-card-gold">
        <div class="card-body p-4">
          <!-- CABECERA Y FILTROS -->
          <div class="row g-3 mb-4 align-items-center">
            <div class="col-md-4 d-flex align-items-center justify-content-between justify-content-md-start gap-3">
              <h4 class="fw-bold text-navy mb-0">Gestión de Líderes</h4>
            </div>

            <div class="col-md-4">
              <input
                v-model="filtroBusqueda"
                type="text"
                class="form-control form-control-sm"
                placeholder="Buscar por nombre, código o WhatsApp..."
              />
            </div>

            <div class="col-6 col-md-2">
              <select v-model="filtroEstado" class="form-select form-select-sm">
                <option value="">Todos</option>
                <option value="activo">Activos</option>
                <option value="inactivo">Inactivos</option>
              </select>
            </div>

            <div class="col-6 col-md-2 text-end">
              <button
                type="button"
                class="btn btn-sm btn-gold fw-semibold w-100"
                @click="abrirModalCrear"
              >
                <i class="fa-solid fa-plus me-1"></i> Nuevo Líder
              </button>
            </div>
          </div>

          <!-- TABLA -->
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light small text-uppercase">
                <tr>
                  <th>#</th>
                  <th>Código</th>
                  <th>Nombre del Líder</th>
                  <th>WhatsApp</th>
                  <th class="text-center">Invitados</th>
                  <th class="text-center">Estado</th>
                  <th class="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in lideresPaginados" :key="item.id">
                  <td class="text-muted small">
                    {{ (paginaActual - 1) * porPagina + index + 1 }}
                  </td>
                  <td>
                    <span class="badge bg-navy-soft text-navy fw-semibold">
                      {{ item.codigo || '—' }}
                    </span>
                  </td>
                  <td>
                    <div class="fw-semibold text-navy">{{ item.nombre }}</div>
                    <small v-if="item.created_at" class="text-muted">
                      Registrado: {{ item.created_at }}
                    </small>
                  </td>
                  <td>
                    <a
                      v-if="item.whatsapp"
                      :href="`https://wa.me/${limpiarWhatsapp(item.whatsapp)}`"
                      target="_blank"
                      rel="noopener"
                      class="text-decoration-none small fw-medium"
                    >
                      <i class="fa-brands fa-whatsapp text-success me-1"></i>
                      {{ item.whatsapp }}
                    </a>
                    <span v-else class="text-muted small">—</span>
                  </td>
                  <td class="text-center fw-semibold text-navy">
                    {{ item.invitados_count ?? 0 }}
                  </td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn btn-sm fw-semibold"
                      :class="item.activo ? 'btn-success' : 'btn-outline-secondary'"
                      title="Clic para cambiar estado"
                      @click="alternarEstado(item)"
                    >
                      <i
                        class="fa-solid me-1"
                        :class="item.activo ? 'fa-circle-check' : 'fa-circle-pause'"
                      ></i>
                      {{ item.activo ? 'Activo' : 'Inactivo' }}
                    </button>
                  </td>
                  <td class="text-end">
                    <div class="btn-group btn-group-sm" role="group">
                      <button
                        type="button"
                        class="btn btn-outline-primary"
                        title="Editar líder"
                        @click="abrirModalEditar(item)"
                      >
                        <i class="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        type="button"
                        class="btn btn-outline-danger"
                        title="Eliminar líder"
                        @click="solicitarEliminar(item)"
                      >
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </td>
                </tr>

                <tr v-if="lideresPaginados.length === 0">
                  <td colspan="7" class="text-center text-muted py-4 small">
                    No se encontraron líderes con los filtros actuales.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- PIE DE PAGINACIÓN -->
          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 mt-4 pt-3 border-top">
            <div class="d-flex align-items-center gap-2 small text-muted">
              <span>Mostrando <strong>{{ rangoMostrado }}</strong></span>
              <span>|</span>
              <label for="selectPorPagina" class="mb-0">Filas:</label>
              <select
                id="selectPorPagina"
                v-model.number="porPagina"
                class="form-select form-select-sm w-auto"
              >
                <option :value="3">3</option>
                <option :value="5">5</option>
                <option :value="10">10</option>
                <option :value="20">20</option>
              </select>
            </div>

            <nav aria-label="Paginación de líderes">
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" :class="{ disabled: paginaActual === 1 }">
                  <button
                    type="button"
                    class="page-link"
                    :disabled="paginaActual === 1"
                    @click="paginaActual--"
                  >
                    <i class="fa-solid fa-chevron-left"></i>
                  </button>
                </li>

                <li
                  v-for="pagina in totalPaginas"
                  :key="pagina"
                  class="page-item"
                  :class="{ active: paginaActual === pagina }"
                >
                  <button
                    type="button"
                    class="page-link"
                    @click="paginaActual = pagina"
                  >
                    {{ pagina }}
                  </button>
                </li>

                <li class="page-item" :class="{ disabled: paginaActual === totalPaginas }">
                  <button
                    type="button"
                    class="page-link"
                    :disabled="paginaActual === totalPaginas"
                    @click="paginaActual++"
                  >
                    <i class="fa-solid fa-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL CREAR / EDITAR LÍDER -->
    <div
      v-if="mostrarModalForm"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      style="background-color: rgba(10, 25, 47, 0.65);"
      @click.self="cerrarModalForm"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div class="modal-header bg-navy text-white border-0 py-3">
            <h5 class="modal-title fw-bold d-flex align-items-center gap-2 fs-6">
              <i
                class="fa-solid text-gold"
                :class="modoEdicion ? 'fa-pen-to-square' : 'fa-user-plus'"
              ></i>
              <span>{{ modoEdicion ? 'Editar Líder' : 'Nuevo Líder' }}</span>
            </h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              aria-label="Cerrar"
              :disabled="guardando"
              @click="cerrarModalForm"
            ></button>
          </div>

          <form @submit.prevent="guardarLider">
            <div class="modal-body p-4">
              <div v-if="errorForm" class="alert alert-danger py-2 px-3 small">
                <i class="fa-solid fa-circle-exclamation me-1"></i> {{ errorForm }}
              </div>

              <div class="mb-3">
                <label for="lider_nombre" class="form-label fw-semibold small">
                  Nombre Completo <span class="text-danger">*</span>
                </label>
                <input
                  id="lider_nombre"
                  v-model="formLider.nombre"
                  type="text"
                  class="form-control"
                  placeholder="Ej. Ederlith Pacheco"
                  required
                />
              </div>

              <div class="row g-3 mb-3">
                <div class="col-sm-6">
                  <label for="lider_whatsapp" class="form-label fw-semibold small">
                    WhatsApp
                  </label>
                  <input
                    id="lider_whatsapp"
                    v-model="formLider.whatsapp"
                    type="text"
                    class="form-control"
                    placeholder="Ej. 0414-1234567"
                  />
                </div>
                <div class="col-sm-6">
                  <label for="lider_codigo" class="form-label fw-semibold small">
                    Código / Alias
                  </label>
                  <input
                    id="lider_codigo"
                    v-model="formLider.codigo"
                    type="text"
                    class="form-control"
                    placeholder="Ej. LDR-006"
                  />
                </div>
              </div>

              <div class="form-check form-switch">
                <input
                  id="lider_activo"
                  v-model="formLider.activo"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                />
                <label class="form-check-label small fw-semibold" for="lider_activo">
                  {{ formLider.activo ? 'Líder activo (visible en la landing)' : 'Líder inactivo' }}
                </label>
              </div>
            </div>

            <div class="modal-footer border-0 bg-light px-4 py-3">
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary fw-semibold"
                :disabled="guardando"
                @click="cerrarModalForm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="btn btn-sm btn-gold fw-semibold"
                :disabled="guardando"
              >
                <span v-if="guardando">
                  <span class="spinner-border spinner-border-sm me-1"></span>
                  Guardando...
                </span>
                <span v-else>
                  <i class="fa-solid fa-floppy-disk me-1"></i>
                  {{ modoEdicion ? 'Actualizar' : 'Guardar Líder' }}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- MODAL CONFIRMAR ELIMINACIÓN -->
    <div
      v-if="liderEliminar"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      style="background-color: rgba(10, 25, 47, 0.65);"
      @click.self="cerrarModalEliminar"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          <div class="modal-header bg-navy text-white border-0 py-3">
            <h5 class="modal-title fw-bold d-flex align-items-center gap-2 fs-6">
              <i class="fa-solid fa-triangle-exclamation text-gold"></i>
              <span>Eliminar Líder</span>
            </h5>
            <button
              type="button"
              class="btn-close btn-close-white"
              aria-label="Cerrar"
              :disabled="eliminando"
              @click="cerrarModalEliminar"
            ></button>
          </div>

          <div class="modal-body p-4">
            <p class="small text-muted mb-3">
              ¿Estás seguro de que deseas eliminar este líder? Esta acción no se puede deshacer.
            </p>
            <div class="bg-light rounded-3 p-3 border">
              <div class="fw-bold text-navy">{{ liderEliminar.nombre }}</div>
              <div class="small text-muted">
                Código: {{ liderEliminar.codigo || '—' }} · Invitados: {{ liderEliminar.invitados_count ?? 0 }}
              </div>
            </div>
          </div>

          <div class="modal-footer border-0 bg-light px-4 py-3">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary fw-semibold"
              :disabled="eliminando"
              @click="cerrarModalEliminar"
            >
              Cancelar
            </button>
            <button
              type="button"
              class="btn btn-sm btn-danger fw-semibold"
              :disabled="eliminando"
              @click="confirmarEliminar"
            >
              <span v-if="eliminando">
                <span class="spinner-border spinner-border-sm me-1"></span>
                Eliminando...
              </span>
              <span v-else>
                <i class="fa-solid fa-trash-can me-1"></i> Sí, eliminar
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>