-- Run once against the application database to enable admin editing of the
-- contact section, its image, and the FAQs.
ALTER TABLE catalog_images
  MODIFY category ENUM('services', 'medicines', 'contact') NOT NULL;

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

ALTER TABLE clinic_contact_info
  ADD COLUMN IF NOT EXISTS business_hours VARCHAR(100) NOT NULL DEFAULT '9:00am - 4:00pm';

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
