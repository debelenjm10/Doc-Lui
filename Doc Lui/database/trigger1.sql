-- Supporting function (used by both booking triggers)
DELIMITER $$
CREATE FUNCTION appointment_has_active_conflict(
  p_service_id CHAR(36),
  p_appointment_date DATE,
  p_appointment_time TIME,
  p_exclude_id CHAR(36)
) RETURNS TINYINT(1)
  NOT DETERMINISTIC
  READS SQL DATA
BEGIN
  DECLARE conflict_count INT;
  SELECT COUNT(*) INTO conflict_count
  FROM appointments
  WHERE service_id = p_service_id
    AND appointment_date = p_appointment_date
    AND appointment_time = p_appointment_time
    AND status NOT IN ('Declined', 'Cancelled')
    AND (p_exclude_id IS NULL OR id <> p_exclude_id);
  RETURN conflict_count > 0;
END$$
 
-- Trigger
CREATE TRIGGER appointments_before_insert
BEFORE INSERT ON appointments
FOR EACH ROW
BEGIN
  IF NEW.status NOT IN ('Declined', 'Cancelled')
     AND appointment_has_active_conflict(
           NEW.service_id, NEW.appointment_date, NEW.appointment_time, NULL
         ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
  'This service is already booked at the requested date and time.';
  END IF;
END$$
DELIMITER ;
