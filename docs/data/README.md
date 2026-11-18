# Modelo de datos

El modelo se deriva de `backend/migrations/001_init.sql`, `002_client_role.sql` y `003_idempotency.sql`. No se define una relación entre productos y usuarios.

```mermaid
erDiagram
  USERS {
    uuid id UK
    varchar email PK
    varchar name
    varchar password "hash Argon2id"
    varchar salt
    varchar role "admin | collaborator | client"
    timestamptz created_at
    timestamptz updated_at
  }
  PRODUCTS {
    uuid id PK
    varchar name
    text description
    numeric price
    integer quantity
    integer sku
    bytea image "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
  IDEMPOTENCY_RECEIPTS {
    uuid user_id PK, FK
    uuid key PK
    char fingerprint
    smallint status
    jsonb body
    timestamptz created_at
    timestamptz expires_at
  }
  USERS ||--o{ IDEMPOTENCY_RECEIPTS : "user_id, ON DELETE CASCADE"
```

`users.id` es único, pero la clave primaria de usuario es `email`; `idempotency_receipts.user_id` referencia ese UUID único. La clave primaria de recibo es `(user_id, key)`. La tabla de productos es independiente.

## Restricciones e índices

- `products.price >= 0` y `products.quantity >= 0`.
- `users.role` admite `admin`, `collaborator` y `client`; el valor predeterminado después de la migración 002 es `client`.
- Índices de productos: `(created_at, id)` para orden/paginación y `(quantity, created_at, id)` para filtro y paginación.
- Índice de usuarios por `role`.
- Índice de recibos por `expires_at`; recibos vencidos se pueden depurar. Al borrar un usuario se eliminan sus recibos.

Los tipos serializados HTTP y las validaciones de entrada pueden diferir de los tipos SQL (por ejemplo, `NUMERIC` se convierte a number y la imagen se transporta en base64). El comportamiento de serialización está en `backend/src/modules/products/products.service.ts`.
