DELIMITER $$
CREATE TRIGGER appointments_before_update
BEFORE UPDATE ON appointments
FOR EACH ROW BEGIN
  IF NEW.status NOT IN ('Declined', 'Cancelled')
     AND appointment_has_active_conflict(
           NEW.service_id, NEW.appointment_date, NEW.appointment_time, NEW.id
         ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
        'This service is already booked at the requested date and time.';
  END IF;
END$$
DELIMITER ;
