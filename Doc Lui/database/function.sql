USE doc_lui;
DROP FUNCTION IF EXISTS appointment_has_active_conflict;

DELIMITER $$
CREATE FUNCTION appointment_has_active_conflict(
  p_service_id CHAR(36),
  p_appointment_date DATE,
  p_appointment_time TIME,
  p_exclude_id CHAR(36)
) RETURNS TINYINT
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
DELIMITER ;
