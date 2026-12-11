import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TOKEN_KEY = 'incruises_access_token'

const axiosInstance = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
})

export function getStoredToken()
{
    return localStorage.getItem(TOKEN_KEY) || ''
}

export function setStoredToken(token)
{
    if(token)
      localStorage.setItem(TOKEN_KEY, String(token).trim())
    else
      localStorage.removeItem(TOKEN_KEY)
}

axiosInstance.interceptors.request.use(
    (config) => {
        const token = getStoredToken()
        if(token)
          config.headers.Authorization = `Bearer ${token}`

        return config
    },
    (error) => Promise.reject(error)
)

function extractErrorMessage(errorData, fallback)
{
    if(!errorData)
        return fallback

    if(typeof errorData === 'string')
        return errorData

    if(errorData.message)
        return errorData.message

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
    catch(error)
    {
        const httpStatus = error.response ? error.response.status : null
        const responseData = error.response ? error.response.data : error.message

        if(httpStatus === 401)
        {
            setStoredToken('')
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
    const get = (url, config = {}) => handleRequest(axiosInstance.get(url, config))
    const post = (url, data = {}, config = {}) => handleRequest(axiosInstance.post(url, data, config))
    const put = (url, data = {}, config = {}) => handleRequest(axiosInstance.put(url, data, config))
    const patch = (url, data = {}, config = {}) => handleRequest(axiosInstance.patch(url, data, config))
    const del = (url, config = {}) => handleRequest(axiosInstance.delete(url, config))

    return {
        get,
        post,
        put,
        patch,
        del,
    }
}