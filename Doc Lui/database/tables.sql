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
  category ENUM('services', 'medicines') NOT NULL,
  mime_type VARCHAR(40) NOT NULL,
  image_data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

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
  availability ENUM('available', 'out_of_stock') NOT NULL DEFAULT 'available',
  display_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointments (
  id CHAR(36) PRIMARY KEY,
  client_id CHAR(36) NOT NULL,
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
  CONSTRAINT appointments_service_fk
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  INDEX appointments_client_idx (client_id),
  INDEX appointments_service_idx (service_id),
  INDEX appointments_created_idx (created_at)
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
