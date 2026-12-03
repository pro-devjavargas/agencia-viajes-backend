<script setup>
    import { ref, onBeforeUnmount } from 'vue'
    import { useRouter } from 'vue-router'
    import { useAuthStore } from '../stores/authStore'
    
    const router = useRouter()
    const auth = useAuthStore()
    
    const email = ref('')
    const password = ref('')
    const mostrarPassword = ref(false)
    
    const onSubmit = async () =>
    {
        const ok = await auth.loginSimulado({
            email: email.value,
            password: password.value,
        })
    
        if(ok)
            router.push({ name: 'dashboard' })
    }
    
    onBeforeUnmount(() => {
        auth.error = ''
    })
</script>

<template>
    <div class="min-vh-100 bg-navy d-flex align-items-center justify-content-center p-3">
        <div class="card border-0 shadow-lg rounded-4 form-card-gold w-100" style="max-width: 420px;">
            <div class="card-body p-4 p-md-5">
                <div class="text-center mb-4">
                    <div class="rounded-circle bg-navy text-gold d-inline-flex align-items-center justify-content-center mb-3" style="width: 60px; height: 60px;">
                          <i class="fa-solid fa-anchor fs-4"></i>
                    </div>
                    <span class="badge bg-navy-soft text-navy mb-2 px-3 py-1 rounded-pill fw-semibold">
                        ACCESO AL SISTEMA
                    </span>
                    <h4 class="fw-bold text-navy mb-1">Iniciar Sesión</h4>
                    <p class="text-muted small mb-0">
                        Prueba: <code>admin@demo.com</code> / <code>123456</code>
                    </p>
                </div>
              
                <div v-if="auth.error" class="alert alert-danger py-2 small text-center">
                    <i class="fa-solid fa-circle-exclamation me-1"></i> {{ auth.error }}
                </div>
              
                <form @submit.prevent="onSubmit">
                    <div class="mb-3">
                        <label for="login_email" class="form-label fw-semibold small">
                            Correo Electrónico <span class="text-danger">*</span>
                        </label>
                        <div class="input-group">
                            <span class="input-group-text bg-light text-muted">
                                <i class="fa-regular fa-envelope"></i>
                            </span>
                            <input
                                id="login_email"
                                v-model.trim="email"
                                type="email"
                                class="form-control"
                                placeholder="admin@demo.com"
                                autocomplete="username"
                                required
                            />
                        </div>
                    </div>
                
                    <div class="mb-4">
                        <label for="login_password" class="form-label fw-semibold small">
                            Contraseña <span class="text-danger">*</span>
                        </label>
                        <div class="input-group">
                            <span class="input-group-text bg-light text-muted">
                                <i class="fa-solid fa-lock"></i>
                            </span>
                            <input
                                id="login_password"
                                v-model="password"
                                :type="mostrarPassword ? 'text' : 'password'"
                                class="form-control"
                                placeholder="••••••••"
                                autocomplete="current-password"
                                required
                            />
                            <button
                                type="button"
                                class="btn btn-outline-secondary"
                                :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                                @click="mostrarPassword = !mostrarPassword"
                            >
                                <i
                                    class="fa-regular"
                                    :class="mostrarPassword ? 'fa-eye-slash' : 'fa-eye'"
                                />
                            </button>
                        </div>
                    </div>
                
                    <button
                        type="submit"
                        class="btn btn-gold w-100 py-2 fw-bold"
                        :disabled="auth.loading"
                    >
                        <span v-if="auth.loading">
                            <span class="spinner-border spinner-border-sm me-2"></span>Validando...
                        </span>
                        <span v-else>
                            <i class="fa-solid fa-right-to-bracket me-1"></i> Entrar
                        </span>
                    </button>
                </form>
            </div>
        </div>
    </div>
</template>