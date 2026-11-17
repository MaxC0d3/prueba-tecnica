# Spec Delta

## Purpose

Protege la disponibilidad de la API y reduce los intentos repetidos de inicio de sesión mediante límites de solicitudes observables.

## ADDED Requirements

### Requirement: Límite global por IP
La API SHALL permitir hasta 20 solicitudes por IP en cada intervalo de cinco segundos para todas las rutas, incluido el endpoint de salud.

#### Scenario: IP dentro del límite
- **WHEN** una IP realiza hasta 20 solicitudes durante cinco segundos
- **THEN** la API procesa cada solicitud conforme al contrato de su ruta

#### Scenario: IP supera el límite
- **WHEN** la misma IP realiza una solicitud adicional en ese intervalo
- **THEN** la API responde HTTP 429 con un cuerpo de error y el encabezado `Retry-After`

### Requirement: Límite de login por email
La API SHALL permitir hasta cinco intentos de `POST /api/auth/login` por email normalizado en cada intervalo de un minuto, independientemente de la IP de origen.

#### Scenario: Variantes del mismo email
- **WHEN** se envían cinco intentos para el mismo email con diferencias de mayúsculas o espacios externos
- **THEN** la API los contabiliza en el mismo límite de ese email

#### Scenario: Sexto intento de login
- **WHEN** se envía un sexto intento para ese email dentro del minuto
- **THEN** la API responde HTTP 429 con un cuerpo de error y el encabezado `Retry-After` sin verificar la contraseña

#### Scenario: Email ausente o inválido
- **WHEN** el cuerpo de login no incluye un email válido
- **THEN** la API aplica el límite de login a la IP de origen y conserva la validación HTTP 400 del cuerpo mientras no se supere ese límite
