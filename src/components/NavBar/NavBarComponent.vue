<script setup>
	import { ref, computed, watch, onMounted/*, nextTick, onUnmounted, onBeforeUnmount*/ } from 'vue'
	import { useRouter, useRoute } from 'vue-router'
	import { useNotify, soundEnabled, alternarSonido } from '../../composables/useNotify'
	const router = useRouter()
    const route = useRoute()
    const props = defineProps({
        auth: {
            type: Object,
            default: () => ({}),
        },
    })
    const onRefresh = () => {
        emit('onRefresh')
    }
    const emit = defineEmits(['onRefresh'])
	const nameCurrentRoute = ref('')
    const cerrarSesion = async () => {
  		await props.auth.logout()
  		router.push({ name: 'login' })
    }

	const vistasSistema = [
	    { 	name: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high'	 },
	    { 	name: 'usuarios', label: 'Usuarios', icon: 'fa-solid fa-users'	 },
	    { 	name: 'lideres', label: 'Líderes', icon: 'fa-solid fa-user-tie'	 },
	]	
	const cargando = ref(false)
	const pathActual = computed(() => route.path)
	const nombreRuta = computed(() => route.name)

	onMounted(() => {
		nameCurrentRoute.value = vistasSistema.find(item => item.name === nombreRuta.value).label || ''
	})
</script>

<template>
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
				<div class="dropdown">
					<button id="dropdownRegistros" class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2" type="button" data-bs-toggle="dropdown" aria-expanded="false">
						<i class="fa-solid fa-users"></i>
						<span>{{ nameCurrentRoute }}</span>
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
				<button type="button" class="btn btn-sm btn-outline-light" :disabled="cargando" @click="onRefresh">
					<i class="fa-solid fa-rotate-right me-1" :class="{ 'fa-spin': cargando }"/>
					Actualizar
				</button>
				<button type="button" class="btn btn-sm" :class="soundEnabled ? 'btn-outline-warning' : 'btn-outline-light opacity-75'" :title="soundEnabled ? 'Silenciar alertas sonoras' : 'Activar alertas sonoras'" @click="alternarSonido">
				  	<i class="fa-solid" :class="soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'"/>
				  	<span class="d-none d-md-inline ms-1">
				  	  	{{ soundEnabled ? 'Sonido' : 'Silencio' }}
				  	</span>
				</button>
				<button type="button" class="btn btn-sm btn-gold fw-semibold" @click="cerrarSesion">
					<i class="fa-solid fa-right-from-bracket me-1"></i> Salir
				</button>
			</div>
		</div>
  	</nav>
</template>

<style scoped>
    .navbar-evento {
      	border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }

    .btn-outline-light:hover {
      	color: #0a192f;
    }
</style>