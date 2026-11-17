# Tasks

## 1. Base del servicio

- [ ] 1.1 Configurar ESLint y Husky con un hook pre-commit que ejecute el script `pnpm lint`; verificar que el lint pasa y que un commit con errores de lint queda bloqueado.
- [ ] 1.2 Configurar TypeScript, Express, scripts pnpm y estructura de handlers, middleware, servicios y repositorios; verificar con `pnpm install` y `pnpm exec tsc --noEmit`.
- [ ] 1.3 Añadir configuración por entorno, endpoint de health check y `.env.example` sin secretos; verificar que la API inicia y el health check responde HTTP 200 con configuración local.

## 2. PostgreSQL y usuarios

- [ ] 2.1 Añadir Docker Compose, migración SQL de `products` y `users`, restricciones e índices del diseño; verificar `docker compose config` y ejecutar la migración contra PostgreSQL limpio.
- [ ] 2.2 Implementar repositorios PostgreSQL y seed idempotente del primer administrador usando Argon2id; verificar que el seed crea una cuenta, que repetirlo no la duplica y que no persiste la contraseña en claro.
- [ ] 2.3 Documentar arranque de PostgreSQL, migración y seed en README; verificar que los comandos documentados funcionan desde un volumen vacío.

## 3. Login y control de acceso

- [ ] 3.1 Implementar login, hashing y verificación Argon2id, emisión JWT y validación de token; verificar credenciales válidas, inválidas, token expirado y que las respuestas no revelan secretos.
- [ ] 3.2 Implementar middleware que resuelve email y rol actuales desde la cuenta persistida y aplica RBAC; verificar 401 para identidad ausente o desconocida, 403 para rol sin permiso y rechazo de identidad suministrada por el cliente.
- [ ] 3.3 Añadir `POST /api/users` restringido a admin con validación de email y rol; verificar creación HTTP 201 sin secretos, rechazo HTTP 403 para collaborator, HTTP 400 para datos inválidos y HTTP 409 para email duplicado.
- [ ] 3.4 Añadir `PATCH /api/users/:id/role` restringido a admin; verificar cambio efectivo del rol, HTTP 403 para collaborator, HTTP 400 para UUID o rol inválido, HTTP 404 para cuenta inexistente y HTTP 409 al intentar degradar al último admin.
- [ ] 3.5 Documentar login, aprovisionamiento y modificación de roles, autenticación, permisos y límites de frecuencia en el contrato HTTP; verificar que rutas, cuerpos, respuestas y errores coincidan con los handlers.
- [ ] 3.6 Aplicar con una librería límites de 20 solicitudes por cinco segundos por IP en toda la API y cinco intentos por minuto por email normalizado en login; verificar HTTP 429 y `Retry-After` en los intentos 21 y 6, y el respaldo por IP cuando falta email.

## 4. Catálogo de productos

- [ ] 4.1 Implementar creación y actualización parcial de productos con validación de campos y base64; verificar HTTP 201/200, valores inválidos HTTP 400 y que los errores no cambien registros existentes.
- [ ] 4.2 Implementar lectura por UUID y eliminación protegida; verificar HTTP 404 para UUID inexistente, HTTP 204 al eliminar y HTTP 403 cuando collaborator intenta borrar.
- [ ] 4.3 Implementar listado por cursor y filtro exacto de cantidad, con orden estable y límites 20/100; verificar avance sin duplicados, filtro, cursor inválido y cursor incompatible con filtro.
- [ ] 4.4 Documentar los endpoints de productos, campos, paginación y errores; verificar que el contrato publicado coincide con las respuestas implementadas.

## 5. Integración

- [ ] 5.1 Verificar el flujo completo con PostgreSQL en Docker: seed admin, login, alta de collaborator, CRUD permitido por cada rol y paginación; confirmar que pasan las pruebas de integración.
- [ ] 5.2 Verificar la ejecución desde cero con los comandos del README y `pnpm` (migración, seed, arranque y health check); confirmar que no se requieren secretos versionados.
