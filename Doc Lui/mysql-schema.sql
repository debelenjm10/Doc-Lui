CREATE DATABASE IF NOT EXISTS doc_lui
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE doc_lui;

CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  normalized_username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(254) NOT NULL UNIQUE,
  role ENUM('client', 'admin') NOT NULL DEFAULT 'client',
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  address VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS web_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  profile_id CHAR(36) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT web_sessions_profile_fk
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  INDEX web_sessions_expiry_idx (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash CHAR(64) PRIMARY KEY,
  profile_id CHAR(36) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT password_resets_profile_fk
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
  INDEX password_resets_expiry_idx (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS catalog_images (
  id CHAR(36) PRIMARY KEY,
  category ENUM('services', 'medicines', 'contact') NOT NULL,
  mime_type VARCHAR(40) NOT NULL,
  image_data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clinic_contact_info (
  id TINYINT UNSIGNED PRIMARY KEY,
  eyebrow VARCHAR(100) NOT NULL DEFAULT '',
  heading VARCHAR(160) NOT NULL DEFAULT '',
  naga_address VARCHAR(500) NOT NULL DEFAULT '',
  sipocot_address VARCHAR(500) NOT NULL DEFAULT '',
  phone VARCHAR(100) NOT NULL DEFAULT '',
  business_hours VARCHAR(100) NOT NULL DEFAULT '9:00am - 4:00pm',
  clinic_name VARCHAR(160) NOT NULL DEFAULT '',
  veterinarian VARCHAR(200) NOT NULL DEFAULT '',
  image_path VARCHAR(100) NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS faqs (
  id CHAR(36) PRIMARY KEY,
  question VARCHAR(500) NOT NULL,
  answer TEXT NOT NULL,
  display_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX faqs_display_order_idx (display_order, created_at)
) ENGINE=InnoDB;

INSERT IGNORE INTO clinic_contact_info
  (id, eyebrow, heading, naga_address, sipocot_address, phone, business_hours, clinic_name, veterinarian, image_path)
VALUES
  (1, 'Visit Doc Lui', 'We’re here for your pets.',
   'Door 103, JPAD Building\nZone 2, Concepcion Grande\nNaga Branch',
   'San Juan Ave.\nBrgy. North Centro\nSipocot Branch',
   '0991 565 2323', '9:00am - 4:00pm', 'Doc Lui Veterinary Clinic',
   'Dr. Louie T. Escamillas, DVM', '');

INSERT IGNORE INTO faqs (id, question, answer, display_order) VALUES
  ('90f13d78-1f54-4b6f-8886-1cce012f7111', 'Do I need an appointment?',
   'Appointments are recommended so our team can prepare the right amount of care time for your pet.', 1),
  ('90f13d78-1f54-4b6f-8886-1cce012f7222', 'Which pets can you groom?',
   'We provide grooming services for suitable dogs and cats. Availability may depend on coat, size, and temperament.', 2),
  ('90f13d78-1f54-4b6f-8886-1cce012f7333', 'What should I bring?',
   'Bring previous vaccination records, current medication information, and any laboratory or clinic notes when available.', 3);

CREATE TABLE IF NOT EXISTS services (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL DEFAULT '',
  description VARCHAR(1000) NOT NULL DEFAULT '',
  image_path VARCHAR(100) NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medicines (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  purpose VARCHAR(1000) NOT NULL DEFAULT '',
  image_path VARCHAR(100) NOT NULL DEFAULT '',
  item_type ENUM('medicine', 'vaccine', 'supply') NOT NULL DEFAULT 'medicine',
  availability ENUM('available', 'out_of_stock') NOT NULL DEFAULT 'out_of_stock',
  stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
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

CREATE TABLE IF NOT EXISTS appointments (
  id CHAR(36) PRIMARY KEY,
  client_id CHAR(36) NOT NULL,
  pet_id CHAR(36) NULL,
  owner_name VARCHAR(160) NOT NULL DEFAULT '',
  owner_phone VARCHAR(40) NOT NULL DEFAULT '',
  owner_email VARCHAR(254) NOT NULL DEFAULT '',
  pet_name VARCHAR(120) NOT NULL DEFAULT '',
  pet_type VARCHAR(40) NOT NULL DEFAULT '',
  service_id CHAR(36) NOT NULL,
  service_name VARCHAR(120) NOT NULL DEFAULT '',
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  notes VARCHAR(2000) NOT NULL DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  admin_message VARCHAR(1000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT appointments_client_fk
    FOREIGN KEY (client_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT appointments_pet_fk
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE SET NULL,
  CONSTRAINT appointments_service_fk
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  INDEX appointments_client_idx (client_id),
  INDEX appointments_pet_idx (pet_id),
  INDEX appointments_service_idx (service_id),
  INDEX appointments_created_idx (created_at)
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS account_locks (
  profile_id CHAR(36) PRIMARY KEY,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT account_locks_profile_fk
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  profile_id CHAR(36) NULL,
  identifier VARCHAR(254) NOT NULL DEFAULT '',
  ip_address VARCHAR(45) NOT NULL DEFAULT '',
  successful BOOLEAN NOT NULL DEFAULT FALSE,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT login_attempts_profile_fk
    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX login_attempts_profile_idx (profile_id, attempted_at),
  INDEX login_attempts_cleanup_idx (attempted_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointment_status_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  appointment_id CHAR(36) NOT NULL,
  previous_status VARCHAR(40) NOT NULL DEFAULT '',
  new_status VARCHAR(40) NOT NULL DEFAULT '',
  previous_date DATE NULL,
  new_date DATE NULL,
  previous_time TIME NULL,
  new_time TIME NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX appointment_status_audit_appointment_idx (appointment_id, changed_at)
) ENGINE=InnoDB;

INSERT IGNORE INTO services (id, title, category, description, image_path, display_order) VALUES
  ('90f9c0df-4336-4f82-b222-d079d2359120', 'Major and minor surgeries', 'Surgery', 'Safe surgical care for major and minor procedures, with guidance throughout recovery.', 'surgery.jpg', 1),
  ('47e3b2cc-43c6-40d9-bbb3-f41b3115092b', 'Pet grooming and pet boarding', 'Grooming & boarding', 'Professional pet grooming and comfortable boarding for dogs and cats.', 'pet-grooming.jpg', 2),
  ('3a3fddcf-5962-4c0a-b250-48a5c67af153', 'Check-ups and consultation', 'Wellness', 'Physical examinations, health assessment, and personalized veterinary advice.', 'consultation.jpg', 3),
  ('bfd369c0-5f2d-49b0-8d26-a342e8a7b280', 'Laboratory, blood test, and ultrasound', 'Diagnostics', 'Laboratory testing, blood tests, and ultrasound imaging to support diagnosis and treatment.', 'ultrasound.jpg', 4);

INSERT IGNORE INTO medicines (id, name, purpose, display_order) VALUES
  ('0a0cfc3f-78e1-4cd7-a54a-1e8867765673', 'Amoxicillin-clavulanate', 'A veterinarian-prescribed antibiotic used for certain bacterial infections.', 1),
  ('2978eebc-aa93-4662-8225-8706cae96faf', 'Meloxicam', 'A veterinarian-prescribed anti-inflammatory medicine used to help manage pain and inflammation.', 2),
  ('2b20e9a1-23ad-47b6-b5fa-e1507399ba7e', 'Gabapentin', 'A prescription medicine veterinarians may use as part of pain management or for specific nerve-related conditions.', 3),
  ('b355303d-7497-4050-919f-44d2262b9057', 'Prednisolone', 'A corticosteroid veterinarians may prescribe for selected inflammatory, allergic, or immune-related conditions.', 4),
  ('969f314c-1546-4779-bafe-1c7470133ed3', 'Pyrantel pamoate', 'An antiparasitic medicine used to treat certain intestinal roundworms and hookworms.', 5),
  ('f2d9600a-1470-47a5-a76d-c7fc7d79ea25', 'Praziquantel', 'An antiparasitic medicine used to treat tapeworm infections.', 6);

DELIMITER //

DROP FUNCTION IF EXISTS appointment_has_active_conflict//
CREATE FUNCTION appointment_has_active_conflict(
  p_service_id CHAR(36),
  p_appointment_date DATE,
  p_appointment_time TIME,
  p_exclude_id CHAR(36)
) RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
BEGIN
  DECLARE conflict_count INT;
  SELECT COUNT(*)
  INTO conflict_count
  FROM appointments
  WHERE service_id = p_service_id
    AND appointment_date = p_appointment_date
    AND appointment_time = p_appointment_time
    AND status NOT IN ('Declined', 'Cancelled')
    AND (p_exclude_id IS NULL OR id <> p_exclude_id);
  RETURN conflict_count > 0;
END//

DROP TRIGGER IF EXISTS appointments_before_insert//
CREATE TRIGGER appointments_before_insert
BEFORE INSERT ON appointments
FOR EACH ROW
BEGIN
  IF NEW.status NOT IN ('Declined', 'Cancelled')
    AND appointment_has_active_conflict(
      NEW.service_id,
      NEW.appointment_date,
      NEW.appointment_time,
      NULL
    ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'This service is already booked at the requested date and time.';
  END IF;
END//

DROP TRIGGER IF EXISTS appointments_before_update//
CREATE TRIGGER appointments_before_update
BEFORE UPDATE ON appointments
FOR EACH ROW
BEGIN
  IF NEW.status NOT IN ('Declined', 'Cancelled')
    AND appointment_has_active_conflict(
      NEW.service_id,
      NEW.appointment_date,
      NEW.appointment_time,
      NEW.id
    ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'This service is already booked at the requested date and time.';
  END IF;
END//

DROP TRIGGER IF EXISTS appointments_status_audit//
CREATE TRIGGER appointments_status_audit
AFTER UPDATE ON appointments
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status
    OR OLD.appointment_date <> NEW.appointment_date
    OR OLD.appointment_time <> NEW.appointment_time THEN
    INSERT INTO appointment_status_audit (
      appointment_id,
      previous_status,
      new_status,
      previous_date,
      new_date,
      previous_time,
      new_time
    ) VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      OLD.appointment_date,
      NEW.appointment_date,
      OLD.appointment_time,
      NEW.appointment_time
    );
  END IF;
END//

DROP PROCEDURE IF EXISTS sp_cleanup_expired_tokens//
CREATE PROCEDURE sp_cleanup_expired_tokens()
BEGIN
  DELETE FROM password_resets WHERE expires_at <= CURRENT_TIMESTAMP;
  DELETE FROM web_sessions WHERE expires_at <= CURRENT_TIMESTAMP;
END//

DROP PROCEDURE IF EXISTS sp_record_failed_login//
CREATE PROCEDURE sp_record_failed_login(
  IN p_profile_id CHAR(36),
  IN p_identifier VARCHAR(254),
  IN p_ip_address VARCHAR(45)
)
BEGIN
  DECLARE v_attempts INT DEFAULT 0;
  DECLARE v_locked_until TIMESTAMP;

  INSERT INTO login_attempts (profile_id, identifier, ip_address, successful)
  VALUES (p_profile_id, LEFT(COALESCE(p_identifier, ''), 254), LEFT(COALESCE(p_ip_address, ''), 45), FALSE);

  IF p_profile_id IS NOT NULL THEN
    INSERT IGNORE INTO account_locks (profile_id, failed_attempts, locked_until)
    VALUES (p_profile_id, 0, NULL);

    SELECT failed_attempts, locked_until
    INTO v_attempts, v_locked_until
    FROM account_locks
    WHERE profile_id = p_profile_id;

    IF v_locked_until IS NOT NULL AND v_locked_until <= CURRENT_TIMESTAMP THEN
      SET v_attempts = 1;
      SET v_locked_until = NULL;
    ELSE
      SET v_attempts = v_attempts + 1;
    END IF;

    IF v_attempts >= 5 THEN
      SET v_locked_until = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE);
    END IF;

    UPDATE account_locks
    SET failed_attempts = v_attempts,
        locked_until = v_locked_until
    WHERE profile_id = p_profile_id;
  END IF;
END//

DROP PROCEDURE IF EXISTS sp_reset_failed_login//
CREATE PROCEDURE sp_reset_failed_login(IN p_profile_id CHAR(36))
BEGIN
  DELETE FROM account_locks WHERE profile_id = p_profile_id;
END//

DROP PROCEDURE IF EXISTS sp_update_appointment_status//
CREATE PROCEDURE sp_update_appointment_status(
  IN p_appointment_id CHAR(36),
  IN p_status VARCHAR(40),
  IN p_appointment_date DATE,
  IN p_appointment_time TIME,
  IN p_admin_message VARCHAR(1000)
)
BEGIN
  UPDATE appointments
  SET status = p_status,
      appointment_date = p_appointment_date,
      appointment_time = p_appointment_time,
      admin_message = p_admin_message
  WHERE id = p_appointment_id;
END//

DELIMITER ;

SET GLOBAL event_scheduler = ON;

DROP EVENT IF EXISTS cleanup_expired_auth_tokens;
CREATE EVENT cleanup_expired_auth_tokens
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP + INTERVAL 1 MINUTE
DO CALL sp_cleanup_expired_tokens();

DROP EVENT IF EXISTS cleanup_old_login_attempts;
CREATE EVENT cleanup_old_login_attempts
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP + INTERVAL 2 MINUTE
DO DELETE FROM login_attempts WHERE attempted_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 90 DAY);
