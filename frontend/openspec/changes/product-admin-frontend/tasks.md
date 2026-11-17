# Tasks

## 1. API administrativa requerida

- [x] 1.1 Implementar `GET /api/users` en backend con autenticación y autorización admin, devolviendo solo campos de perfil; verificar con pruebas de integración que admin recibe usuarios, collaborator recibe 403 y no se expone password/hash.

## 2. Autenticación y sesión en frontend

- [x] 2.1 Configurar la URL de API y un cliente HTTP que adjunte `Authorization: Bearer` desde la cookie `Secure`; verificar login, persistencia, logout y respuesta 401 mediante pruebas o comprobación observable en navegador HTTPS.
- [x] 2.2 Implementar login email/password y protección de vistas por sesión/rol; verificar que admin y collaborator acceden a productos y una sesión ausente vuelve al login.

## 3. Gestión de productos

- [x] 3.1 Implementar el listado con `quantity`, cursor y límite permitido, conservando el filtro al paginar y reiniciando cursor al cambiarlo; verificar requests y resultados con el backend.
- [x] 3.2 Implementar creación y actualización de productos, incluida imagen base64 y validación de campos; verificar solicitudes exitosas y manejo de validaciones del servidor.
- [x] 3.3 Implementar eliminación con confirmación visible solo para admin; verificar que admin elimina y collaborator no recibe la acción.

## 4. Administración de usuarios y roles

- [x] 4.1 Implementar vista admin para listar usuarios, crear cuentas y actualizar roles; verificar que las respuestas muestran roles actuales y los cambios se reflejan.
- [x] 4.2 Verificar que collaborator no puede abrir ni consultar la vista de usuarios y que los errores del backend se presentan sin perder datos ingresados.

## 5. Integración del frontend

- [x] 5.1 Reemplazar la plantilla inicial y completar estados vacíos, carga y errores con navegación accesible; verificar navegación completa con ambos roles.
- [x] 5.2 Ejecutar `pnpm build` y `pnpm lint` desde `frontend` y corregir errores antes de entregar.
