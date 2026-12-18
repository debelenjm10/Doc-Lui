-- 1. Roles
CREATE ROLE IF NOT EXISTS 'doc_lui_dba_role', 'doc_lui_app_role',
                          'doc_lui_staff_role', 'doc_lui_backup_role';
 
-- 2. Owner / DBA: full control, but only inside doc_lui
GRANT ALL PRIVILEGES ON doc_lui.* TO 'doc_lui_dba_role';
 
-- 3. Web application: reads and writes, no DDL
GRANT SELECT, INSERT, UPDATE ON doc_lui.profiles     TO 'doc_lui_app_role';
GRANT SELECT, INSERT, UPDATE ON doc_lui.appointments TO 'doc_lui_app_role';
GRANT SELECT, INSERT, UPDATE ON doc_lui.services     TO 'doc_lui_app_role';
GRANT SELECT, INSERT, UPDATE, DELETE ON doc_lui.medicines      TO 'doc_lui_app_role';
GRANT SELECT, INSERT, UPDATE, DELETE ON doc_lui.catalog_images TO 'doc_lui_app_role';
GRANT SELECT, INSERT, UPDATE, DELETE ON doc_lui.web_sessions   TO 'doc_lui_app_role';
GRANT SELECT, INSERT, DELETE ON doc_lui.password_resets TO 'doc_lui_app_role';
GRANT SELECT, INSERT         ON doc_lui.login_attempts  TO 'doc_lui_app_role';
GRANT SELECT ON doc_lui.account_locks            TO 'doc_lui_app_role';
GRANT SELECT ON doc_lui.appointment_status_audit TO 'doc_lui_app_role';
GRANT EXECUTE ON doc_lui.* TO 'doc_lui_app_role';
 
-- 4. Staff: read-only, password hashes hidden
GRANT SELECT ON doc_lui.appointments               TO 'doc_lui_staff_role';
GRANT SELECT ON doc_lui.services                   TO 'doc_lui_staff_role';
GRANT SELECT ON doc_lui.medicines                  TO 'doc_lui_staff_role';
GRANT SELECT ON doc_lui.appointment_status_audit   TO 'doc_lui_staff_role';
GRANT SELECT (id, username, email, role, phone, address, created_at)
  ON doc_lui.profiles TO 'doc_lui_staff_role';
GRANT EXECUTE ON FUNCTION doc_lui.appointment_has_active_conflict
  TO 'doc_lui_staff_role';
 
-- 5. Backup job: read everything, change nothing
GRANT SELECT, SHOW VIEW, TRIGGER, EVENT, LOCK TABLES
  ON doc_lui.* TO 'doc_lui_backup_role';
GRANT SHOW_ROUTINE ON *.* TO 'doc_lui_backup_role';
 
-- 6. Users (replace the placeholder passwords)
CREATE USER IF NOT EXISTS 'doc_lui_owner'@'localhost'
  IDENTIFIED BY 'Change_Me_Owner_1!'
  PASSWORD EXPIRE INTERVAL 90 DAY
  FAILED_LOGIN_ATTEMPTS 5 PASSWORD_LOCK_TIME 1;
CREATE USER IF NOT EXISTS 'doc_lui_web'@'localhost'
  IDENTIFIED BY 'Change_Me_Web_1!';
CREATE USER IF NOT EXISTS 'doc_lui_staff'@'localhost'
  IDENTIFIED BY 'Change_Me_Staff_1!'
  PASSWORD EXPIRE INTERVAL 90 DAY
  FAILED_LOGIN_ATTEMPTS 5 PASSWORD_LOCK_TIME 1;
CREATE USER IF NOT EXISTS 'doc_lui_backup'@'localhost'
  IDENTIFIED BY 'Change_Me_Backup_1!';
 
-- 7. Assign roles and make them active at login
GRANT 'doc_lui_dba_role'    TO 'doc_lui_owner'@'localhost';
GRANT 'doc_lui_app_role'    TO 'doc_lui_web'@'localhost';
GRANT 'doc_lui_staff_role'  TO 'doc_lui_staff'@'localhost';
GRANT 'doc_lui_backup_role' TO 'doc_lui_backup'@'localhost';
SET DEFAULT ROLE 'doc_lui_dba_role'    TO 'doc_lui_owner'@'localhost';
SET DEFAULT ROLE 'doc_lui_app_role'    TO 'doc_lui_web'@'localhost';
SET DEFAULT ROLE 'doc_lui_staff_role'  TO 'doc_lui_staff'@'localhost';
SET DEFAULT ROLE 'doc_lui_backup_role' TO 'doc_lui_backup'@'localhost';
 
-- 8. REVOKE examples
-- A staff member leaves the clinic: remove the role, then the account
REVOKE 'doc_lui_staff_role' FROM 'doc_lui_staff'@'localhost';
-- (re-grant if needed: GRANT 'doc_lui_staff_role' TO 'doc_lui_staff'@'localhost';)
-- Tighten the web account: it must never remove uploaded catalog images

REVOKE DELETE ON doc_lui.catalog_images FROM 'doc_lui_app_role';
