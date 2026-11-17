# Spec Delta

## Purpose

Permite a los usuarios iniciar sesión y obtener credenciales firmadas para acceder a las operaciones protegidas de la API.

## ADDED Requirements

### Requirement: Inicio de sesión
La API SHALL autenticar usuarios con email y contraseña, y entregar un JWT únicamente cuando las credenciales sean válidas.

#### Scenario: Credenciales válidas
- **WHEN** un usuario envía email y contraseña válidos a `POST /api/auth/login`
- **THEN** la API devuelve HTTP 200 con un JWT de acceso que identifica al usuario por email

#### Scenario: Credenciales inválidas
- **WHEN** el email no existe o la contraseña no coincide
- **THEN** la API responde HTTP 401 con un error genérico que no revela cuál dato fue incorrecto

#### Scenario: Cuerpo de login inválido
- **WHEN** el cuerpo de login omite email o contraseña, o contiene un email inválido
- **THEN** la API responde HTTP 400 sin emitir un token

### Requirement: Validación de token de acceso
La API SHALL aceptar tokens de acceso solo si su firma es válida y no han expirado.

#### Scenario: Token válido
- **WHEN** una solicitud protegida incluye un JWT vigente firmado por la API
- **THEN** la solicitud continúa con la identidad autenticada asociada al token

#### Scenario: Token ausente, inválido o expirado
- **WHEN** una solicitud protegida no incluye un JWT válido y vigente
- **THEN** la API responde HTTP 401 sin ejecutar la operación solicitada

### Requirement: Protección de contraseñas
La API SHALL almacenar contraseñas usando Argon2id con salt aleatorio por usuario y no devolver hashes ni salts en respuestas.

#### Scenario: Aprovisionamiento de credenciales
- **WHEN** se crea un usuario con contraseña válida
- **THEN** la persistencia guarda el resultado Argon2id y el salt aleatorio, sin guardar la contraseña en texto claro

#### Scenario: Respuesta sin secretos
- **WHEN** la API devuelve datos de un usuario o procesa un login
- **THEN** las respuestas no contienen la contraseña, su hash ni el salt
