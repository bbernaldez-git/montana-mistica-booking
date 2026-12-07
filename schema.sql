CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  reference_id VARCHAR(20) UNIQUE NOT NULL,
  status VARCHAR(40) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120),
  package_type VARCHAR(30) NOT NULL,
  package_label VARCHAR(120) NOT NULL,
  check_in_date DATE NOT NULL,
  nights INT NOT NULL DEFAULT 0,
  adults INT NOT NULL DEFAULT 1,
  kids INT NOT NULL DEFAULT 0,
  total_amount_php INT NOT NULL,
  gcash_ref VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_checkin ON bookings(check_in_date);
CREATE INDEX IF NOT EXISTS idx_bookings_ref ON bookings(reference_id);
