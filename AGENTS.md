# Contexto e instrucciones para agentes

## Proyecto

Aplicación web de Cemaco para consultar y mantener productos, registrar clientes y administrar usuarios y roles. Se compone de una SPA en React 19 + TypeScript y una API REST en TypeScript + Express 5, con PostgreSQL. Vite sirve el frontend y reenvía `/api` al backend en desarrollo y preview. No se debe asumir una arquitectura de despliegue productiva que no esté definida en el repositorio.

Antes de cambiar código, revisa la implementación y la documentación del área afectada. La documentación de arquitectura y operación está en [`docs/README.md`](docs/README.md); usa también los README de `frontend/` y `backend/` para comandos y requisitos.

## Arquitectura del frontend

El frontend sigue Atomic Design para los componentes de interfaz:

- `frontend/src/components/atoms/`: elementos de interfaz pequeños y reutilizables.
- `frontend/src/components/molecules/`: composiciones de átomos con una responsabilidad concreta.
- `frontend/src/components/organisms/`: secciones completas de interfaz.
- `frontend/src/templates/`: estructura compartida de páginas.
- `frontend/src/pages/`: composición de pantallas y conexión con features.
- `frontend/src/features/`: lógica, hooks y tipos propios de productos y usuarios.
- `frontend/src/api/`: cliente HTTP y política de reintentos.

Mantén cada cambio en la capa que corresponde y reutiliza los componentes existentes. Las páginas componen UI y features; los hooks de feature gestionan datos y operaciones. `useSession` mantiene la sesión del navegador. Los permisos que ocultan acciones en el frontend son solo de experiencia de usuario: el backend debe validar cada autorización.

La navegación usa hash (`#login`, `#register`, `#products`, `#users`). Las solicitudes a la API pasan por el cliente compartido, que maneja credenciales y las claves de idempotencia de las escrituras que las requieren.

## Arquitectura del backend

El backend organiza funcionalidades por módulos en `backend/src/modules/`. Cuando aplique, conserva la secuencia de responsabilidades:

1. `*.routes.ts`: método, ruta y middleware.
2. `*.handler.ts`: entrada/salida HTTP, validación y códigos de respuesta.
3. `*.service.ts`: reglas de negocio.
4. `*.repository.ts`: consultas y persistencia en PostgreSQL.

Los esquemas y tipos del módulo permanecen junto al módulo. `middleware/` contiene políticas HTTP compartidas; `shared/` contiene utilidades y contratos comunes; `openapi.ts` describe el contrato público. Evita mover lógica entre capas sin una necesidad concreta.

La API es REST sobre JSON y usa `/api` para las rutas de negocio. Modela rutas alrededor de recursos, usa los métodos HTTP según su semántica y conserva los códigos de estado y formatos de respuesta existentes. Actualiza `backend/src/openapi.ts` cuando cambie el contrato. Los errores se normalizan como `{ error, requestId }`.

Valida entradas en los límites HTTP y de configuración con los esquemas Zod existentes. Los repositorios usan consultas parametrizadas. Las migraciones SQL en `backend/migrations/` son la fuente del esquema de base de datos; cualquier cambio de persistencia debe incluir la migración correspondiente y respetar datos existentes.

## Prácticas que se deben conservar

- Haz el cambio más pequeño que complete el requerimiento y sigue los patrones existentes.
- Revisa callers, rutas, tipos y documentación que dependan del comportamiento modificado; conserva compatibilidad salvo que el requerimiento indique cambiarla.
- Mantén autenticación y autorización en el servidor. No confíes en roles o permisos enviados por el navegador.
- No expongas contraseñas, tokens, secretos, datos de solicitud ni detalles internos en respuestas o logs. Las contraseñas se almacenan con Argon2id.
- Conserva las protecciones de sesión, validación, rate limit e idempotencia. Las escrituras autenticadas de productos necesitan `Idempotency-Key`; reutiliza el flujo ya implementado.
- No añadas dependencias, capas de abstracción o configuraciones sin una necesidad del requerimiento.
- No introduzcas supuestos de infraestructura productiva que el repositorio no documente.
- Si el cambio afecta el comportamiento, ejecuta las comprobaciones pertinentes y comunica cuáles corriste y cuáles no.

## Comandos

Ejecuta los comandos desde la carpeta de la aplicación correspondiente. El backend requiere Node.js `>=22.16.0 <23`, pnpm y PostgreSQL para las operaciones que acceden a la base de datos.

- Frontend (`frontend/`): `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm preview`.
- Backend (`backend/`): `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm db:migrate`, `pnpm db:seed-admin`.

Las pruebas de integración del backend pueden limpiar la base indicada por `TEST_DATABASE_URL`; usa únicamente una base aislada. El frontend no define actualmente un script de pruebas. Consulta los README antes de ejecutar comandos de base de datos o preparar el entorno.
