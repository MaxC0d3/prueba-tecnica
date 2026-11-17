# Proposal

## Why

El backend está vacío y no ofrece una API para administrar productos ni proteger operaciones según la identidad y el rol de quien las solicita. Esta propuesta establece una API REST con persistencia PostgreSQL y autenticación JWT para que la aplicación pueda gestionar el catálogo con permisos claros y validación consistente.

## What Changes

- Añadir una API REST en TypeScript y Express, organizada en handlers, middleware, servicios y repositorios.
- Añadir persistencia PostgreSQL para productos y usuarios, con inicialización local mediante Docker.
- Permitir listar productos con cursor y filtro por `quantity`, además de crear, actualizar y eliminar productos.
- Validar en los handlers los parámetros y cuerpos de solicitud de acuerdo con el contrato de la API.
- Añadir login que emite JWT y almacenamiento de contraseñas con Argon2id y salt aleatorio.
- Proteger las rutas con autenticación y RBAC: administrador con lectura, creación, actualización y eliminación de productos; colaborador con lectura, creación y actualización.
- Restringir al administrador los endpoints de administración de usuarios y roles: aprovisionar usuarios y modificar el rol de una cuenta existente entre `admin` y `collaborator`.
- Validar que la identidad (email) del token corresponda al usuario autenticado al acceder a recursos protegidos, sin aceptar identidad suministrada por el cliente para autorizar operaciones.
- Limitar las solicitudes de toda la API por IP y los intentos de login por email normalizado, con respuesta HTTP 429 al superar cada umbral.

## Capabilities

### New Capabilities

- `product-catalog`: Consulta paginada y filtrada de productos, validación de datos y operaciones de creación, actualización y eliminación sujetas a permisos.
- `user-authentication`: Login, emisión y validación de JWT, y almacenamiento seguro de credenciales.
- `role-access-control`: Permisos por rol para productos y acceso exclusivo de administrador a la administración de usuarios y roles.
- `api-rate-limiting`: Control de frecuencia global y protección adicional del inicio de sesión.

### Modified Capabilities

Ninguna. El proyecto no contiene especificaciones existentes.

## Impact

- Código nuevo bajo `src/` para configuración Express, rutas, handlers, middleware, servicios y repositorios.
- Esquema y migración inicial de PostgreSQL para `products` y `users`; configuración Docker Compose para desarrollo local.
- Contrato REST para login, administración de usuarios y operaciones de productos.
- Dependencias de ejecución y desarrollo para Express, PostgreSQL, TypeScript, JWT y Argon2id.
- No hay clientes ni endpoints existentes en este directorio que requieran compatibilidad.
