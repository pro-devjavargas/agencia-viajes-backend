<script setup>
	import { ref, computed, onMounted, nextTick } from 'vue'
	import { useRouter } from 'vue-router'
	import { useApi } from '../composables/useApi'
	import { useAuthStore } from '../stores/authStore'

	const router = useRouter()
	const auth = useAuthStore()
	const { get } = useApi()

	const vistasSistema = [
	  	{ name: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high' },
	  	{ name: 'registros', label: 'Usuarios Registrados', icon: 'fa-solid fa-users' },
	  	{ name: 'lideres', label: 'Líderes', icon: 'fa-solid fa-user-tie' },
	]

	const registros = ref([])
	const cargando = ref(false)
	const errorCarga = ref('')
	const filtroBusqueda = ref('')

	// Ajusta esta ruta si tienes un endpoint específico como '/api/lideres'
	const ENDPOINT_REGISTROS = '/api/registros'

	const extraerLista = (payload) => {
	  if(Array.isArray(payload)) return payload
	  if(Array.isArray(payload?.registros)) return payload.registros
	  if(Array.isArray(payload?.lideres)) return payload.lideres
	  if(Array.isArray(payload?.data)) return payload.data
	  return []
	}

	const cargarLideres = async () => {
	  	cargando.value = true
	  	errorCarga.value = ''
		
	  	try {
	  	  	const res = await get(ENDPOINT_REGISTROS)
			
	  	  	if(!res.status)
			{
	  	  	  	if(res.number_status === 401)
				{
	  	  	  	  	auth.clearAuth()
	  	  	  	  	router.push({ name: 'login' })
	  	  	  	  	return
	  	  	  	}
	  	  	  	errorCarga.value =
	  	  	  	  	res.message || 'No se pudo cargar la información de líderes.'
	  	  	  	return
	  	  	}
	  	  	registros.value = extraerLista(res.data)
	  	}
		finally
		{
	  	  	await nextTick()
	  	  	cargando.value = false
	  	}
	}

	const listaLideres = computed(() =>
	{
	  	const mapa = new Map()

	  	registros.value.forEach((reg) =>
		{
	  	  	const esOtro = reg.lider === 'Otro' && Boolean(reg.otro_lider)
	  	  	const nombre = esOtro ? reg.otro_lider.trim() : (reg.lider || reg.operadora || reg.name || 'Sin líder').trim()
			
	  	  	if(!mapa.has(nombre))
			{
	  	  	  	mapa.set(nombre, {
	  	  	  	  	nombre,
	  	  	  	  	esOtro,
	  	  	  	  	totalInvitados: 0,
	  	  	  	  	totalAsistieron: 0,
	  	  	  	})
	  	  	}
		  
	  	  	const item = mapa.get(nombre)
	  	  	item.totalInvitados += 1
	  	  	if(Boolean(reg.asistio))
			{
	  	  	  	item.totalAsistieron += 1
	  	  	}
	  })

  	const texto = filtroBusqueda.value.trim().toLowerCase()

  	return Array.from(mapa.values()).map((item) => ({
			...item,
			porcentajeAsistencia: item.totalInvitados > 0 ? Math.round((item.totalAsistieron / item.totalInvitados) * 100) : 0,
  	  	}))
  	  	.filter((item) => !texto || item.nombre.toLowerCase().includes(texto))
  	  	.sort((a, b) => b.totalInvitados - a.totalInvitados)
	})

	const totalInvitadosGlobal = computed(() =>
	  	listaLideres.value.reduce((acc, item) => acc + item.totalInvitados, 0)
	)

	const totalAsistieronGlobal = computed(() =>
	  	listaLideres.value.reduce((acc, item) => acc + item.totalAsistieron, 0)
	)

	const cerrarSesion = async () => {
	  	await auth.logout()
	  	router.push({ name: 'login' })
	}

	onMounted(async () => {
	  	await cargarLideres()
	})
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
            class="btn btn-sm btn-outline-light"
            :disabled="cargando"
            @click="cargarLideres"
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
    </nav>

    <div class="container py-4">
      <!-- CONTADORES -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Total Líderes</small>
            <h3 class="fw-bold text-navy mb-0 mt-1">{{ listaLideres.length }}</h3>
          </div>
        </div>
        <div class="col-6 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Total Invitados</small>
            <h3 class="fw-bold text-gold-dark mb-0 mt-1">{{ totalInvitadosGlobal }}</h3>
          </div>
        </div>
        <div class="col-12 col-md-4">
          <div class="card border-0 shadow-sm rounded-3 p-3">
            <small class="text-muted text-uppercase fw-semibold">Asistencias Confirmadas</small>
            <h3 class="fw-bold text-success mb-0 mt-1">{{ totalAsistieronGlobal }}</h3>
          </div>
        </div>
      </div>

      <!-- TABLA DE LÍDERES -->
      <div class="card border-0 shadow-sm rounded-4 form-card-gold">
        <div class="card-body p-4">
          <div class="row g-3 mb-4 align-items-center">
            <div class="col-md-7">
              <h4 class="fw-bold text-navy mb-0">Listado de Líderes</h4>
            </div>
            <div class="col-md-5">
              <input
                v-model="filtroBusqueda"
                type="text"
                class="form-control form-control-sm"
                placeholder="Buscar líder por nombre..."
              />
            </div>
          </div>

          <div v-if="cargando" class="text-center py-5">
            <div class="spinner-border text-gold mb-2" role="status">
              <span class="visually-hidden">Cargando líderes...</span>
            </div>
            <div class="small text-muted">Cargando listado de líderes...</div>
          </div>

          <div
            v-else-if="errorCarga"
            class="alert alert-danger d-flex justify-content-between align-items-center"
          >
            <span class="small">
              <i class="fa-solid fa-circle-exclamation me-1"></i> {{ errorCarga }}
            </span>
            <button type="button" class="btn btn-sm btn-outline-danger" @click="cargarLideres">
              Reintentar
            </button>
          </div>

          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light small text-uppercase">
                <tr>
                  <th>#</th>
                  <th>Líder</th>
                  <th class="text-center">Invitados</th>
                  <th class="text-center">Asistieron</th>
                  <th class="text-center">Efectividad</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(lider, index) in listaLideres" :key="lider.nombre">
                  <td class="text-muted small">{{ index + 1 }}</td>
                  <td class="fw-semibold text-navy">
                    {{ lider.nombre }}
                    <span v-if="lider.esOtro" class="badge bg-secondary-subtle text-dark ms-1">
                      Otro
                    </span>
                  </td>
                  <td class="text-center fw-semibold">{{ lider.totalInvitados }}</td>
                  <td class="text-center text-success fw-semibold">{{ lider.totalAsistieron }}</td>
                  <td class="text-center">
                    <span class="badge bg-navy-soft text-navy fw-semibold">
                      {{ lider.porcentajeAsistencia }}%
                    </span>
                  </td>
                </tr>

                <tr v-if="listaLideres.length === 0">
                  <td colspan="5" class="text-center text-muted py-4 small">
                    No hay líderes registrados para mostrar.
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