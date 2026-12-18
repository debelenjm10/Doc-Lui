USE doc_lui;
 
CREATE TABLE `profiles` (
  `id` char(36) NOT NULL,
  `username` varchar(80) NOT NULL,
  `normalized_username` varchar(80) NOT NULL,
  `email` varchar(254) NOT NULL,
  `role` enum('client','admin') NOT NULL DEFAULT 'client',
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(40) NOT NULL DEFAULT '',
  `address` varchar(500) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `normalized_username` (`normalized_username`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `account_locks` (
  `profile_id` char(36) NOT NULL,
  `failed_attempts` int NOT NULL DEFAULT 0,
  `locked_until` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`profile_id`),
  CONSTRAINT `account_locks_profile_fk` FOREIGN KEY (`profile_id`)
    REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `web_sessions` (
  `token_hash` char(64) NOT NULL,
  `profile_id` char(36) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `web_sessions_profile_fk` (`profile_id`),
  KEY `web_sessions_expiry_idx` (`expires_at`),
  CONSTRAINT `web_sessions_profile_fk` FOREIGN KEY (`profile_id`)
    REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `password_resets` (
  `token_hash` char(64) NOT NULL,
  `profile_id` char(36) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `password_resets_profile_fk` (`profile_id`),
  KEY `password_resets_expiry_idx` (`expires_at`),
  CONSTRAINT `password_resets_profile_fk` FOREIGN KEY (`profile_id`)
    REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `login_attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `profile_id` char(36) DEFAULT NULL,
  `identifier` varchar(254) NOT NULL DEFAULT '',
  `ip_address` varchar(45) NOT NULL DEFAULT '',
  `successful` tinyint(1) NOT NULL DEFAULT 0,
  `attempted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `login_attempts_profile_idx` (`profile_id`,`attempted_at`),
  KEY `login_attempts_cleanup_idx` (`attempted_at`),
  CONSTRAINT `login_attempts_profile_fk` FOREIGN KEY (`profile_id`)
    REFERENCES `profiles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `services` (
  `id` char(36) NOT NULL,
  `title` varchar(120) NOT NULL,
  `category` varchar(80) NOT NULL DEFAULT '',
  `description` varchar(1000) NOT NULL DEFAULT '',
  `image_path` varchar(100) NOT NULL DEFAULT '',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `display_order` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `title` (`title`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `medicines` (
  `id` char(36) NOT NULL,
  `name` varchar(120) NOT NULL,
  `purpose` varchar(1000) NOT NULL DEFAULT '',
  `image_path` varchar(100) NOT NULL DEFAULT '',
  `availability` enum('available','out_of_stock') NOT NULL DEFAULT 'available',
  `display_order` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `catalog_images` (
  `id` char(36) NOT NULL,
  `category` enum('services','medicines') NOT NULL,
  `mime_type` varchar(40) NOT NULL,
  `image_data` mediumblob NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `pets` (
  `id` char(36) NOT NULL,
  `owner_id` char(36) NOT NULL,
  `name` varchar(120) NOT NULL,
  `species` varchar(80) NOT NULL,
  `breed` varchar(120) NOT NULL DEFAULT '',
  `birth_date` date DEFAULT NULL,
  `sex` varchar(30) NOT NULL DEFAULT '',
  `notes` varchar(2000) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pets_owner_idx` (`owner_id`),
  KEY `pets_name_species_idx` (`name`,`species`),
  CONSTRAINT `pets_owner_fk` FOREIGN KEY (`owner_id`)
    REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `appointments` (
  `id` char(36) NOT NULL,
  `client_id` char(36) NOT NULL,
  `pet_id` char(36) DEFAULT NULL,
  `owner_name` varchar(160) NOT NULL DEFAULT '',
  `owner_phone` varchar(40) NOT NULL DEFAULT '',
  `owner_email` varchar(254) NOT NULL DEFAULT '',
  `pet_name` varchar(120) NOT NULL DEFAULT '',
  `pet_type` varchar(40) NOT NULL DEFAULT '',
  `service_id` char(36) NOT NULL,
  `service_name` varchar(120) NOT NULL DEFAULT '',
  `appointment_date` date NOT NULL,
  `appointment_time` time NOT NULL,
  `notes` varchar(2000) NOT NULL DEFAULT '',
  `status` varchar(40) NOT NULL DEFAULT 'Pending',
  `admin_message` varchar(1000) NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `appointments_client_idx` (`client_id`),
  KEY `appointments_pet_idx` (`pet_id`),
  KEY `appointments_service_idx` (`service_id`),
  KEY `appointments_created_idx` (`created_at`),
  CONSTRAINT `appointments_client_fk` FOREIGN KEY (`client_id`)
    REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `appointments_pet_fk` FOREIGN KEY (`pet_id`)
    REFERENCES `pets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `appointments_service_fk` FOREIGN KEY (`service_id`)
    REFERENCES `services` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
 
CREATE TABLE `appointment_status_audit` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `appointment_id` char(36) NOT NULL,
  `previous_status` varchar(40) NOT NULL DEFAULT '',
  `new_status` varchar(40) NOT NULL DEFAULT '',
  `previous_date` date DEFAULT NULL,
  `new_date` date DEFAULT NULL,
  `previous_time` time DEFAULT NULL,
  `new_time` time DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `appointment_status_audit_appointment_idx` (`appointment_id`,`changed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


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

