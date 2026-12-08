# API de productos Cemaco

API REST en TypeScript, Express y PostgreSQL. La aplicación valida las entradas en los handlers; los servicios y repositorios separan reglas de negocio y acceso a datos.

Para procedimientos operativos y diagnóstico, consulta el [runbook](docs/runbook.md).

Las rutas se agrupan por módulo en `src/modules/`; cada módulo separa `*.routes.ts`, `*.handler.ts`, `*.service.ts`, `*.repository.ts` y sus esquemas. `src/middleware/` contiene autenticación y autorización compartidas.

## Requisitos y arranque local

Requiere Node.js 22 LTS (`.nvmrc`, mínimo 22.16 por New Relic), pnpm y Docker Compose.

```sh
pnpm install
cp .env.example .env
```

Edita `.env` y asigna a `JWT_SECRET` un secreto aleatorio de al menos 32 caracteres (`openssl rand -base64 48`); el arranque rechaza el valor de ejemplo. En producción, `DATABASE_URL` es obligatoria y no usa el valor local por defecto. `NODE_ENV` es obligatorio (`development`, `test` o `production`); el arranque falla si falta. `JWT_EXPIRES_IN` acepta `s`, `m` o `h` con un máximo de `12h`. Las credenciales en `docker-compose.yml` son solo para desarrollo local.

```sh
docker compose up -d postgres
pnpm db:migrate
```

Crea el administrador inicial una sola vez. El comando es idempotente y lee la contraseña del entorno, no de argumentos:

```sh
BOOTSTRAP_ADMIN_NAME='Admin' BOOTSTRAP_ADMIN_EMAIL='admin@example.com' BOOTSTRAP_ADMIN_PASSWORD='Una-contraseña-larga1' pnpm db:seed-admin
```

Después inicia la API:

```sh
pnpm dev
```

Antes de escuchar HTTP, el servidor valida el entorno y comprueba PostgreSQL con `SELECT 1`; ambos son críticos y detienen el arranque si fallan. New Relic es opcional. Cada comprobación registra estado y duración, y `server_started` se emite solo después de escuchar. `GET /livez` comprueba que el proceso HTTP está activo sin depender de PostgreSQL. `GET /readyz` comprueba la conexión a PostgreSQL y responde `503` cuando no está disponible; `/healthz` conserva ese mismo comportamiento por compatibilidad. El tiempo máximo de conexión y de comprobación del pool se configura con `DATABASE_CONNECTION_TIMEOUT_MS` (5 segundos por defecto). `pnpm build`, `pnpm lint` y `pnpm test` ejecutan compilación, lint y pruebas. Husky ejecuta `pnpm lint` antes de cada commit.

## Observabilidad

El agente de New Relic se precarga en `pnpm dev` y `pnpm start` antes de Express y PostgreSQL. Configura `NEW_RELIC_LICENSE_KEY` en el entorno para enviar trazas distribuidas, spans de HTTP/SQL, métricas APM, errores y logs. `SERVICE_NAME` identifica la aplicación en New Relic y en cada log; `NODE_ENV` define `serviceEnvironment`. `OBSERVABILITY_LOGGING_FORMAT` controla la salida local de los logs de la aplicación: `json` (predeterminado) o `console` (campos legibles en una línea). New Relic recibe el mismo evento estructurado en ambos casos; sin licencia, los logs siguen saliendo por stdout. El agente envía los logs mediante `recordLogEvent`; stdout queda disponible para recolección externa, por lo que evita reenviarlo a New Relic desde otra tubería para no duplicarlos.

`SLOW_QUERY_THRESHOLD=100ms` habilita las muestras de consultas SQL lentas de New Relic a partir de 100 ms. El umbral acepta un número positivo de milisegundos con sufijo `ms`; el SQL se registra ofuscado según la configuración predeterminada del agente.

Cada respuesta incluye `x-request-id` con un UUID generado por el servidor. Los errores incluyen el mismo valor en `requestId`, por ejemplo `{ "error": "recurso no encontrado", "requestId": "..." }`. Los logs por solicitud registran método, ruta de Express sin parámetros concretos ni query, código HTTP, duración, IP, user-agent y, tras autenticar, ID y rol del usuario. El ID de traza y span se añaden cuando New Relic los proporciona. El agente recibe `requestId`, servicio, entorno, IP, user-agent e identidad autenticada como atributos de la transacción. No se registran cuerpos, tokens, correos ni parámetros de consulta. `req.ip` usa la conexión directa; si la API queda detrás de un proxy, configura `trust proxy` solo para los proxies de confianza.

Los AggregateError de conexiones fallidas conservan la excepción original y sus errores anidados. Si el error compuesto no tiene mensaje, el reporte a New Relic añade un resumen acotado de códigos de error de red (por ejemplo `ECONNREFUSED` o `ETIMEDOUT`), sin copiar mensajes arbitrarios, credenciales o datos de la solicitud.

### Consultas y alertas de New Relic

Estas consultas NRQL permiten detectar fallos de readiness, errores de conexión y degradación de la API. Ajusta `appName` al nombre configurado en `SERVICE_NAME`:

```sql
FROM Transaction SELECT count(*) WHERE appName = 'cemaco-products-api' AND request.uri IN ('/readyz', '/healthz') AND httpResponseCode = 503 TIMESERIES 1 minute
```

```sql
FROM TransactionError SELECT count(*) WHERE appName = 'cemaco-products-api' AND (error.message LIKE '%ECONNREFUSED%' OR error.message LIKE '%ETIMEDOUT%' OR error.message LIKE '%ECONNRESET%') TIMESERIES 1 minute
```

```sql
FROM Transaction SELECT count(*) WHERE appName = 'cemaco-products-api' AND httpResponseCode >= 500 AND request.uri NOT IN ('/readyz', '/healthz') TIMESERIES 1 minute
```

```sql
FROM Transaction SELECT percentile(duration, 95) WHERE appName = 'cemaco-products-api' AND request.uri LIKE '/api/%' TIMESERIES 5 minutes
```

Recomendación de alertas: crear condiciones NRQL que avisen cuando readiness devuelve uno o más `503` durante varios minutos, cuando aparecen errores de conexión PostgreSQL (`ECONNREFUSED`, `ETIMEDOUT` o `ECONNRESET`), y cuando las rutas `/api/` superan el umbral acordado de errores HTTP 5xx o latencia p95. Usa una ventana de evaluación y duración que evite alertar por fallos aislados. La liveness puede usarse en la orquestación para reiniciar un proceso que no responde; readiness debe retirar temporalmente del tráfico una instancia sin base de datos.

## API

El contrato OpenAPI está disponible en `GET /openapi.json` y la interfaz Swagger UI en `/api/docs`. Swagger UI carga ese mismo contrato y permite autorizar solicitudes con la cookie de sesión obtenida en login o registro.

Los endpoints protegidos aceptan la cookie de sesión HttpOnly (SameSite=Strict; Secure en producción) o un JWT Bearer. Login y registro establecen la cookie y responden solo con email y rol; `GET /api/auth/session` restaura la sesión y `POST /api/auth/logout` revoca el JWT actual y elimina la cookie. Cada token incluye un `jti` único, y PostgreSQL guarda solo ese identificador hasta que expire. Cada solicitud protegida valida firma, algoritmo, emisor, audiencia y expiración, y carga el rol y estado actuales del usuario desde PostgreSQL. Los usuarios inactivos no pueden iniciar sesión ni usar sesiones existentes. El administrador puede leer, crear, actualizar y eliminar productos; el colaborador puede leer, crear y actualizar.

Las cinco rutas autenticadas de escritura requieren `Idempotency-Key: <UUID>`. Genera una clave nueva por operación lógica y reutilízala en sus reintentos. Durante 24 horas, la misma clave del mismo usuario y la misma petición devuelve el estado y cuerpo originales sin repetir la escritura; reutilizarla con otro método, ruta o cuerpo devuelve `409`. La escritura y su recibo se confirman en una sola transacción. Los recibos vencidos de claves reutilizadas se eliminan automáticamente; programa `DELETE FROM idempotency_receipts WHERE expires_at < NOW()` periódicamente para depurar el resto.

La API limita cada IP a 20 solicitudes cada 5 segundos y cada email normalizado a 5 intentos de login por minuto. Al superar el límite responde HTTP `429` con `Retry-After`. Los contadores viven en la memoria de cada proceso.

| Método | Ruta | Permiso | Resultado |
|---|---|---|---|
| POST | `/api/auth/login` | Público | Cookie de sesión, email y rol |
| POST | `/api/auth/register` | Público | Cliente, cookie de sesión, email y rol (201) |
| GET | `/api/products?quantity=12&limit=20&cursor=...` | Admin, collaborator | Página de productos |
| GET | `/api/products/:id` | Admin, collaborator | Producto |
| POST | `/api/products` | Admin, collaborator | Producto creado (201) |
| PATCH | `/api/products/:id` | Admin, collaborator | Producto actualizado |
| DELETE | `/api/products/:id` | Admin | Sin cuerpo (204) |
| POST | `/api/users` | Admin | Usuario creado (201) |
| GET | `/api/users` | Admin | Lista de usuarios |
| PATCH | `/api/users/:id/role` | Admin | Rol actualizado |

El listado se ordena por `created_at, id`; `quantity` filtra por igualdad. El límite predeterminado es 20 y el máximo 100. La respuesta contiene `items` y `nextCursor`, que será `null` en la última página. Reutiliza el cursor con el mismo filtro.

Los productos requieren `name` (1–250 caracteres), `description`, `price` (número no negativo), `quantity` (entero no negativo) y `sku` (entero). `image` es opcional y se envía como base64. En actualizaciones parciales se envía al menos un campo.

El login recibe `{ "email": "admin@example.com", "password": "..." }`, establece la cookie HttpOnly `__Host-cemaco_session` (`cemaco_session` sin `Secure` solo con `NODE_ENV=development`) y responde `{ "email": "admin@example.com", "role": "admin" }`. Para crear un usuario envía `{ "name": "Colaborador", "email": "colaborador@example.com", "password": "Una-contraseña-larga1", "role": "collaborator" }`. La contraseña debe tener de 12 a 256 caracteres e incluir minúscula, mayúscula, número y símbolo, igual que en el registro y en `db:seed-admin`. Para cambiar el rol envía `{ "role": "admin" }` o `{ "role": "collaborator" }` a `/api/users/:id/role`; el sistema no permite degradar al último administrador.

Los errores usan `{ "error": "...", "requestId": "..." }`: `400` para entradas inválidas, `401` para autenticación fallida, `403` para permisos insuficientes, `404` para recursos inexistentes, `409` para conflictos como email duplicado o último administrador y `429` para límites de solicitudes.

## Seguridad

- Helmet añade HSTS, `X-Content-Type-Options`, CSP, `frame-ancestors`, `Referrer-Policy` y el resto de sus encabezados predeterminados.
- `/openapi.json` y `/api/docs` no se publican con `NODE_ENV=production`.
- No hay middleware CORS: el navegador bloquea lecturas cross-origin. Junto con la cookie `SameSite=Strict` y cuerpos JSON, esto mitiga CSRF. Sirve el frontend en el mismo sitio que la API.
- Los JWT incluyen y verifican `iss=cemaco-products-api` y `aud=cemaco-session`.
- Los JWT revocados se guardan por `jti` en PostgreSQL; sus registros vencidos se eliminan junto con los recibos de idempotencia durante la limpieza horaria.
- Los recibos de idempotencia caducados se purgan al arrancar y cada hora.
- Riesgo aceptado: `POST /api/auth/register` responde `409` si el email ya existe, lo que permite enumerar cuentas. Mitigación actual: 5 registros por hora por IP. Eliminarlo exige verificación por email, que la API no tiene.

## Pruebas de integración

Las pruebas unitarias corren con `pnpm test`. Para probar la API contra PostgreSQL, crea una base aislada `cemaco_test` y ejecuta las migraciones contra ella:

```sh
docker compose exec postgres createdb -U cemaco cemaco_test
DATABASE_URL='postgres://cemaco:cemaco@localhost:5432/cemaco_test' pnpm db:migrate
TEST_DATABASE_URL='postgres://cemaco:cemaco@localhost:5432/cemaco_test' JWT_SECRET='test-secret-change-this-to-at-least-32-chars' pnpm test
```

La suite de integración limpia las tablas de esa base. No apuntes `TEST_DATABASE_URL` a datos que quieras conservar.
