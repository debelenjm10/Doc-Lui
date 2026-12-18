-- Run once against an existing Doc Lui database before deploying this feature.
ALTER TABLE medicines
  ADD COLUMN stock_quantity INT UNSIGNED NOT NULL DEFAULT 0;

UPDATE medicines
SET availability = 'out_of_stock'
WHERE stock_quantity = 0;

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id CHAR(36) PRIMARY KEY,
  receipt_number VARCHAR(50) NULL UNIQUE,
  transaction_type ENUM('dispensing', 'restock') NOT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT inventory_transactions_staff_fk
    FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE RESTRICT,
  INDEX inventory_transactions_created_idx (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_transaction_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  transaction_id CHAR(36) NOT NULL,
  medicine_id CHAR(36) NULL,
  medicine_name VARCHAR(120) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  stock_before INT UNSIGNED NOT NULL,
  stock_after INT UNSIGNED NOT NULL,
  CONSTRAINT inventory_transaction_items_transaction_fk
    FOREIGN KEY (transaction_id) REFERENCES inventory_transactions(id) ON DELETE CASCADE,
  CONSTRAINT inventory_transaction_items_medicine_fk
    FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL,
  INDEX inventory_transaction_items_medicine_idx (medicine_id)
) ENGINE=InnoDB;


USE doc_lui;
SELECT COUNT(*) AS total, SUM(stock_quantity = 0) AS zero_stock FROM medicines;