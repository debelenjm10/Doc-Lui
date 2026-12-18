-- Run once against the application database before deploying pet and expiry features.
ALTER TABLE medicines
  ADD COLUMN item_type ENUM('medicine', 'vaccine', 'supply') NOT NULL DEFAULT 'medicine';

CREATE TABLE IF NOT EXISTS pets (
  id CHAR(36) PRIMARY KEY,
  owner_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  species VARCHAR(80) NOT NULL,
  breed VARCHAR(120) NOT NULL DEFAULT '',
  birth_date DATE NULL,
  sex VARCHAR(30) NOT NULL DEFAULT '',
  notes VARCHAR(2000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pets_owner_fk
    FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE CASCADE,
  INDEX pets_owner_idx (owner_id),
  INDEX pets_name_species_idx (name, species)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pet_health_records (
  id CHAR(36) PRIMARY KEY,
  pet_id CHAR(36) NOT NULL,
  record_type ENUM('vaccination', 'medical') NOT NULL,
  title VARCHAR(160) NOT NULL,
  record_date DATE NOT NULL,
  details VARCHAR(2000) NOT NULL DEFAULT '',
  next_due_date DATE NULL,
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pet_health_records_pet_fk
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
  CONSTRAINT pet_health_records_staff_fk
    FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX pet_health_records_pet_date_idx (pet_id, record_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medicine_batches (
  id CHAR(36) PRIMARY KEY,
  medicine_id CHAR(36) NOT NULL,
  batch_code VARCHAR(80) NOT NULL DEFAULT '',
  expiry_date DATE NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 0,
  received_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT medicine_batches_item_fk
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE,
  CONSTRAINT medicine_batches_staff_fk
    FOREIGN KEY (received_by) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX medicine_batches_expiry_idx (medicine_id, expiry_date, quantity)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_transaction_batches (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  transaction_item_id BIGINT UNSIGNED NOT NULL,
  batch_id CHAR(36) NULL,
  batch_code VARCHAR(80) NOT NULL DEFAULT '',
  expiry_date DATE NULL,
  quantity INT UNSIGNED NOT NULL,
  CONSTRAINT inventory_transaction_batches_item_fk
    FOREIGN KEY (transaction_item_id) REFERENCES inventory_transaction_items(id) ON DELETE CASCADE,
  CONSTRAINT inventory_transaction_batches_batch_fk
    FOREIGN KEY (batch_id) REFERENCES medicine_batches(id) ON DELETE SET NULL,
  INDEX inventory_transaction_batches_batch_idx (batch_id)
) ENGINE=InnoDB;

INSERT INTO medicine_batches (id, medicine_id, batch_code, expiry_date, quantity)
SELECT UUID(), m.id, CONCAT('LEGACY-', LEFT(REPLACE(m.id, '-', ''), 12)), NULL, m.stock_quantity
FROM medicines m
WHERE m.stock_quantity > 0
  AND NOT EXISTS (
    SELECT 1 FROM medicine_batches b WHERE b.medicine_id = m.id
  );
