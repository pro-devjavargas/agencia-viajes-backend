<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '../composables/useApi'
import { useAuthStore } from '../stores/authStore'

const router = useRouter()
const auth = useAuthStore()
const { get, patch } = useApi()

const vistasSistema = [
    { name: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high' },
    { name: 'registros', label: 'Usuarios Registrados', icon: 'fa-solid fa-users' },
    { name: 'lideres', label: 'Líderes', icon: 'fa-solid fa-user-tie' },
]

const registros = ref([])
const cargando = ref(false)
const errorCarga = ref('')
const filtroBusqueda = ref('')
const filtroLider = ref('')
const actualizandoId = ref(null)

// Ajusta esta ruta a tu endpoint real en Laravel (ej. '/api/registros' o '/api/admin/registros')
const ENDPOINT_REGISTROS = '/api/registros'

const extraerListaRegistros = (payload) => {
  	if (Array.isArray(payload)) return payload
  	if (Array.isArray(payload?.registros)) return payload.registros
  	if (Array.isArray(payload?.data)) return payload.data
  	if (Array.isArray(payload?.data?.registros)) return payload.data.registros
  	return []
}

const cargarRegistros = async () => {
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
  	  	  	errorCarga.value = res.message || 'No se pudieron cargar los registros desde el servidor.'
  	  	  	return
  	  	}
	  
  	  	registros.value = extraerListaRegistros(res.data)
  	}
	finally
	{
  	  	await nextTick()
  	  	cargando.value = false
  	}
}

const nombreLider = (reg) =>
{
  	if(reg.lider === 'Otro' && reg.otro_lider)
	{
  	  	return reg.otro_lider
  	}
  	return reg.lider || reg.operadora || '—'
}

const lideresDisponibles = computed(() => {
  	const set = new Set()
  	registros.value.forEach((reg) => {
  	  	const lider = nombreLider(reg)
  	  	if (lider && lider !== '—') set.add(lider)
  	})
  	return Array.from(set).sort((a, b) => a.localeCompare(b))
})

const registrosFiltrados = computed(() =>
{
  	const texto = filtroBusqueda.value.trim().toLowerCase()

  	return registros.value.filter((reg) => {
    	const nombre = (reg.nombre || reg.name || '').toLowerCase()
    	const whatsapp = String(reg.whatsapp || reg.telefono || '').toLowerCase()
    	const lider = nombreLider(reg).toLowerCase()

    	const coincideTexto =
    	  !texto ||
    	  nombre.includes(texto) ||
    	  whatsapp.includes(texto) ||
    	  lider.includes(texto)

    	const coincideLider =
    	  !filtroLider.value || nombreLider(reg) === filtroLider.value

    	return coincideTexto && coincideLider
  	})
})

const totalAsistieron = computed(() =>
  	registros.value.filter((reg) => Boolean(reg.asistio)).length
)

const limpiarWhatsapp = (tel) => String(tel || '').replace(/\D/g, '')

const alternarAsistencia = async (reg) => {
  	const estadoAnterior = Boolean(reg.asistio)
  	const nuevoEstado = !estadoAnterior

  	actualizandoId.value = reg.id
  	reg.asistio = nuevoEstado

  	try
	{
  	  	const res = await patch(`${ENDPOINT_REGISTROS}/${reg.id}/asistencia`, {
  	  	  	asistio: nuevoEstado,
  	  	})

  	  	if(!res.status)
		{
  	  	  	if(res.number_status === 401)
			{
  	  	  	  	auth.clearAuth()
  	  	  	  	router.push({ name: 'login' })
  	  	  	  	return
  	  	  	}
  	  	  	reg.asistio = estadoAnterior
  	  	}
  	}
	finally
	{
  	  actualizandoId.value = null
  	}
}

const cerrarSesion = async () => {
  	await auth.logout()
  	router.push({ name: 'login' })
}

onMounted(() => {
  	cargarRegistros()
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
							id="dropdownRegistros"
							class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2"
							type="button"
							data-bs-toggle="dropdown"
							aria-expanded="false"
						>
						<i class="fa-solid fa-users"></i>
						<span>Usuarios Registrados</span>
						</button>
					
						<ul class="dropdown-menu shadow border-0 rounded-3 mt-2" aria-labelledby="dropdownRegistros" style="min-width: 230px; max-height: 70vh; overflow-y: auto;">
							<li>
								<h6 class="dropdown-header text-uppercase small fw-bold text-muted">
									Navegación
								</h6>
							</li>
							<li v-for="vista in vistasSistema" :key="vista.name">
								<router-link :to="{ name: vista.name }" class="dropdown-item d-flex align-items-center gap-2 py-2 small fw-medium" active-class="active bg-navy text-gold fw-semibold">
									<i :class="vista.icon" style="width: 18px;"></i>
									<span>{{ vista.label }}</span>
								</router-link>
							</li>
						</ul>
					</div>
				</div>
			
				<div class="d-flex gap-2">
					<button type="button" class="btn btn-sm btn-outline-light" :disabled="cargando" @click="cargarRegistros">
						<i class="fa-solid fa-rotate-right me-1" :class="{ 'fa-spin': cargando }"></i>
						Actualizar
					</button>
					<button type="button" class="btn btn-sm btn-gold fw-semibold" @click="cerrarSesion">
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
  	  	  	  	  	  	<small class="text-muted text-uppercase fw-semibold">Total Registrados</small>
  	  	  	  	  	  	<h3 class="fw-bold text-navy mb-0 mt-1">{{ registros.length }}</h3>
  	  	  	  	  	</div>
  	  	  	  	</div>
  	  	  	  	<div class="col-6 col-md-4">
  	  	  	  	  	<div class="card border-0 shadow-sm rounded-3 p-3">
  	  	  	  	  	  	<small class="text-muted text-uppercase fw-semibold">Asistieron</small>
  	  	  	  	  	  	<h3 class="fw-bold text-success mb-0 mt-1">{{ totalAsistieron }}</h3>
  	  	  	  	  	</div>
  	  	  	  	</div>
  	  	  	  	<div class="col-12 col-md-4">
  	  	  	  	  	<div class="card border-0 shadow-sm rounded-3 p-3">
  	  	  	  	  	  	<small class="text-muted text-uppercase fw-semibold">Mostrando</small>
  	  	  	  	  	  	<h3 class="fw-bold text-gold-dark mb-0 mt-1">{{ registrosFiltrados.length }}</h3>
  	  	  	  	  	</div>
  	  	  	  	</div>
  	  	  	</div>
		
  	  	  	<!-- TARJETA PRINCIPAL -->
  	  	  	<div class="card border-0 shadow-sm rounded-4 form-card-gold">
  	  	  	  	<div class="card-body p-4">
					<div class="row g-3 mb-4 align-items-center">
						<div class="col-md-5">
							<h4 class="fw-bold text-navy mb-0">Usuarios Registrados</h4>
						</div>
						<div class="col-md-4">
							<input v-model="filtroBusqueda" type="text" class="form-control form-control-sm" placeholder="Buscar por nombre, WhatsApp o líder..."/>
						</div>
						<div class="col-md-3">
							<select v-model="filtroLider" class="form-select form-select-sm">
								<option value="">Todos los líderes</option>
								<option v-for="lider in lideresDisponibles" :key="lider" :value="lider">
									{{ lider }}
								</option>
							</select>
						</div>
					</div>
				
					<!-- LOADER -->
					<div v-if="cargando" class="text-center py-5">
						<div class="spinner-border text-gold mb-2" role="status">
							<span class="visually-hidden">Cargando registros...</span>
						</div>
						<div class="small text-muted">Cargando usuarios registrados...</div>
					</div>
				
					<!-- ERROR -->
					<div v-else-if="errorCarga" class="alert alert-danger d-flex justify-content-between align-items-center">
						<span class="small">
							<i class="fa-solid fa-circle-exclamation me-1"></i> {{ errorCarga }}
						</span>
						<button type="button" class="btn btn-sm btn-outline-danger" @click="cargarRegistros"> Reintentar </button>
					</div>
				
					<!-- TABLA DE REGISTROS -->
					<div v-else class="table-responsive">
						<table class="table table-hover align-middle mb-0">
							<thead class="table-light small text-uppercase">
								<tr>
									<th>#</th>
									<th>Nombre</th>
									<th>WhatsApp</th>
									<th>Invitado por</th>
									<th>Intereses</th>
									<th class="text-center">Asistencia</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(reg, index) in registrosFiltrados" :key="reg.id ?? index">
									<td class="text-muted small">{{ index + 1 }}</td>
									<td>
										<div class="fw-semibold text-navy">{{ reg.nombre || reg.name }}</div>
										<small v-if="reg.created_at || reg.creado_en" class="text-muted">
											{{ reg.created_at || reg.creado_en }}
										</small>
									</td>
									<td>
										<a
											v-if="reg.whatsapp || reg.telefono"
											:href="`https://wa.me/${limpiarWhatsapp(reg.whatsapp || reg.telefono)}`"
											target="_blank"
											rel="noopener"
											class="text-decoration-none small fw-medium"
										>
											<i class="fa-brands fa-whatsapp text-success me-1"></i>
											{{ reg.whatsapp || reg.telefono }}
										</a>
										<span v-else class="text-muted small">—</span>
									</td>
									<td class="small">
										<span>{{ nombreLider(reg) }}</span>
										<span
											v-if="reg.lider === 'Otro' && reg.otro_lider"
											class="badge bg-secondary-subtle text-dark ms-1"
										>
											Otro
										</span>
									</td>
									<td>
										<div
											v-if="Array.isArray(reg.intereses || reg.preferencias) && (reg.intereses || reg.preferencias).length"
											class="d-flex flex-wrap gap-1"
										>
											<span
											v-for="(item, idx) in (reg.intereses || reg.preferencias)"
											:key="idx"
											class="badge bg-navy-soft text-navy fw-normal text-wrap text-start"
											>
											{{ typeof item === 'object' ? (item.name || item.nombre) : item }}
											</span>
										</div>
										<span v-else class="text-muted small">—</span>
									</td>
									<td class="text-center">
										<button
											type="button"
											class="btn btn-sm fw-semibold"
											:class="reg.asistio ? 'btn-success' : 'btn-outline-secondary'"
											:disabled="actualizandoId === reg.id"
											@click="alternarAsistencia(reg)"
										>
											<i
											class="fa-solid me-1"
											:class="reg.asistio ? 'fa-check' : 'fa-user-clock'"
											></i>
											{{ reg.asistio ? 'Asistió' : 'Pendiente' }}
										</button>
									</td>
								</tr>

								<tr v-if="registrosFiltrados.length === 0">
									<td colspan="6" class="text-center text-muted py-4 small">
										No se encontraron registros con los filtros actuales.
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