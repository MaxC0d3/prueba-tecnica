# Design

## Context

Consulta `proposal.md` para la motivación y `specs/admin-storefront/spec.md` para el contrato observable. `frontend` es una plantilla Vite con React 19 y TypeScript, sin router ni librerías de formularios adicionales. El backend autentica con `POST /api/auth/login` (devuelve `{ accessToken, role }`), exige `Authorization: Bearer <JWT>`, verifica identidad y rol en PostgreSQL, y valida entradas con Zod antes de usar consultas parametrizadas. `GET /api/products` responde `{ items, nextCursor }` y acepta `quantity`, `limit` (máximo 100) y `cursor`. `GET /api/users` está protegido para administradores y devuelve solo campos de perfil.

## Goals / Non-Goals

**Goals:**
- Integrar el frontend con los contratos de autenticación y productos.
- Devolver el rol autenticado desde login sin alterar los claims existentes del JWT.
- Habilitar administración de roles con una ruta protegida del backend para listar usuarios.
- Mantener autorización efectiva en la API; ocultar acciones en UI mejora el flujo, pero no sustituye la autorización del servidor.

**Non-Goals:**
- Cambiar el esquema de datos, estrategia Argon2id o semántica JWT existentes.
- Implementar búsqueda, ordenamiento u operaciones masivas no solicitadas.
- Tratar la validación del navegador como defensa contra SQL injection.

## Decisions

- **Devolver el rol junto con el token y usar una cookie `Secure` legible por JavaScript.** `POST /api/auth/login` responde `{ accessToken, role }`, donde el rol se obtiene del usuario autenticado en la base de datos. Las llamadas protegidas siguen usando la cabecera Bearer; la interfaz guarda solo el token en una cookie `Secure` y usa el rol de la respuesta para mostrar controles. El JWT conserva sus claims actuales. Configurar `HttpOnly` impediría leer el token sin cambiar el contrato del backend. En despliegue la aplicación debe servirse por HTTPS.
- **Dejar que la API sea la autoridad de acceso.** La interfaz deriva los controles disponibles del rol autenticado y protege navegación, pero cada operación sigue enviando JWT para que los middleware y permisos existentes la validen. El backend ya impide eliminar como colaborador y restringe gestión de usuarios a admin.
- **Extender el backend con `GET /api/users` para completar el flujo administrativo.** El listado devuelve solo campos de perfil (id, name, email, role, created_at, updated_at), nunca password o hash, y queda limitado a admin. Reutiliza el middleware de autenticación y autorización actual. La protección contra degradar al último admin de `PATCH /api/users/:id/role` se mantiene.
- **Mantener la paginación asociada al filtro.** Cada petición conserva `quantity` junto al `cursor`; al cambiar el filtro se descarta el cursor anterior y se inicia la primera página. Se respeta el máximo de 100 elementos de la API.
- **Separar responsabilidades con una jerarquía Atomic Design pequeña.** Los elementos compartidos viven en átomos y moléculas; las vistas de productos y usuarios son organismos compuestos por páginas. La sesión, el cliente HTTP y las operaciones de cada dominio quedan en módulos propios. Se deriva la navegación y la presentación de los datos existentes, y el filtro solo dispara una consulta al aplicarlo.
- **Validar en cliente para dar feedback y mantener el servidor como frontera de confianza.** Se validan tipos y rangos antes de enviar; los valores se envían como datos JSON y se muestran como texto React, sin insertar HTML. El backend conserva Zod y SQL parametrizado.
- **No añadir dependencias.** La plantilla solo necesita sus dependencias instaladas: componentes React y estilos existentes; el uso de vistas puede seguir el mecanismo mínimo compatible con la estructura actual.

## Risks / Trade-offs

- [El JWT en cookie legible por JavaScript puede extraerse si se introduce una vulnerabilidad XSS] → Usar `Secure`, `SameSite=Strict`, tiempo de expiración alineado con el JWT, limpiar en logout, no insertar HTML crudo y conservar codificación contextual de React. Migrar a `HttpOnly` requiere que el backend emita y acepte cookies de sesión; queda fuera del contrato actual.
- [La bandera `Secure` impide persistir cookies en contextos sin HTTPS] → Usar HTTPS en entornos desplegados y documentar el requisito para desarrollo integrado.
- [El nuevo listado de usuarios amplía la API] → Exigir rol admin, seleccionar explícitamente campos no sensibles y cubrir el límite de acceso en integración.
- [El control de roles mostrado puede quedar desactualizado] → Tratar respuestas 401/403 como autoridad y refrescar el listado tras cambios.

## Migration Plan

1. Añadir `GET /api/users` con autorización admin y respuesta sin datos de contraseña.
2. Configurar la URL de API y desplegar el backend antes o junto con el frontend; servir el frontend por HTTPS.
3. Construir y desplegar el frontend React. Si se revierte, el backend puede conservar el endpoint sin afectar clientes anteriores.

## Open Questions

Ninguna para definir el contrato. La URL concreta de API se resolverá con la configuración disponible del entorno al implementar.
