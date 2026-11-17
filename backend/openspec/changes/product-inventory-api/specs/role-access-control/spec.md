# Spec Delta

## Purpose

Define los permisos de administrador y colaborador, y vincula cada operación protegida con la cuenta autenticada que presenta el JWT.

## ADDED Requirements

### Requirement: Permisos sobre productos por rol
La API SHALL conceder lectura, creación y actualización de productos a ambos roles, y eliminación únicamente al rol `admin`.

#### Scenario: Administrador administra productos
- **WHEN** un administrador autenticado lista, crea, actualiza o elimina productos
- **THEN** la API permite la operación si los datos son válidos

#### Scenario: Colaborador lee y modifica productos
- **WHEN** un colaborador autenticado lista, crea o actualiza productos
- **THEN** la API permite la operación si los datos son válidos

#### Scenario: Colaborador intenta eliminar
- **WHEN** un colaborador autenticado intenta eliminar un producto
- **THEN** la API responde HTTP 403 y conserva el producto

### Requirement: Administración de usuarios restringida
La API SHALL permitir únicamente al rol `admin` aprovisionar usuarios y modificar el rol de una cuenta existente entre `admin` y `collaborator`.

#### Scenario: Administrador crea usuario
- **WHEN** un administrador autenticado envía datos válidos de usuario y uno de los roles permitidos
- **THEN** la API crea el usuario y responde HTTP 201 sin incluir secretos

#### Scenario: Colaborador intenta crear usuario
- **WHEN** un colaborador autenticado solicita `POST /api/users`
- **THEN** la API responde HTTP 403 y no crea el usuario

#### Scenario: Rol o datos de usuario inválidos
- **WHEN** un administrador envía email inválido o rol distinto de `admin` o `collaborator`
- **THEN** la API responde HTTP 400 y no crea el usuario

#### Scenario: Email ya registrado
- **WHEN** un administrador intenta crear un usuario con un email existente
- **THEN** la API responde HTTP 409 y no modifica la cuenta existente

#### Scenario: Administrador modifica rol
- **WHEN** un administrador autenticado envía `PATCH /api/users/:id/role` con un rol válido
- **THEN** la API actualiza el rol de esa cuenta, responde HTTP 200 sin incluir secretos y aplica el nuevo rol en las siguientes solicitudes

#### Scenario: Colaborador intenta modificar rol
- **WHEN** un colaborador autenticado solicita `PATCH /api/users/:id/role`
- **THEN** la API responde HTTP 403 y conserva el rol de la cuenta

#### Scenario: ID o rol inválido
- **WHEN** un administrador envía un UUID mal formado o un rol distinto de `admin` o `collaborator`
- **THEN** la API responde HTTP 400 y no modifica ninguna cuenta

#### Scenario: Cuenta objetivo inexistente
- **WHEN** un administrador intenta modificar el rol de un UUID sin cuenta asociada
- **THEN** la API responde HTTP 404

#### Scenario: Intento de eliminar el último administrador
- **WHEN** el administrador cambia su propio rol y es la única cuenta con rol `admin`
- **THEN** la API responde HTTP 409 y conserva al menos una cuenta administradora

### Requirement: Identidad de solicitud ligada al usuario del JWT
La API SHALL derivar el usuario que actúa del email del JWT validado y verificar que corresponde a una cuenta existente antes de ejecutar cualquier operación protegida.

#### Scenario: Email del token corresponde a una cuenta
- **WHEN** un JWT válido contiene el email de una cuenta existente
- **THEN** la API autoriza la operación usando la identidad y el rol actuales de esa cuenta

#### Scenario: Email del token no corresponde a una cuenta
- **WHEN** un JWT válido contiene un email sin cuenta asociada
- **THEN** la API responde HTTP 401 y no ejecuta la operación

#### Scenario: El cliente envía otro email como identidad
- **WHEN** el cliente incluye un email distinto en parámetros o cuerpo para intentar actuar como otro usuario
- **THEN** la API no cambia la identidad autenticada ni los permisos derivados del JWT
