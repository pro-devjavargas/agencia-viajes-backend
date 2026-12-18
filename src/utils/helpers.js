import { useAuthStore } from '../stores/authStore'
import { useRouter } from 'vue-router'

const router = useRouter()
const auth = useAuthStore()

export function ErrorResponse(response)
{
	if(response.number_status === 401)
	{
	  	auth.clearAuth()
	  	router.push({ name: 'login' })
	  	return
	}
	return 
}

export const cerrarSesion = async () => {
  	await auth.logout()
  	router.push({ name: 'login' })
}