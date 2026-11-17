CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(250) NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC NOT NULL CHECK (price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  sku INTEGER NOT NULL,
  image BYTEA,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS products_created_at_id_idx ON products (created_at, id);
CREATE INDEX IF NOT EXISTS products_quantity_created_at_id_idx ON products (quantity, created_at, id);

CREATE TABLE IF NOT EXISTS users (
  id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  name VARCHAR(250) NOT NULL,
  email VARCHAR(250) PRIMARY KEY,
  password VARCHAR(256) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'collaborator')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  salt VARCHAR(256) NOT NULL
);

CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);
