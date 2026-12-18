DELIMITER $$
CREATE PROCEDURE sp_cleanup_expired_tokens()
BEGIN
  DELETE FROM password_resets WHERE expires_at <= CURRENT_TIMESTAMP;
  DELETE FROM web_sessions    WHERE expires_at <= CURRENT_TIMESTAMP;
END$$
DELIMITER ;
