import { ref, computed } from 'vue'
import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TOKEN_KEY = 'admin_auth_token'
const token = ref(localStorage.getItem(TOKEN_KEY) || '')
const axiosInstance = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
})

// Adjunta el Bearer token en cada petición si existe
axiosInstance.interceptors.request.use(
    (config) => {
        if(token.value)
        {
            config.headers.Authorization = `Bearer ${token.value}`
        }
        return config
    },
    (error) => Promise.reject(error)
)

function setToken(newToken)
{
    token.value = newToken ? String(newToken).trim() : ''
    if(token.value)
        localStorage.setItem(TOKEN_KEY, token.value)
    else
        localStorage.removeItem(TOKEN_KEY)
}

function clearSession()
{
    setToken('')
}

function extractErrorMessage(errorData, fallback)
{
    if(!errorData) return fallback
    if(typeof errorData === 'string') return errorData
    if(errorData.message) return errorData.message

    // Errores de validación 422 de Laravel: { errors: { campo: ["msg"] } }
    if(errorData.errors && typeof errorData.errors === 'object')
    {
        const firstKey = Object.keys(errorData.errors)[0]
        const firstMsg = errorData.errors[firstKey]?.[0]
        if (firstMsg) return firstMsg
    }
    return fallback
}

async function handleRequest(requestPromise)
{
    try
    {
        const response = await requestPromise
        return {
            status: true,
            number_status: response.status,
            data: response.data,
            message: response.data?.message || '',
        }
    }
    catch (error)
    {
        const httpStatus = error.response ? error.response.status : null
        const responseData = error.response ? error.response.data : error.message

        // Si Laravel devuelve 401, el token expiró o es inválido
        if(httpStatus === 401)
        {
            clearSession()
        }

        return {
            status: false,
            number_status: httpStatus ?? error,
            data: responseData,
            message: extractErrorMessage(
                responseData,
                error.message || 'Error de comunicación con el servidor'
            ),
        }
    }
}

export function useApi()
{
    const isAuthenticated = computed(() => Boolean(token.value))

    const get = (url, config = {}) => handleRequest(axiosInstance.get(url, config))
    const post = (url, data = {}, config = {}) => handleRequest(axiosInstance.post(url, data, config))
    const put = (url, data = {}, config = {}) => handleRequest(axiosInstance.put(url, data, config))
    const patch = (url, data = {}, config = {}) => handleRequest(axiosInstance.patch(url, data, config))
    const del = (url, config = {}) => handleRequest(axiosInstance.delete(url, config))

    return {
        token,
        isAuthenticated,
        setToken,
        clearSession,
        get,
        post,
        put,
        patch,
        del,
    }
}