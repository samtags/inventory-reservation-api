CREATE extension IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text not null,
  quantity_available integer DEFAULT 0 CHECK (quantity_available >= 0),
  quantity_initial integer DEFAULT 0 CHECK (quantity_initial > 0),
  quantity_held integer DEFAULT 0 CHECK (quantity_held >= 0),
  quantity_confirmed integer DEFAULT 0 CHECK (quantity_confirmed >= 0),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT check_quantity_sum CHECK (quantity_initial - (quantity_held + quantity_confirmed) = quantity_available)
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
    CREATE TYPE reservation_status AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid REFERENCES items(id) NOT NULL,
  customer_id text NOT NULL, -- In real app this will be a foreign key to the users table
  quantity integer NOT NULL CHECK (quantity > 0),
  status reservation_status NOT NULL DEFAULT 'PENDING',
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT now() + INTERVAL '3 minute',
  confirmed_at timestamp with time zone DEFAULT NULL,
  cancelled_at timestamp with time zone DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_reservations_item_id ON reservations (item_id);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations (status);
CREATE INDEX IF NOT EXISTS idx_expired_reservations ON reservations (expires_at) WHERE status = 'PENDING';