DELIMITER $$
CREATE TRIGGER appointments_status_audit
AFTER UPDATE ON appointments
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status
     OR OLD.appointment_date <> NEW.appointment_date
     OR OLD.appointment_time <> NEW.appointment_time THEN
    INSERT INTO appointment_status_audit (
      appointment_id, previous_status, new_status,
      previous_date, new_date, previous_time, new_time
    ) VALUES (
      NEW.id, OLD.status, NEW.status,
      OLD.appointment_date, NEW.appointment_date,
      OLD.appointment_time, NEW.appointment_time
    );
  END IF;
END$$
DELIMITER ;
