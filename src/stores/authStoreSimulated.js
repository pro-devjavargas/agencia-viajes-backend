import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const STORAGE_KEY = 'demo_auth_session'

export const useAuthStore = defineStore('auth', () => {

    const saved = (() => {
        try
        {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
        }
        catch
        {
            return null
        }
    })()

    const user = ref(saved?.user || null)
    const token = ref(saved?.token || '')
    const loading = ref(false)
    const error = ref('')
    const isAuthenticated = computed(() => Boolean(token.value))

    const persistSession = () => {
        if(token.value)
        {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({ user: user.value, token: token.value })
            )
        }
        else
        {
            localStorage.removeItem(STORAGE_KEY)
        }
    }

  // Simulación de login para probar flujos en local
    const loginSimulado = async ({ email, password }) =>
    {
        error.value = ''
        loading.value = true

        try
        {
            // Simula latencia de red
            await new Promise((resolve) => setTimeout(resolve, 700))
            const cleanEmail = (email || '').trim().toLowerCase()
            if(!cleanEmail || !password)
            {
                error.value = 'Debes ingresar tu correo y contraseña.'
                return false
            }

            // Credenciales de prueba: admin@demo.com / 123456
            if(cleanEmail === 'admin@demo.com' && password === '123456')
            {
                user.value = {
                    id: 1,
                    name: 'Administrador Demo',
                    email: cleanEmail,
                    role: 'admin',
                }
                token.value = 'sim_token_' + Date.now()
                persistSession()
                return true
            }

            error.value = 'Credenciales inválidas. Usa admin@demo.com / 123456 para probar.'
            return false
        }
        finally
        {
            loading.value = false
        }
    }

    const logoutSimulado = async () =>
    {
        loading.value = true
        try
        {
            await new Promise((resolve) => setTimeout(resolve, 300))
            user.value = null
            token.value = ''
            error.value = ''
            persistSession()
        }
        finally
        {
            loading.value = false
        }
    }

    return {
        user,
        token,
        loading,
        error,
        isAuthenticated,
        loginSimulado,
        logoutSimulado,
    }
})