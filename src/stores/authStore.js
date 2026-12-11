import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useApi, getStoredToken, setStoredToken } from '../composables/useApi'
const USER_KEY = 'incruises_admin_user'

export const useAuthStore = defineStore('auth', () =>
{
    const { post } = useApi()

    const savedUser = (() => {
        try
        {
            return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
        }
        catch
        {
            return null
        }
    })()

    const user = ref(savedUser)
    const token = ref(getStoredToken())
    const loading = ref(false)
    const error = ref('')
    const isAuthenticated = computed(() => Boolean(token.value))

    const saveSession = (newToken, newUser = null) =>
    {
        token.value = newToken || ''
        setStoredToken(token.value)

        if(newUser)
        {
            user.value = newUser
            localStorage.setItem(USER_KEY, JSON.stringify(newUser))
        }
        else if(!newToken)
        {
            user.value = null
            localStorage.removeItem(USER_KEY)
        }
    }

    const login = async ({ email, password }) =>
    {
        error.value = ''
        loading.value = true

        try
        {
            let request = {
                email: (email || '').trim(),
                password,
            }
            const response = await post('/login', request)
            const accessToken = response.data?.access_token
            if(response.status && accessToken)
            {
                saveSession(accessToken, response.data?.user || null)
                return true
            }

            error.value = response.message || 'Credenciales inválidas. Verifica tu correo y contraseña.'
            return false
        }
        finally
        {
            loading.value = false
        }
    }

    const logout = async () =>
    {
        loading.value = true
        try
        {
            await post('/admin/logout')
        }
        finally
        {
            saveSession('', null)
            error.value = ''
            loading.value = false
        }
    }

    const clearAuth = () =>
    {
        saveSession('', null)
    }

    return {
        user,
        token,
        loading,
        error,
        isAuthenticated,
        login,
        logout,
        clearAuth,
    }
})