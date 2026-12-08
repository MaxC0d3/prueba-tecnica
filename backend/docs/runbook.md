# Runbook del backend

Procedimientos para levantar, comprobar y diagnosticar la API de productos en desarrollo local.

## Requisitos

- Node.js, pnpm y Docker Compose.
- Puerto `5432` libre para PostgreSQL y puerto `3000` libre para la API.
- Un `JWT_SECRET` aleatorio de al menos 32 caracteres.

Los valores de PostgreSQL incluidos en `docker-compose.yml` (`cemaco/cemaco`) son solo para desarrollo local. No los reutilices en ambientes compartidos o productivos.

## Arranque inicial

Desde la carpeta `backend`:

```sh
pnpm install
cp .env.example .env
```

Reemplaza `JWT_SECRET` en `.env` por un secreto local. Inicia PostgreSQL, aplica las migraciones y crea el primer administrador:

```sh
docker compose up -d postgres
docker compose ps
pnpm db:migrate
BOOTSTRAP_ADMIN_NAME='Administrador' \
BOOTSTRAP_ADMIN_EMAIL='admin@example.com' \
BOOTSTRAP_ADMIN_PASSWORD='elige-una-contraseña-larga' \
pnpm db:seed-admin
```

El seed es idempotente para el email existente; no guarda la contraseña en texto claro. Evita escribir contraseñas reales en archivos versionados o en comandos compartidos.

Inicia el backend:

```sh
pnpm dev
```

La API queda en `http://localhost:3000`. Para detenerla usa `Ctrl+C`; detén PostgreSQL cuando ya no lo necesites con `docker compose stop postgres`.

## Comprobación de salud

```sh
curl -i http://localhost:3000/healthz
```

HTTP `200` con `{"status":"ok"}` indica que la API puede consultar PostgreSQL. HTTP `503` indica que la API está arriba, pero no alcanza la base de datos.

## Login y roles

Inicia sesión y guarda la cookie HttpOnly en un archivo local:

```sh
curl -fsS -c /tmp/cemaco-cookies.txt http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@example.com","password":"elige-una-contraseña-larga"}'
```

Usa la cookie en las rutas protegidas:

```sh
curl -b /tmp/cemaco-cookies.txt http://localhost:3000/api/products
```

Las sesiones duran una hora. El backend consulta la cuenta y el rol actual en PostgreSQL en cada solicitud.
Se permiten 20 solicitudes cada 5 segundos por IP en toda la API y 5 intentos de login por minuto por email normalizado. HTTP `429` incluye `Retry-After`; espera ese tiempo antes de reintentar. Los contadores están en memoria por proceso y, al ejecutar varias réplicas, requieren un almacén compartido para aplicar un límite conjunto.

| Operación | Admin | Collaborator |
|---|---:|---:|
| Leer, crear y actualizar productos | Sí | Sí |
| Eliminar productos | Sí | No |
| Crear usuarios (`POST /api/users`) | Sí | No |
| Cambiar roles (`PATCH /api/users/:id/role`) | Sí | No |

Para crear un colaborador, `POST /api/users` recibe `name`, `email`, `password` y `role: "collaborator"`. Para cambiar un rol, `PATCH /api/users/:id/role` recibe `{ "role": "admin" }` o `{ "role": "collaborator" }`. La API no permite degradar al último administrador.

## Operar el catálogo

Lista productos (cursor y filtro por cantidad son opcionales):

```sh
curl -fsS -b /tmp/cemaco-cookies.txt \
  'http://localhost:3000/api/products?quantity=12&limit=20'
```

Continúa la paginación pasando el valor `nextCursor` de la respuesta como `cursor`, junto con el mismo filtro `quantity`. `limit` acepta de 1 a 100; el valor predeterminado es 20. La respuesta contiene `items` y `nextCursor`, que es `null` al llegar al final.

Para crear un producto usa `POST /api/products`; para leer uno, `GET /api/products/:id`; para actualizar campos, `PATCH /api/products/:id`; y para eliminar, `DELETE /api/products/:id`. Envían JSON. `image`, cuando está presente, debe ser una cadena base64. Los errores tienen formato `{ "error": "..." }`.

## Migraciones y datos

`pnpm db:migrate` aplica los archivos SQL de `migrations/` en orden y registra los aplicados en `schema_migrations`. Ejecuta las migraciones antes de iniciar la API después de una actualización que añada una migración.

PostgreSQL guarda sus datos en el volumen `postgres-data`. `docker compose stop postgres` conserva esos datos; no ejecutes `docker compose down -v` salvo que quieras eliminar permanentemente la base local. Antes de una operación destructiva, confirma el entorno y conserva un respaldo adecuado.

## Pruebas y calidad

```sh
pnpm build
pnpm lint
pnpm test
```

Sin `TEST_DATABASE_URL`, la prueba de integración se omite y corren las pruebas unitarias. Para integración usa una base desechable: la prueba trunca las tablas `products` y `users`.

```sh
docker compose exec postgres createdb -U cemaco cemaco_test
DATABASE_URL='postgres://cemaco:cemaco@localhost:5432/cemaco_test' pnpm db:migrate
TEST_DATABASE_URL='postgres://cemaco:cemaco@localhost:5432/cemaco_test' pnpm test
```

No apuntes `TEST_DATABASE_URL` a una base con datos que quieras conservar. Husky ejecuta `pnpm lint` antes de cada commit.

## Diagnóstico rápido

| Síntoma | Comprobación y acción |
|---|---|
| `healthz` responde `503` | Ejecuta `docker compose ps`; revisa que el contenedor esté saludable y que `DATABASE_URL` coincida con las credenciales y el puerto del Compose local. |
| La API no inicia por configuración | Revisa que `.env` exista, que `JWT_SECRET` tenga al menos 32 caracteres y no sea el valor de ejemplo, que `DATABASE_URL` esté definida en producción y que `PORT` esté libre. |
| Login responde `401` | Comprueba el email y la contraseña; si es el primer arranque, confirma que `pnpm db:seed-admin` terminó correctamente. La respuesta no distingue cuál credencial falló. |
| Una ruta responde `401` | Inicia sesión de nuevo para renovar la cookie HttpOnly de sesión. |
| Una ruta responde `403` | El rol actual de la cuenta no tiene permiso para esa operación; los colaboradores no pueden eliminar productos ni administrar usuarios o roles. |
| Una ruta responde `400` | Revisa el JSON, UUID, tipos, rango de `quantity`, codificación base64 y cursor. Si cambiaste el filtro `quantity`, solicita una página nueva sin reutilizar el cursor anterior. |
| Una ruta responde `409` al cambiar roles | No se puede degradar al único usuario administrador. Promueve primero otra cuenta con rol admin. |
| Una ruta responde `429` | Espera el tiempo indicado en `Retry-After`; revisa si se superó el límite global por IP o el límite de login por email. |

Para diagnóstico del servicio consulta la salida del proceso `pnpm dev` y los logs del contenedor con `docker compose logs postgres`. La API devuelve errores internos genéricos y no expone SQL al cliente.
