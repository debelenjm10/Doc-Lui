USE doc_lui;

ALTER TABLE appointments
  ADD COLUMN pet_id CHAR(36) NULL,
  ADD INDEX appointments_pet_idx (pet_id),
  ADD CONSTRAINT appointments_pet_fk
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE SET NULL;
    
    SHOW CREATE TABLE appointments;