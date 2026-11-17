# Design

## Context

El directorio solo contiene un `package.json` inicial con pnpm; no hay código, base de datos ni contrato previo que preservar. Los requisitos funcionales están en `specs/`; este documento fija las decisiones técnicas para implementarlos.

## Goals / Non-Goals

**Goals:**

- Mantener los límites handler, middleware, service y repository sin añadir capas adicionales.
- Usar la base de datos como fuente actual de identidad y rol en cada solicitud protegida.
- Habilitar una instalación local repetible que no requiera credenciales predeterminadas en el código.

**Non-Goals:**

- Registro público, refresh tokens o cierre de sesión con revocación.
- Servir o transformar archivos de imagen; la API recibe base64 y persiste sus bytes.
- Borrado lógico cambios de productos.

## Decisions

- **Estructura de aplicación:** TypeScript con Express; rutas conectan handlers, los handlers validan y traducen HTTP, servicios aplican reglas de negocio y repositorios ejecutan SQL parametrizado con `pg`. Validar en el handler con esquemas Zod para mantener una sola definición de los límites de entrada.
- **Persistencia:** PostgreSQL en Docker Compose y migración SQL versionada. `products.id` será UUID; `products.price` será `NUMERIC`, `image` será `BYTEA` con entrada base64 decodificada en el handler. `users.email` será clave primaria y `id` UUID único; `role` tendrá restricción a `admin` y `collaborator`. Las marcas de tiempo se guardarán en UTC. No imponer unicidad a SKU porque el contrato no la exige.
- **Rutas:** `POST /api/auth/login`; `GET/POST /api/products`; `PATCH/DELETE /api/products/:id`; `POST /api/users` para aprovisionar cuentas; `PATCH /api/users/:id/role` para cambiar el rol de una cuenta. Las rutas de administración de usuarios requieren JWT y rol admin; no añadir un endpoint para listar usuarios sin requisito.
- **Identidad y autorización:** JWT firmado con secreto configurado por entorno, con email y expiración de una hora. No usar el rol del token como autoridad: el middleware busca la cuenta por email en cada solicitud y usa su rol actual. Cuenta inexistente, token inválido o expirado devuelve 401; rol sin permiso devuelve 403. Esto permite que cambios de rol surtan efecto sin esperar la expiración del token.
- **Integridad de roles:** El cambio de rol se ejecuta en una transacción y no permite degradar al último administrador; el cambio se hace efectivo inmediatamente porque las solicitudes consultan el rol actual en PostgreSQL.
- **Credenciales:** Argon2id con salt aleatorio almacenado por usuario según el esquema solicitado; la contraseña en claro nunca se persiste ni se devuelve. El login usa una respuesta genérica para email inexistente y contraseña incorrecta. El primer administrador se aprovisiona mediante un comando de seed idempotente que requiere email y contraseña por variables de entorno; nunca hay credenciales fijas.
- **Cursor:** ordenar por `(created_at, id)` ascendente para una secuencia determinista. El cursor base64url contiene la última marca de tiempo e ID y el filtro de cantidad activo; rechazar formato inválido o cursor incompatible con el filtro. Usar límite por defecto 20 y máximo 100. Índices sobre `(created_at, id)` y `(quantity, created_at, id)` soportan las consultas.
- **Errores HTTP:** 400 para parámetros/cuerpos inválidos, 401 para autenticación ausente o inválida, 403 para autorización insuficiente, 404 para UUID de producto inexistente, 409 para email duplicado y 500 para fallos inesperados sin exponer SQL, secretos ni trazas al cliente.
- **Control de frecuencia:** Usar `express-rate-limit` con un límite global de 20 solicitudes cada cinco segundos por IP antes del parser JSON. Aplicar en la ruta de login un segundo límite de cinco intentos por minuto, usando el email válido recortado y en minúsculas como clave y la IP como respaldo si falta o es inválido. Ambos responden 429 en el formato de error existente y emiten `Retry-After`. El almacén en memoria es por proceso; un despliegue con varias instancias requerirá un almacén compartido para límites uniformes.

## Risks / Trade-offs

- [El secreto JWT o credenciales de bootstrap pueden filtrarse] → Leerlos solo desde el entorno, no versionarlos y fallar al iniciar si falta el secreto JWT.
- [La búsqueda de cuenta en cada solicitud añade una consulta] → Mantiene revocación efectiva de permisos; mantener la consulta indexada por `email`.
- [Base64 aumenta el tamaño de la imagen en tránsito] → Limitar el tamaño del cuerpo HTTP y rechazar imágenes mayores al límite definido en configuración; no guardar base64 textual en PostgreSQL.
- [Los cursores dependen del orden temporal de inserción] → Incluir el UUID como desempate y validar todos los componentes antes de consultar.

## Migration Plan

1. Añadir Docker Compose con volumen persistente PostgreSQL, configuración por entorno y migración inicial.
2. Ejecutar la migración antes de iniciar la API y crear el primer administrador con el comando de seed.
3. Iniciar la API y verificar health check, login, lectura paginada y autorización por rol.
4. Para rollback, detener la API y volver al artefacto anterior. Conservar el volumen y no ejecutar `DROP`; la base parte vacía y no requiere migración destructiva.

