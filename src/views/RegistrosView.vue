<script setup>
	const ENDPOINT_VISITANTES = import.meta.env.VITE_ENDPOINT_VISITANTES
	import { ref, computed, onMounted, nextTick, onUnmounted, onBeforeUnmount } from 'vue'
	import { useRouter } from 'vue-router'
	import { useApi } from '../composables/useApi'
	import { useAuthStore } from '../stores/authStore'
	import { ErrorResponse } from '../utils/helpers'
	import { getStoredToken } from '../composables/useApi'
	import { createEchoClient } from '../services/echo'
	import { useNotify } from '../composables/useNotify'

	const registrosRecientesIds = ref(new Set())
	const timersResaltado = new Map()
	const notify = useNotify()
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

	const esRegistroReciente = (item) =>
	{
		const key = item?.id
	  	return key !== undefined && key !== null && registrosRecientesIds.value.has(key)
	}
	
	const marcarRegistroReciente = (item) =>
	{
  		const key = item?.id
  		if(key === undefined || key === null)
			return

  		if(timersResaltado.has(key))
  		  	clearTimeout(timersResaltado.get(key))

  		const nextSet = new Set(registrosRecientesIds.value)
  		nextSet.add(key)
  		registrosRecientesIds.value = nextSet

  		const timer = setTimeout(() => {
  		  	const updatedSet = new Set(registrosRecientesIds.value)
  		  	updatedSet.delete(key)
  		  	registrosRecientesIds.value = updatedSet
  		  	timersResaltado.delete(key)
  		}, 10000)
  		timersResaltado.set(key, timer)
	}

	const extraerListaVisitantes = (payload) =>
	{
	  	if(Array.isArray(payload))
			return payload
	  	if(Array.isArray(payload?.visitantes))
			return payload.visitantes
	  	if(Array.isArray(payload?.data))
			return payload.data
	  	if(Array.isArray(payload?.data?.visitantes))
			return payload.data.visitantes
	  	return []
	}

	const getStartDOM = async () =>
	{
	  	cargando.value = true
	  	errorCarga.value = ''

	  	try
		{
	  	  	const response = await get(ENDPOINT_VISITANTES)		
			if(response.status)
			{
	  	  		registros.value = extraerListaVisitantes(response.data)
			}
			else
			{
	  			errorCarga.value = response.message || 'No se pudieron cargar los registros desde el servidor.'
				ErrorResponse(response)
			}
	  	}
		finally
		{
	  	  	await nextTick()
	  	  	cargando.value = false
	  	}
	}

	const nombreLider = (item) =>
	{
	  	if(item.agent.toLowerCase() === 'otro' && item.agent_name)
		{
	  	  	return item.agent_name
	  	}
	  	return item.agent || '—'
	}

	const lideresDisponibles = computed(() =>
	{
	  	const set = new Set()
	  	registros.value.forEach((item) =>
		{
	  	  	const lider = nombreLider(item)
	  	  	if(lider && lider !== '—')
				set.add(lider)
	  	})
	  	return Array.from(set).sort((a, b) => a.localeCompare(b))
	})

	const registrosFiltrados = computed(() =>
	{
	  	const texto = filtroBusqueda.value.trim().toLowerCase()

	  	return registros.value.filter((item) =>
		{
	    	const nombre = item.name.toLowerCase()
	    	const whatsapp = String(item.phone_number).toLowerCase()
	    	const lider = nombreLider(item).toLowerCase()

	    	const coincideTexto = !texto || nombre.includes(texto) || whatsapp.includes(texto) || lider.includes(texto)
	    	const coincideLider = !filtroLider.value || nombreLider(item) === filtroLider.value
	    	return coincideTexto && coincideLider
	  	})
	})

	const totalAsistieron = computed(() => registros.value.filter((item) => Boolean(item.assist_confirmation)).length)
	const limpiarWhatsapp = (tel) => String(tel || '').replace(/\D/g, '')

	const alternarAsistencia = async (item) =>
	{
	  	const estadoAnterior = Boolean(item.assist_confirmation)
	  	const nuevoEstado = !estadoAnterior

	  	actualizandoId.value = item.id
	  	item.assist_confirmation = nuevoEstado

	  	try
		{
	  	  	const res = await patch(`${ENDPOINT_VISITANTES}/${item.id}/asistencia`, {
	  	  	  	assist_confirmation: nuevoEstado,
	  	  	})

	  	  	if(!res.status)
			{
	  	  	  	if(res.number_status === 401)
				{
	  	  	  	  	auth.clearAuth()
	  	  	  	  	router.push({ name: 'login' })
	  	  	  	  	return
	  	  	  	}
	  	  	  	item.assist_confirmation = estadoAnterior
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

	/**MODAL DE CONFIRMACION */
	const registroConfirmar = ref(null)
	const errorAsistencia = ref('')

	const solicitarConfirmacionAsistencia = (reg) =>
	{
	  	errorAsistencia.value = ''
	  	registroConfirmar.value = reg
	}

	const cerrarModalAsistencia = () =>
	{
	  	if(actualizandoId.value)
			return

	  	registroConfirmar.value = null
	  	errorAsistencia.value = ''
	}

	const confirmarCambioAsistencia = async () =>
	{
	  	const reg = registroConfirmar.value
	  	if(!reg)
			return

	  	const nuevoEstado = !Boolean(reg.assist_confirmation)
	  	actualizandoId.value = reg.id
	  	errorAsistencia.value = ''

	  	try
		{
	  	  	const res = await patch(`${ENDPOINT_REGISTROS}/${reg.id}/asistencia`, {
	  	  	  	assist_confirmation: nuevoEstado,
	  	  	})

	  	  	if(!res.status)
			{
	  	  	  	if(res.number_status === 401)
				{
	  	  	  	  	auth.clearAuth()
	  	  	  	  	router.push({ name: 'login' })
	  	  	  	  	return
	  	  	  	}
	  	  	  	errorAsistencia.value =
	  	  	  	res.message || 'No se pudo actualizar la asistencia. Intenta de nuevo.'
	  	  	  	return
	  	  	}

	  	  	reg.asistio = nuevoEstado
	  	  	registroConfirmar.value = null
	  	}
		finally
		{
	  	  	actualizandoId.value = null
	  	}
	}
	/** FIN MODAL DE CONFIRMACION */




	let echoClient = null
	const manejarNuevoVisitante = (nuevoVisitante) =>
	{
	  	if(!nuevoVisitante)
			return

	  	const key = nuevoVisitante.id
	  	const index = registros.value.findIndex(
	  	  	(item) => (item.id) === key
	  	)

	  	if(index !== -1)
	  	  	registros.value[index] = { ...registros.value[index], ...nuevoVisitante }
		else
	  	  	registros.value.unshift(nuevoVisitante)

	  	marcarRegistroReciente(nuevoVisitante)
		notify.success('Un nuevo visitante se ha registrado')
	}

	onMounted(async () =>
	{
	  	await getStartDOM()

		const token = getStoredToken()
  		if(!token)
			return

  		echoClient = createEchoClient(token)
  		echoClient.private('visitors.admin').listen('.visitor.registered', (payload) => {
  		  	const visitor = payload?.visitor ?? payload
  		  	manejarNuevoVisitante(visitor)
  		})
	})

	onUnmounted(() =>
	{
	  	if(!echoClient)
			return
		
	  	try
		{
	  	  	const state = echoClient.connector?.pusher?.connection?.state
	  	  	if(state === 'connected')
	  	  	  	echoClient.leave('visitors.admin')
	  	  	echoClient.disconnect()
	  	}
		catch(_){}
		finally
		{
	  	  	echoClient = null
	  	}
	})

	onBeforeUnmount(() => {
	  	timersResaltado.forEach((timer) => clearTimeout(timer))
	  	timersResaltado.clear()
	})

</script>

<template>
  	<div class="min-vh-100 bg-light">
		<div v-if="registroConfirmar" class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" style="background-color: rgba(10, 25, 47, 0.65);" @click.self="cerrarModalAsistencia">
    	  	<div class="modal-dialog modal-dialog-centered">
    	  	  	<div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
    	  	  	  	<div class="modal-header bg-navy text-white border-0 py-3">
    	  	  	  	  	<h5 class="modal-title fw-bold d-flex align-items-center gap-2 fs-6">
    	  	  	  	    	<i class="fa-solid text-gold" :class="registroConfirmar.assist_confirmation ? 'fa-rotate-left' : 'fa-user-check'"/>
    	  	  	  	    	<span> {{ registroConfirmar.assist_confirmation? 'Revertir Asistencia' : 'Confirmar Asistencia' }} </span>
    	  	  	  	  	</h5>
    	  	  	  	  	<button type="button" class="btn-close btn-close-white" aria-label="Cerrar" :disabled="Boolean(actualizandoId)" @click="cerrarModalAsistencia"/>
    	  	  	  	</div>
				  
    	  	  	  	<div class="modal-body p-4">
    	  	  	  	  	<p class="mb-3 text-muted small"> {{ registroConfirmar.assist_confirmation ? '¿Deseas regresar a estado Pendiente al siguiente usuario?' : '¿Confirmas que el siguiente usuario asistió al evento?' }}</p>
					
    	  	  	  	  	<div class="bg-light rounded-3 p-3 border">
    	  	  	  	  	  	<div class="fw-bold text-navy fs-6">
    	  	  	  	  	  	  	{{ registroConfirmar.name }}
    	  	  	  	  	  	</div>
    	  	  	  	  	  	<div class="small text-muted mt-1">
    	  	  	  	  	  	  	<i class="fa-brands fa-whatsapp text-success me-1"></i>
    	  	  	  	  	  	  	{{ registroConfirmar.phone_number }}
    	  	  	  	  	  	</div>
    	  	  	  	  	  	<div class="small text-muted mt-1">
    	  	  	  	  	  	  	<i class="fa-solid fa-user-tie text-gold-dark me-1"></i>
    	  	  	  	  	  	  	Invitado por:
    	  	  	  	  	  	  	<strong class="text-dark">{{ registroConfirmar.agent }}</strong>
    	  	  	  	  	  	</div>
    	  	  	  	  	</div>
					  
    	  	  	  	  	<div v-if="errorAsistencia" class="alert alert-danger py-2 px-3 small mt-3 mb-0">
    	  	  	  	  	  	<i class="fa-solid fa-circle-exclamation me-1"/>
							{{ errorAsistencia }}
    	  	  	  	  	</div>
    	  	  	  	</div>
				  
    	  	  	  	<div class="modal-footer border-0 bg-light px-4 py-3">
    	  	  	  	  	<button type="button" class="btn btn-sm btn-outline-secondary fw-semibold" :disabled="Boolean(actualizandoId)" @click="cerrarModalAsistencia">
    	  	  	  	  	  	Cancelar
    	  	  	  	  	</button>
    	  	  	  	  	<button type="button" class="btn btn-sm fw-semibold" :class="registroConfirmar.assist_confirmation ? 'btn-warning' : 'btn-success'" :disabled="Boolean(actualizandoId)" @click="confirmarCambioAsistencia">
    	  	  	  	  	  	<span v-if="actualizandoId">
    	  	  	  	  	  	  	<span class="spinner-border spinner-border-sm me-1"/>
    	  	  	  	  	  	  	Guardando...
    	  	  	  	  	  	</span>
    	  	  	  	  	  	<span v-else>
    	  	  	  	  	  	  	<i class="fa-solid me-1" :class="registroConfirmar.assist_confirmation ? 'fa-rotate-left' : 'fa-check'"/>
    	  	  	  	  	  	  	{{ registroConfirmar.assist_confirmation ? 'Sí, marcar Pendiente' : 'Sí, confirmar asistencia' }}
    	  	  	  	  	  	</span>
    	  	  	  	  	</button>
    	  	  	  	</div>
    	  	  	</div>
    	  	</div>
    	</div>

  	  	<!-- BARRA SUPERIOR CON MENÚ DESPLEGABLE -->
  	  	<nav class="navbar navbar-dark bg-navy py-3 border-bottom border-light border-opacity-10">
  	  	  	<div class="container">
				<div class="d-flex flex-wrap align-items-center gap-3">
					<router-link :to="{ name: 'dashboard' }" class="navbar-brand d-flex align-items-center gap-2 fw-bold mb-0 me-0">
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
						<button id="dropdownRegistros" class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2" type="button" data-bs-toggle="dropdown" aria-expanded="false">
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
					<button type="button" class="btn btn-sm btn-outline-light" :disabled="cargando" @click="getStartDOM">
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
						<button type="button" class="btn btn-sm btn-outline-danger" @click="getStartDOM"> Reintentar </button>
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
								<tr v-for="(item, i) in registrosFiltrados" :key="i" class="fila-registro" :class="{'fila-nuevo-resaltada': esRegistroReciente(item)}">
									<td class="text-muted small">{{ i + 1 }}</td>
									<td>
										<div class="fw-semibold text-navy">{{ item.nombre || item.name }}</div>
										<small v-if="item.created_at || item.creado_en" class="text-muted">
											{{ item.created_at || item.creado_en }}
										</small>
									</td>
									<td>
										<a v-if="item.phone_number"
											:href="`https://wa.me/${limpiarWhatsapp(item.whatsapp)}`"
											target="_blank"
											rel="noopener"
											class="text-decoration-none small fw-medium"
										>
											<i class="fa-brands fa-whatsapp text-success me-1"/>
											{{ item.phone_number }}
										</a>
										<span v-else class="text-muted small">—</span>
									</td>
									<td class="small">
										<span>{{ item.agent }}</span>
										<span
											v-if="item.agent === 'Otro' && item.agent_name"
											class="badge bg-secondary-subtle text-dark ms-1"
										>
											{{item.agent_name}}
										</span>
									</td>
									<td>
										<div v-if="Array.isArray(item.ship_values) && (item.ship_values).length" class="d-flex flex-wrap gap-1">
											<span v-for="(ship, j) in (item.ship_values)" :key="j" class="badge bg-navy-soft text-navy fw-normal text-wrap text-start">
												{{ ship }}
											</span>
										</div>
										<span v-else class="text-muted small">—</span>
									</td>
									<td class="text-center">
									  	<button
									  	  	type="button"
									  	  	class="btn btn-sm fw-semibold"
									  	  	:class="item.assist_confirmation ? 'btn-success' : 'btn-outline-secondary'"
									  	  	:disabled="actualizandoId === item.id"
									  	  	@click="solicitarConfirmacionAsistencia(item)"
									  	>
									  	  	<i class="fa-solid me-1" :class="item.assist_confirmation ? 'fa-check' : 'fa-user-clock'" />
									  	  		{{ item.assist_confirmation ? 'Asistió' : 'Pendiente' }}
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