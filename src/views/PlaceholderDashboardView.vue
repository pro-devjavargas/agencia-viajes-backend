<script setup>
    import { useRouter } from 'vue-router'
    import { useAuthStore } from '../stores/authStore'
    
    const router = useRouter()
    const auth = useAuthStore()
    
    const salir = async () => {
        await auth.logoutSimulado()
        router.push({ name: 'login' })
    }
</script>

<template>
    <div class="min-vh-100 bg-light">
        <nav class="navbar navbar-dark bg-navy py-3">
            <div class="container">
                <span class="navbar-brand fw-bold d-flex align-items-center gap-2 mb-0">
                    <i class="fa-solid fa-anchor text-gold"></i>
                    <span>SISTEMA (SIMULACIÓN)</span>
                </span>
                <button type="button" class="btn btn-sm btn-outline-light" @click="salir">
                    <i class="fa-solid fa-right-from-bracket me-1"></i> Cerrar sesión
                </button>
            </div>
        </nav>
      
        <div class="container py-5">
            <div class="card border-0 shadow-sm rounded-4 form-card-gold p-4" style="max-width: 540px;">
                <span class="badge bg-navy-soft text-navy align-self-start mb-2 px-3 py-1 rounded-pill">
                    PINIA ACTIVO
                </span>
                <h4 class="fw-bold text-navy mb-2">Sesión iniciada</h4>
                <p class="text-muted small mb-3">
                    Usuario: <strong>{{ auth.user?.name }}</strong> ({{ auth.user?.email }})
                </p>
                <p class="text-muted small mb-0">
                    Si recargas la página, el guard de Vue Router y el store de Pinia mantienen esta ruta protegida.
                </p>
            </div>
        </div>
    </div>
</template>