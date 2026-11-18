# Frontend

## Responsabilidad y composición

SPA en React 19 y TypeScript. Vite sirve el proyecto en desarrollo y el build estático en preview. El navegador no accede a PostgreSQL: consume la API REST mediante `frontend/src/api/client.ts`.

```mermaid
flowchart TB
  main[main.tsx] --> app[App]
  app --> session[useSession]
  app --> route[RouteView + useHashPage]
  route --> template[AdminTemplate]
  route --> pages[Login / Register / Products / Users]
  pages --> features[Hooks y tipos de feature]
  pages --> components[Atoms / Molecules / Organisms]
  features --> api[api client + retry]
  session --> api
  api -->|HTTP /api, credentials include| backend[Backend API]
```

## Navegación y permisos visibles

La ruta se guarda en el hash: `#login`, `#register`, `#products`, `#users`. `RouteView` espera a que se restaure la sesión, ofrece login/registro sin sesión, muestra una página restringida al rol `client` y habilita productos para el personal. La vista de usuarios solo aparece para admin. El backend vuelve a verificar cada autorización.

```mermaid
flowchart TD
  start[Inicio] --> restore{Sesión restaurada}
  restore -->|No autenticado| auth[Login o registro]
  restore -->|client| restricted[Acceso restringido]
  restore -->|admin o collaborator| products[Productos]
  products -->|admin y #users| users[Usuarios y roles]
  products -->|collaborator o #products| products
  auth -->|login / registro| restore
```

## Estado y acceso a datos

- `useSession` restaura identidad con `GET /auth/session`; login/registro actualizan el estado local y logout limpia el estado y solicita cierre remoto.
- `useProducts` administra listado, filtro por cantidad exacta, paginación por cursor, guardado y borrado.
- `useUsers` administra listado, creación de usuario y cambios de rol.
- El cliente añade `credentials: include`, JSON y `Idempotency-Key` UUID a escrituras. En respuestas `401` expira el estado de sesión.
- `fetchWithRetry` reintenta hasta tres intentos ante fallos de red no abortados; no reintenta respuestas HTTP de error.

Las páginas componen elementos de `components/atoms`, `molecules` y `organisms`; el template de administración comparte encabezado, navegación y estructura.

## Configuración y despliegue local

La base de API es `VITE_API_URL` o `/api` por defecto. La configuración Vite proxya `/api` a `http://localhost:3000` en desarrollo/preview. Para comandos de ejecución consulta [README del frontend](../../frontend/README.md).
