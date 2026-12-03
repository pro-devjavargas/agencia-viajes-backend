import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import LoginView from '../views/LoginView.vue'

const routes = [
    {
        path: '/',
        name: 'login',
        component: LoginView,
        meta: { guestOnly: true },
    },
    {
        path: '/dashboard',
        name: 'dashboard',
        // Placeholder temporal hasta que armemos la interfaz del sistema
        component: () => import('../views/PlaceholderDashboardView.vue'),
        meta: { requiresAuth: true },
    },
    {
        path: '/:pathMatch(.*)*',
        redirect: '/',
    },
]

const router = createRouter({
    history: createWebHistory(),
    routes,
})

router.beforeEach((to) => {
    const auth = useAuthStore()

    if(to.meta.requiresAuth && !auth.isAuthenticated)
    {
        return { name: 'login' }
    }

    if(to.meta.guestOnly && auth.isAuthenticated)
    {
        return { name: 'dashboard' }
    }
})

export default router