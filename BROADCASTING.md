# Guía de Instalación y Uso: Broadcasting en Tiempo Real

Este documento describe la arquitectura, configuración y operación de la comunicación bidireccional en tiempo real (WebSockets) entre la **API en Laravel 13** (`incruises-api`) y el **Panel Administrativo en Vue 3** (`incruises-backend`).

---

## 1. Arquitectura General

* **Servidor WebSocket:** Laravel Reverb (`localhost:8080`).
* **Autenticación de Canales:** Laravel Passport mediante el guard `auth:api` (`POST /api/broadcasting/auth`).
* **Canal Privado:** `private-visitors.admin` (declarado como `visitors.admin` en Laravel).
* **Evento de Difusión:** `App\Events\Api\Visitor\VisitorCreateEvent` emitido bajo el alias `.visitor.registered`.

**Flujo de datos:**
1. Un usuario envía el formulario público en la landing page (`POST /api/visitor/register`).
2. `VisitorController@store` persiste el registro y dispara `VisitorCreateEvent`.
3. Laravel Reverb transmite el payload al canal privado `private-visitors.admin`.
4. El panel administrativo en Vue 3 (`RegistrosView.vue`), conectado vía `laravel-echo` y autenticado con su token Bearer de Passport, recibe el evento e inserta el registro de forma reactiva en la tabla sin recargar la página.

---

## 2. Backend API (Laravel 13)

### 2.1. Instalación y Variables de Entorno
Si se despliega en un entorno nuevo, instalar el soporte de broadcasting con Reverb:

```bash
php artisan install:broadcasting
```

Configurar las siguientes variables en el archivo `.env` de `incruises-api`:

```env
BROADCAST_CONNECTION=reverb

REVERB_APP_ID=tu_app_id
REVERB_APP_KEY=ue7ksfuvg8s0jgabt8l
REVERB_APP_SECRET=tu_app_secret
REVERB_HOST="localhost"
REVERB_PORT=8080
REVERB_SCHEME=http

VITE_REVERB_APP_KEY="${REVERB_APP_KEY}"
VITE_REVERB_HOST="${REVERB_HOST}"
VITE_REVERB_PORT="${REVERB_PORT}"
VITE_REVERB_SCHEME="${REVERB_SCHEME}"
```

> **Nota:** Después de modificar el archivo `.env`, limpiar siempre la caché de configuración para evitar errores `4001: Application does not exist` en Reverb:
> ```bash
> php artisan config:clear
> ```

### 2.2. Autenticación de Canales con Passport (`bootstrap/app.php`)
La ruta de autorización de canales privados debe estar registrada dentro del grupo de rutas API y protegida con el guard `auth:api`:

```php
->withBroadcasting(
    __DIR__.'/../routes/channels.php',
    ['prefix' => 'api', 'middleware' => ['api', 'auth:api']],
)
```

Verificar con `php artisan route:list` que exista únicamente una ruta `POST api/broadcasting/auth`.

### 2.3. Definición del Canal Privado (`routes/channels.php`)
Autoriza la suscripción únicamente a usuarios administradores autenticados mediante Passport:

```php
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('visitors.admin', function ($user) {
    return $user !== null;
});
```

### 2.4. Evento y Disparo (`VisitorCreateEvent` y `VisitorController`)
* **Evento (`app/Events/Api/Visitor/VisitorCreateEvent.php`):** Implementa `ShouldBroadcastNow`, define `new PrivateChannel('visitors.admin')` en `broadcastOn()`, retorna `'visitor.registered'` en `broadcastAs()` y envía `['visitor' => $this->visitor]` en `broadcastWith()`.
* **Controlador (`app/Http/Controllers/Api/Visitor/VisitorController.php`):** En el método `store()`, inmediatamente después de guardar el modelo y sincronizar relaciones, se dispara el evento:

```php
event(new VisitorCreateEvent($newVisitor));
```

---

## 3. Panel Administrativo (Vue 3)

### 3.1. Instalación de Dependencias
En la raíz del proyecto `incruises-backend`, instalar Laravel Echo y el cliente compatible con el protocolo Pusher:

```bash
npm install laravel-echo pusher-js
```

### 3.2. Variables de Entorno (`.env.local` / `.env`)
Las credenciales `VITE_REVERB_*` deben coincidir exactamente con las definidas en el `.env` de Laravel:

```env
VITE_API_URL=http://localhost:8000/api
VITE_REVERB_APP_KEY=ue7ksfuvg8s0jgabt8l
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=8080
VITE_REVERB_SCHEME=http

VITE_ENDPOINT_VISITANTES=/admin/visitantes
```

### 3.3. Cliente de Echo Autenticado (`src/services/echo.js`)
Crea una instancia de Echo configurada para Reverb enviando el token Bearer de Passport en el encabezado de autorización:

```javascript
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

window.Pusher = Pusher;

export function createEchoClient(token) {
  return new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
    forceTLS: import.meta.env.VITE_REVERB_SCHEME === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${import.meta.env.VITE_API_URL}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  });
}
```

### 3.4. Suscripción en la Vista (`src/views/RegistrosView.vue`)
* **Al montar (`onMounted`):** Se recupera el token con `getStoredToken()`, se inicializa `createEchoClient(token)` y se escucha `.listen('.visitor.registered', ...)` sobre `echoClient.private('visitors.admin')`.
* **Actualización reactiva:** El nuevo objeto `visitor` se inserta al principio de `registros.value` validando previamente que no exista un `id` duplicado.
* **Al desmontar (`onUnmounted`):** Se ejecuta `echoClient.leave('visitors.admin')` y `echoClient.disconnect()` para cerrar el socket limpiamente.

---

## 4. Operación y Uso en Desarrollo / Producción

### 4.1. Ejecución en Desarrollo Local
Para operar el flujo completo en local, deben estar activos tres procesos:

1. **Servidor API Laravel:**
   ```bash
   php artisan serve
   ```
2. **Servidor WebSocket Reverb (usar `--debug` para monitorear conexiones y eventos):**
   ```bash
   php artisan reverb:start --debug
   ```
3. **Servidor de Desarrollo Vue 3:**
   ```bash
   npm run dev
   ```

### 4.2. Ejecución Permanente con Supervisor (Recomendado)
Para evitar levantar Reverb manualmente, configurar un worker en Supervisor (`/etc/supervisor/conf.d/incruises-reverb.conf`):

```ini
[program:incruises-reverb]
process_name=%(program_name)s
command=php /var/www/html/incruises-api/artisan reverb:start
autostart=true
autorestart=true
user=javargas
redirect_stderr=true
stdout_logfile=/var/www/html/incruises-api/storage/logs/reverb.log
stopwaitsecs=3600
```

Aplicar cambios en Supervisor:
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start incruises-reverb
```

---

## 5. Solución de Problemas Frecuentes

| Síntoma | Causa Probable | Solución |
| :--- | :--- | :--- |
| Error `4001: Application does not exist` en WebSocket | `REVERB_APP_KEY` distinta entre Laravel y Vue, o caché de configuración desactualizada. | Igualar `REVERB_APP_KEY` y `VITE_REVERB_APP_KEY`, ejecutar `php artisan config:clear` y reiniciar Reverb y Vite. |
| Error `401 Unauthorized` o `403 Forbidden` en `/api/broadcasting/auth` | Token de Passport expirado, ausente o ruta protegida con el guard `web` en lugar de `auth:api`. | Verificar que `withBroadcasting` use `['api', 'auth:api']` y que el usuario tenga sesión activa en el panel admin. |
| Reverb recibe la conexión pero Vue no actualiza la tabla | El nombre del evento en `.listen()` no tiene el punto inicial (`.visitor.registered`) o el payload no coincide con la estructura esperada. | Confirmar que `VisitorCreateEvent::broadcastAs()` retorne `'visitor.registered'` y en Vue se escuche `'.visitor.registered'`. |