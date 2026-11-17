# Proposal

## Why

El frontend actual es únicamente la plantilla de React/Vite, por lo que el inventario no se puede operar desde una interfaz. Se necesita una aplicación protegida por sesión para que administradores y colaboradores gestionen productos y los administradores gestionen roles, respetando el contrato existente del backend.

## What Changes

- Reemplazar la pantalla de plantilla por inicio de sesión y vistas protegidas de productos.
- Incorporar listado con paginación por cursor y filtro por cantidad, además de formularios para crear y actualizar productos y acciones de eliminación solo para administradores.
- Añadir una vista administrativa para crear usuarios y cambiar sus roles; requiere un endpoint administrativo de listado de usuarios, ya que el backend actual no expone uno.
- Guardar el JWT en una cookie `Secure` y enviar el token como `Authorization: Bearer` en llamadas protegidas, según el contrato actual de autenticación.
- Incluir el rol autenticado en la respuesta de login para que la interfaz oculte acciones administrativas sin consultar el listado de usuarios.
- Validar y normalizar entradas en la interfaz para reducir contenido inseguro; el backend mantiene la validación autoritativa y consultas parametrizadas.

## Capabilities

### New Capabilities
- `admin-storefront`: inicio de sesión, sesión JWT, control de acceso por rol, gestión de productos y administración de usuarios desde el frontend React.

### Modified Capabilities

Ninguna. La raíz OpenSpec no contiene especificaciones de capacidades existentes.

## Impact

- Frontend Vite/React en `frontend/src` y configuración de integración con la API.
- Endpoints existentes del backend: `POST /api/auth/login`, `GET/POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id`, `POST /api/users` y `PATCH /api/users/:id/role`.
- Requiere añadir `GET /api/users` protegido para administrador para que la interfaz pueda mostrar usuarios antes de cambiar roles.
- El backend actualmente devuelve el JWT en JSON y exige `Authorization: Bearer`; el frontend guardará ese valor en una cookie `Secure` accesible al cliente para construir la cabecera. La cookie requiere HTTPS en despliegue.
