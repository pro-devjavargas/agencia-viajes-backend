# Guía de Instalación y Uso: Broadcasting en Tiempo Real

Este documento describe la arquitectura, configuración y operación de la comunicación bidireccional en tiempo real (WebSockets) entre la **API en Laravel 13** (`incruises-api`) y el **Panel Administrativo en Vue 3** (`incruises-backend`), tanto en entorno de desarrollo local como en producción.

---

## 1. Arquitectura General

* **Servidor WebSocket:** Laravel Reverb (puerto interno `8080`, expuesto vía SSL en producción sobre el puerto `443`).
* **Modo de Difusión:** Asíncrono mediante colas de Laravel (`ShouldBroadcast` con `QUEUE_CONNECTION=database` y tabla `jobs`).
* **Autenticación de Canales:** Laravel Passport mediante el guard `auth:api` (`POST /api/broadcasting/auth`).
* **Canal Privado:** `private-visitors.admin` (declarado como `visitors.admin` en Laravel).
* **Evento de Difusión:** `App\Events\Api\Visitor\VisitorCreateEvent` emitido bajo el alias `.visitor.registered` y formateado con `VisitorResource`.

**Flujo de datos asíncrono:**
1. Un usuario envía el formulario público en la landing page (`POST /api/visitor/register`).
2. `VisitorController@store` persiste el registro, sincroniza sus preferencias (`ship_values`) y despacha `VisitorCreateEvent`.
3. Al implementar `ShouldBroadcast`, Laravel encola el trabajo en la tabla `jobs` de MySQL y responde de inmediato a la landing page sin bloquear la petición HTTP.
4. El worker de colas (`php artisan queue:work`) toma el trabajo en segundo plano y lo envía a **Laravel Reverb**.
5. Reverb transmite el payload por WebSocket al canal privado `private-visitors.admin`.
6. El panel administrativo en Vue 3 (`RegistrosView.vue`), conectado vía `laravel-echo` y autenticado con su token Bearer de Passport, recibe el evento e inserta el registro de forma reactiva en la tabla sin recargar la página.

---

## 2. Backend API (Laravel 13)

### 2.1. Instalación y Migración de Colas
Si se despliega en un entorno nuevo, instalar el soporte de broadcasting y asegurar que exista la tabla `jobs` en la base de datos:

```bash
php artisan install:broadcasting
php artisan queue:table
php artisan migrate
```

### 2.2. Variables de Entorno (`.env`)

#### Entorno de Desarrollo Local
```env
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000

BROADCAST_CONNECTION=reverb
QUEUE_CONNECTION=database

REVERB_APP_ID=320495
REVERB_APP_KEY=ue7ksfguvg8s0jgabt8l
REVERB_APP_SECRET=tu_reverb_app_secret
REVERB_HOST="localhost"
REVERB_PORT=8080
REVERB_SCHEME=http

VITE_REVERB_APP_KEY="${REVERB_APP_KEY}"
VITE_REVERB_HOST="${REVERB_HOST}"
VITE_REVERB_PORT="${REVERB_PORT}"
VITE_REVERB_SCHEME="${REVERB_SCHEME}"
```

#### Entorno de Producción (`api.allinvisionvzla.com`)
En producción, Reverb corre internamente en el puerto `8080` sin SSL, mientras que el servidor web (Nginx/Apache) actúa como proxy inverso con certificado SSL sobre el puerto `443`:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.allinvisionvzla.com

BROADCAST_CONNECTION=reverb
QUEUE_CONNECTION=database

REVERB_APP_ID=tu_app_id_produccion
REVERB_APP_KEY=tu_reverb_app_key_produccion
REVERB_APP_SECRET=tu_reverb_app_secret_produccion

REVERB_SERVER_HOST=0.0.0.0
REVERB_SERVER_PORT=8080

REVERB_HOST=api.allinvisionvzla.com
REVERB_PORT=443
REVERB_SCHEME=https
```

> **Nota importante:** Siempre que modifiques el `.env`, limpia o regenera la caché de configuración de Laravel y reinicia los procesos de Reverb y colas para evitar errores `4001: Application does not exist`:
> ```bash
> php artisan config:clear
> # En producción:
> php artisan config:cache
> php artisan reverb:restart
> php artisan queue:restart
> ```

### 2.3. Autenticación de Canales con Passport (`bootstrap/app.php`)
La ruta de autorización de canales privados debe estar registrada dentro del grupo de rutas API y protegida con el guard `auth:api`:

```php
->withBroadcasting(
    __DIR__.'/../routes/channels.php',
    ['prefix' => 'api', 'middleware' => ['api', 'auth:api']],
)
```

Verificar con `php artisan route:list` que exista únicamente una ruta `POST api/broadcasting/auth`.

### 2.4. Definición del Canal Privado (`routes/channels.php`)
Autoriza la suscripción únicamente a usuarios administradores autenticados mediante Passport:

```php
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('visitors.admin', function ($user) {
    return $user !== null;
});
```

### 2.5. Evento y Disparo (`VisitorCreateEvent` y `VisitorController`)
* **Evento (`app/Events/Api/Visitor/VisitorCreateEvent.php`):**
  * Implementa `ShouldBroadcast` para procesarse de forma asíncrona mediante colas.
  * Recibe `public Visitor $visitor` en el constructor.
  * `broadcastOn()` retorna `[new PrivateChannel('visitors.admin')]`.
  * `broadcastAs()` retorna `'visitor.registered'`.
  * `broadcastWith()` retorna `['visitor' => new VisitorResource($this->visitor)]` para garantizar que el objeto recibido en Vue tenga exactamente el mismo formato que el endpoint de listado.
* **Controlador (`app/Http/Controllers/Api/Visitor/VisitorController.php`):**
  En el método `store()`, inmediatamente después de guardar el modelo y sincronizar relaciones, se dispara el evento:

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

### 3.2. Variables de Entorno

#### Desarrollo Local (`.env.local`)
```env
VITE_API_URL=http://localhost:8000/api
VITE_ENDPOINT_VISITANTES=/admin/visitantes

VITE_REVERB_APP_KEY=ue7ksfguvg8s0jgabt8l
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=8080
VITE_REVERB_SCHEME=http
```

#### Producción (`admin.allinvisionvzla.com` — `.env.production`)
```env
VITE_API_URL=https://api.allinvisionvzla.com/api
VITE_ENDPOINT_VISITANTES=/admin/visitantes

VITE_REVERB_APP_KEY=tu_reverb_app_key_produccion
VITE_REVERB_HOST=api.allinvisionvzla.com
VITE_REVERB_PORT=443
VITE_REVERB_SCHEME=https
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

### 3.4. Suscripción y Ciclo de Vida en la Vista (`src/views/RegistrosView.vue`)
* **Al montar (`onMounted`):** Se obtiene el listado inicial, se recupera el token con `getStoredToken()`, se inicializa `createEchoClient(token)` y se escucha `.listen('.visitor.registered', ...)` sobre `echoClient.private('visitors.admin')`.
* **Actualización reactiva:** El nuevo objeto `visitor` se inserta al inicio de `registros.value` (`unshift`) validando previamente que no exista un `id` duplicado.
* **Al desmontar (`onUnmounted`):** Se valida si la conexión sigue activa (`state === 'connected'`) antes de abandonar el canal y cerrar el socket, evitando errores en consola durante recargas HMR o cambios de vista:

```javascript
onUnmounted(() => {
  if (!echoClient) return;

  try {
    const state = echoClient.connector?.pusher?.connection?.state;
    if (state === 'connected') {
      echoClient.leave('visitors.admin');
    }
    echoClient.disconnect();
  } catch (_) {
    // El socket ya estaba cerrándose o cerrado
  } finally {
    echoClient = null;
  }
});
```

---

## 4. Operación y Uso con Supervisor (Local y Producción)

Al utilizar broadcasting asíncrono (`ShouldBroadcast`), **Supervisor** debe mantener activos dos procesos: el servidor WebSocket (`reverb:start`) y el worker de colas (`queue:work`). No es necesario agregar tareas en `crontab -e` para el funcionamiento del broadcasting.

### 4.1. Configuración de Supervisor en Local (`/etc/supervisor/conf.d/incruises-reverb.conf`)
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

[program:incruises-queue-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/html/incruises-api/artisan queue:work database --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=javargas
numprocs=1
redirect_stderr=true
stdout_logfile=/var/www/html/incruises-api/storage/logs/queue-worker.log
stopwaitsecs=3600
```

### 4.2. Configuración de Supervisor en Producción (`/etc/supervisor/conf.d/incruises-broadcast.conf`)
Ajustar la ruta real del proyecto en el servidor, el usuario del servidor web (`www-data`) y reducir `--sleep=1` para minimizar la latencia entre el registro en `allinvisionvzla.com` y la notificación en `admin.allinvisionvzla.com`:

```ini
[program:incruises-reverb]
process_name=%(program_name)s
command=php /ruta/de/produccion/api/artisan reverb:start --host=0.0.0.0 --port=8080
autostart=true
autorestart=true
user=www-data
redirect_stderr=true
stdout_logfile=/ruta/de/produccion/api/storage/logs/reverb.log
stopwaitsecs=10

[program:incruises-queue-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /ruta/de/produccion/api/artisan queue:work database --sleep=1 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=www-data
numprocs=1
redirect_stderr=true
stdout_logfile=/ruta/de/produccion/api/storage/logs/queue-worker.log
stopwaitsecs=3600
```

### 4.3. Comandos de Administración de Supervisor
```bash
# Cargar o actualizar configuración tras editar archivos .conf
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start all

# Verificar que ambos procesos estén en estado RUNNING
sudo supervisorctl status
```

---

## 5. Solución de Problemas Frecuentes

| Síntoma | Causa Probable | Solución |
| :--- | :--- | :--- |
| Error `4001: Application does not exist` en WebSocket | `REVERB_APP_KEY` distinta entre Laravel y Vue, o caché de configuración desactualizada. | Igualar `REVERB_APP_KEY` y `VITE_REVERB_APP_KEY`, ejecutar `php artisan config:clear` y reiniciar Reverb y Vite. |
| Error `401 Unauthorized` o `403 Forbidden` en `/api/broadcasting/auth` | Token de Passport expirado, ausente o ruta protegida con el guard `web` en lugar de `auth:api`. | Verificar que `withBroadcasting` use `['api', 'auth:api']`, que CORS permita el dominio admin y que la sesión esté activa. |
| El registro se guarda pero no llega al panel admin | El worker de colas (`incruises-queue-worker`) está detenido o no existe la tabla `jobs`. | Revisar `sudo supervisorctl status`, consultar `storage/logs/queue-worker.log` y verificar la tabla `jobs` en MySQL. |
| Reverb recibe la conexión pero Vue no actualiza la tabla | El nombre del evento en `.listen()` no tiene el punto inicial (`.visitor.registered`) o falta `VisitorResource`. | Confirmar que `VisitorCreateEvent::broadcastAs()` retorne `'visitor.registered'` y en Vue se escuche `'.visitor.registered'`. |
| Error `WebSocket is already in CLOSING or CLOSED state` en consola | El componente intenta llamar a `.leave()` cuando el socket ya se cerró (frecuente con HMR de Vite). | Verificar `echoClient.connector?.pusher?.connection?.state === 'connected'` dentro de `onUnmounted` antes de llamar a `.leave()`. |