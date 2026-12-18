DELIMITER $$
CREATE PROCEDURE sp_record_failed_login(
  IN p_profile_id CHAR(36),
  IN p_identifier VARCHAR(254),
  IN p_ip_address VARCHAR(45)
)
BEGIN
  DECLARE v_attempts INT DEFAULT 0;
  DECLARE v_locked_until TIMESTAMP;
 
  INSERT INTO login_attempts (profile_id, identifier, ip_address, successful)
  VALUES (p_profile_id, LEFT(COALESCE(p_identifier, ''), 254),
          LEFT(COALESCE(p_ip_address, ''), 45), FALSE);
 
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
END$$
DELIMITER ;

