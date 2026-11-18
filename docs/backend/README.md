# Backend

## Responsabilidad

La API REST expone autenticación, catálogo de productos, administración de usuarios y health checks. El contrato se genera en `backend/src/openapi.ts` y está disponible en `/openapi.json` y `/api/docs`.

## Componentes (C4 nivel 3)

```mermaid
flowchart LR
  http["HTTP / Express"] --> app["createApp\nrequest ID, rate limit, rutas, errores"]
  app --> auth["auth\nrutas, sesión, login/registro"]
  app --> products["products\nrutas, validación, cursor"]
  app --> users["users\ncuentas, roles"]
  app --> health["health\nliveness/readiness"]
  auth --> middleware["authenticate / requireRole"]
  products --> middleware
  users --> middleware
  auth --> services["Servicios"]
  products --> services
  users --> services
  services --> repos["Repositorios"]
  repos --> pg[("PostgreSQL")]
  app -.-> obs["Observabilidad y error handler"]
```

Cada módulo separa `routes`, `handler`, `service`, `repository` y esquemas/tipos según aplique. `app.ts` compone los módulos y middleware compartidos.

## Interfaces HTTP

Todas las rutas de negocio usan prefijo `/api`.

| Recurso | Rutas | Acceso |
|---|---|---|
| Sesión | `POST /auth/login`, `POST /auth/register`, `GET /auth/session`, `POST /auth/logout` | Login/registro públicos; sesión autenticada |
| Productos | `GET /products`, `GET /products/:id`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` | Admin y colaborador; eliminar solo admin |
| Usuarios | `GET /users`, `POST /users`, `PATCH /users/:id/role` | Solo admin |
| Salud | `GET /livez`, `GET /readyz`, `GET /healthz` | Público |

El detalle de parámetros, validaciones y respuestas está en el OpenAPI y en [README del backend](../../backend/README.md#api).

## Seguridad y confiabilidad

- `authenticate` acepta cookie HttpOnly o Bearer JWT, valida token y vuelve a cargar usuario/rol desde PostgreSQL; `requireRole` aplica permisos por ruta.
- Contraseñas se almacenan como hashes Argon2id. Los tokens de sesión duran una hora por configuración predeterminada.
- Rate limit global por IP y límite de login por email se mantienen en memoria por instancia.
- Las cinco rutas autenticadas de escritura de productos requieren clave UUID de idempotencia; la clave se asocia al usuario y a una huella de método, URL y cuerpo. Reutilizarla con otra solicitud da `409`.
- Errores de API siguen `{ error, requestId }`; los fallos no esperados se reportan y responden sin exponer detalles internos.

## Integraciones y operación

PostgreSQL se accede mediante `pg.Pool`; migraciones SQL están en `backend/migrations`. New Relic es opcional. `/livez` no depende de la base; `/readyz` sí. Consulta [arquitectura](../architecture/README.md#6-vista-de-ejecución) y [flujos](../flows/README.md).
