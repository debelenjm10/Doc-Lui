-- Procedure called by the event
DELIMITER $$
CREATE PROCEDURE sp_cleanup_expired_tokens()
BEGIN
  DELETE FROM password_resets WHERE expires_at <= CURRENT_TIMESTAMP;
  DELETE FROM web_sessions    WHERE expires_at <= CURRENT_TIMESTAMP;
END$$
DELIMITER ;
 
-- Event
CREATE EVENT cleanup_expired_auth_tokens
ON SCHEDULE EVERY 1 DAY
STARTS '2026-12-06 13:17:55'
ON COMPLETION NOT PRESERVE
ENABLE
DO CALL sp_cleanup_expired_tokens();
