# Flujos principales

## Restaurar sesión e iniciar sesión

```mermaid
sequenceDiagram
  actor U as Usuario
  participant FE as SPA / useSession
  participant API as API auth
  participant DB as PostgreSQL
  U->>FE: abrir aplicación
  FE->>API: GET /api/auth/session (cookie)
  API->>DB: validar JWT y cargar usuario/rol
  DB-->>API: usuario o no encontrado
  API-->>FE: identidad o 401
  FE-->>U: vista según rol
  U->>FE: enviar email y contraseña
  FE->>API: POST /api/auth/login
  API->>DB: buscar usuario y verificar Argon2id
  API-->>FE: cookie HttpOnly + email/rol
  FE-->>U: productos o vista restringida
```

Registro público crea un usuario con rol `client` y establece su sesión. Ese rol ve una página restringida; la creación de cuentas internas y los cambios de rol requieren admin.

## Escritura idempotente de producto

```mermaid
sequenceDiagram
  actor U as Admin o colaborador
  participant FE as Página / cliente API
  participant API as Middleware + módulo products
  participant DB as PostgreSQL
  U->>FE: crear o actualizar producto
  FE->>API: POST/PATCH + cookie + Idempotency-Key
  API->>API: autenticar, autorizar y validar
  API->>DB: transacción: reclamar clave
  alt clave nueva
    API->>DB: persistir producto y recibo
    DB-->>API: resultado
  else clave ya procesada
    API->>DB: comparar huella y leer recibo
    DB-->>API: respuesta original o conflicto 409
  end
  API-->>FE: resultado JSON
  FE->>API: recargar listado
```

El recibo y la mutación se confirman en una transacción. Claves se aíslan por usuario y expiran a las 24 horas; los registros expirados restantes requieren depuración según el runbook/API README.

## Autorización de roles

```mermaid
flowchart LR
  request[Solicitud protegida] --> token{JWT válido}
  token -->|No| unauth[401]
  token -->|Sí| lookup[Recargar usuario y rol desde DB]
  lookup --> allowed{Rol requerido}
  allowed -->|No| forbidden[403]
  allowed -->|Sí| handler[Handler y servicio]
```

Un cambio de rol se persiste en la API y el frontend actualiza la fila. Si el admin modifica su propio rol, el frontend cierra su sesión para volver a resolver permisos.
