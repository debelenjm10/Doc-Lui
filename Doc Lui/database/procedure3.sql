DELIMITER $$
CREATE PROCEDURE sp_reset_failed_login(IN p_profile_id CHAR(36))
BEGIN
  DELETE FROM account_locks WHERE profile_id = p_profile_id;
END$$
DELIMITER ;
