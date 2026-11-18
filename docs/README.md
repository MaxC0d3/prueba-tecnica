# Documentación de arquitectura

Documentación HLD de la aplicación de inventario y administración de Cemaco. Describe el estado implementado en el repositorio y enlaza las vistas por responsabilidad.

## Navegación

- [Arquitectura del sistema](architecture/README.md): contexto y contenedores C4, estructura, operación local y secciones arc42.
- [Backend](backend/README.md): módulos, límites, contrato HTTP, seguridad y persistencia.
- [Frontend](frontend/README.md): composición React, rutas, estado de sesión y acceso a la API.
- [Flujos](flows/README.md): secuencias de autenticación, operaciones de catálogo e idempotencia.
- [Datos](data/README.md): ERD, restricciones e índices derivados de las migraciones.

## Alcance y fuentes

Los diagramas Mermaid describen el código y la configuración actuales, principalmente `backend/src`, `backend/migrations` y `frontend/src`. PostgreSQL en Docker Compose corresponde al entorno local. El repositorio no define una topología de despliegue productivo.

Para ejecutar cada aplicación, consulta [backend/README.md](../backend/README.md) y [frontend/README.md](../frontend/README.md). El contrato OpenAPI en ejecución se sirve en `GET /openapi.json` y Swagger UI en `/api/docs`.
