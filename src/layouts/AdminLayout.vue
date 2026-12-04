<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// Agrega aquí todas las vistas/módulos que vayas creando
const menuVistas = [
  {
    name: 'registros',
    label: 'Usuarios Registrados',
    icon: 'fa-solid fa-users',
  },
//   {
//     name: 'lideres',
//     label: 'Líderes',
//     icon: 'fa-solid fa-user-tie',
//   },
  // Ejemplo futuro:
  // { name: 'eventos', label: 'Eventos Semanales', icon: 'fa-solid fa-calendar-days' },
]

const vistaActual = computed(() => {
  return menuVistas.find((item) => item.name === route.name) || menuVistas[0]
})

const cerrarSesion = async () => {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-vh-100 bg-light d-flex flex-column">
    <!-- NAVBAR ÚNICA -->
    <nav class="navbar navbar-dark bg-navy py-3 border-bottom border-light border-opacity-10">
      <div class="container">
        <div class="d-flex align-items-center gap-3">
          <router-link
            :to="{ name: 'registros' }"
            class="navbar-brand d-flex align-items-center gap-2 fw-bold mb-0 me-0"
          >
            <i class="fa-solid fa-anchor text-gold fs-4"></i>
            <span>
              ADMIN PANEL
              <small class="text-gold fw-normal d-none d-md-inline">
                | {{ auth.user?.name || 'Administrador' }}
              </small>
            </span>
          </router-link>

          <!-- MENÚ DESPLEGABLE DE VISTAS -->
          <div class="dropdown">
            <button
              id="dropdownModulos"
              class="btn btn-sm btn-gold dropdown-toggle fw-semibold d-flex align-items-center gap-2"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <i :class="vistaActual.icon"></i>
              <span>{{ vistaActual.label }}</span>
            </button>

            <ul
              class="dropdown-menu shadow border-0 rounded-3 mt-2"
              aria-labelledby="dropdownModulos"
              style="min-width: 230px; max-height: 70vh; overflow-y: auto;"
            >
              <li>
                <h6 class="dropdown-header text-uppercase small fw-bold text-muted">
                  Vistas del Sistema
                </h6>
              </li>
              <li v-for="item in menuVistas" :key="item.name">
                <router-link
                  :to="{ name: item.name }"
                  class="dropdown-item d-flex align-items-center gap-2 py-2 small fw-medium"
                  active-class="active bg-navy text-gold fw-semibold"
                >
                  <i :class="item.icon" style="width: 18px;"></i>
                  <span>{{ item.label }}</span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>

        <!-- BOTÓN SALIR -->
        <button
          type="button"
          class="btn btn-sm btn-outline-light fw-semibold"
          @click="cerrarSesion"
        >
          <i class="fa-solid fa-right-from-bracket me-1"></i> Salir
        </button>
      </div>
    </nav>

    <!-- CONTENIDO DE CADA VISTA -->
    <main class="flex-grow-1">
      <router-view />
    </main>
  </div>
</template>