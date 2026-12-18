DELIMITER $$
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
END$$
DELIMITER ;
