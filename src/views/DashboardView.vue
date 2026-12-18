<script setup>
	const ENDPOINT_REGISTROS = import.meta.env.VITE_ENDPOINT_VISITANTES
	import NavBarComponent from '../components/NavBar/NavBarComponent.vue'
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '../composables/useApi'
import { useAuthStore } from '../stores/authStore'

const router = useRouter()
const auth = useAuthStore()
const { get } = useApi()

// const vistasSistema = [
//   { name: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high' },
//   { name: 'registros', label: 'Usuarios Registrados', icon: 'fa-solid fa-users' },
//   { name: 'lideres', label: 'Líderes', icon: 'fa-solid fa-user-tie' },
// ]

const registros = ref([])
const cargando = ref(false)
// const ENDPOINT_REGISTROS = '/api/registros'

const extraerListaRegistros = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.registros)) return payload.registros
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.registros)) return payload.data.registros
  return []
}

const cargarResumen = async () => {
  cargando.value = true
  try {
    const res = await get(ENDPOINT_REGISTROS)
    if (!res.status && res.number_status === 401) {
      auth.clearAuth()
      router.push({ name: 'login' })
      return
    }
    if (res.status) {
      registros.value = extraerListaRegistros(res.data)
    }
  } finally {
    await nextTick()
    cargando.value = false
  }
}

const totalAsistieron = computed(() =>
  registros.value.filter((reg) => Boolean(reg.asistio)).length
)

const totalPendientes = computed(() =>
  registros.value.filter((reg) => !reg.asistio).length
)

const totalLideresUnicos = computed(() => {
  const set = new Set()
  registros.value.forEach((reg) => {
    const lider =
      reg.lider === 'Otro' && reg.otro_lider
        ? reg.otro_lider
        : reg.lider || reg.operadora
    if (lider) set.add(lider)
  })
  return set.size
})

const ultimosRegistros = computed(() => registros.value.slice(0, 5))

const cerrarSesion = async () => {
  await auth.logout()
  router.push({ name: 'login' })
}

onMounted(() => {
  cargarResumen()
})
</script>

<template>
  <div class="min-vh-100 bg-light">

	<NavBarComponent
		:auth="auth"
		@onRefresh="cargarResumen"
	/>
    <!-- BARRA SUPERIOR CON MENÚ DESPLEGABLE -->
    <!-- <nav class="navbar navbar-dark bg-navy py-3 border-bottom border-light border-opacity-10">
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

          <div class="dropdown">
            <button
              id="dropdownDashboard"
              class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <i class="fa-solid fa-gauge-high"></i>
              <span>Dashboard</span>
            </button>

            <ul
              class="dropdown-menu shadow border-0 rounded-3 mt-2"
              aria-labelledby="dropdownDashboard"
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
            class="btn btn-sm btn-outline-light"
            :disabled="cargando"
            @click="cargarResumen"
          >
            <i class="fa-solid fa-rotate-right me-1" :class="{ 'fa-spin': cargando }"></i>
            Actualizar
          </button>
          <button
            type="button"
            class="btn btn-sm btn-gold fw-semibold"
            @click="cerrarSesion"
          >
            <i class="fa-solid fa-right-from-bracket me-1"></i> Salir
          </button>
        </div>
      </div>
    </nav> -->

    <div class="container py-4">
      <!-- BIENVENIDA -->
      <div class="card border-0 shadow-sm rounded-4 form-card-gold mb-4">
        <div class="card-body p-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <span class="badge bg-navy-soft text-navy mb-2 px-3 py-1 rounded-pill fw-semibold">
              VISTA GENERAL
            </span>
            <h3 class="fw-bold text-navy mb-1">
              Bienvenido, {{ auth.user?.name || 'Administrador' }}
            </h3>
            <p class="text-muted small mb-0">
              Resumen general de registros de la landing page y actividad de líderes.
            </p>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <router-link :to="{ name: 'usuarios' }" class="btn btn-sm btn-navy text-white fw-semibold">
              <i class="fa-solid fa-users me-1 text-gold"></i> Ver Usuarios
            </router-link>
            <router-link :to="{ name: 'lideres' }" class="btn btn-sm btn-outline-secondary fw-semibold">
              <i class="fa-solid fa-user-tie me-1"></i> Ver Líderes
            </router-link>
          </div>
        </div>
      </div>

      <!-- TARJETAS DE MÉTRICAS -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3">
          <div class="card border-0 shadow-sm rounded-3 p-3 h-100">
            <small class="text-muted text-uppercase fw-semibold">Total Registrados</small>
            <h2 class="fw-bold text-navy mb-0 mt-1">{{ registros.length }}</h2>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="card border-0 shadow-sm rounded-3 p-3 h-100">
            <small class="text-muted text-uppercase fw-semibold">Asistieron</small>
            <h2 class="fw-bold text-success mb-0 mt-1">{{ totalAsistieron }}</h2>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="card border-0 shadow-sm rounded-3 p-3 h-100">
            <small class="text-muted text-uppercase fw-semibold">Pendientes</small>
            <h2 class="fw-bold text-warning mb-0 mt-1">{{ totalPendientes }}</h2>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="card border-0 shadow-sm rounded-3 p-3 h-100">
            <small class="text-muted text-uppercase fw-semibold">Líderes Activos</small>
            <h2 class="fw-bold text-gold-dark mb-0 mt-1">{{ totalLideresUnicos }}</h2>
          </div>
        </div>
      </div>

      <!-- ÚLTIMOS REGISTROS RECIBIDOS -->
      <div class="card border-0 shadow-sm rounded-4">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="fw-bold text-navy mb-0">Últimos Usuarios Registrados</h5>
            <router-link :to="{ name: 'usuarios' }" class="small fw-semibold text-decoration-none">
              Ver todos <i class="fa-solid fa-arrow-right ms-1"></i>
            </router-link>
          </div>

          <div v-if="cargando" class="text-center py-4">
            <div class="spinner-border spinner-border-sm text-gold me-2"></div>
            <span class="small text-muted">Cargando actividad reciente...</span>
          </div>

          <div v-else-if="ultimosRegistros.length === 0" class="text-muted small py-3">
            Aún no hay registros disponibles para mostrar en el resumen.
          </div>

          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light small text-uppercase">
                <tr>
                  <th>Nombre</th>
                  <th>WhatsApp</th>
                  <th>Líder</th>
                  <th class="text-center">Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(reg, idx) in ultimosRegistros" :key="reg.id ?? idx">
                  <td class="fw-semibold text-navy">{{ reg.nombre || reg.name }}</td>
                  <td class="small text-muted">{{ reg.whatsapp || reg.telefono || '—' }}</td>
                  <td class="small">
                    {{ reg.lider === 'Otro' && reg.otro_lider ? reg.otro_lider : (reg.lider || '—') }}
                  </td>
                  <td class="text-center">
                    <span
                      class="badge rounded-pill"
                      :class="reg.asistio ? 'bg-success' : 'bg-secondary'"
                    >
                      {{ reg.asistio ? 'Asistió' : 'Pendiente' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>