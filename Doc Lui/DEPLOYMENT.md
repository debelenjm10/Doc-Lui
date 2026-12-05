# Deployment and Backup Readiness

This project can run locally for a school demonstration. No hosting provider is required for local evaluation.

## Local demonstration

1. Install MySQL Server and create the schema with `mysql-schema.sql`.
2. Copy `.env.example` to `.env` and set the local MySQL connection and initial administrator values.
3. Run `npm ci`, then `npm run dev`.
4. Open `http://localhost:5173/Doc-Lui/`. The API runs on port 3001.
5. To test client email notifications and password resets, configure the SMTP variables in the server environment. Without SMTP, appointment changes still save and the interface tells the administrator that no email was sent.

## Production deployment checklist

The application is prepared for a same-origin Node deployment: `npm run build` creates the site, and `server.js` serves the built files under `/Doc-Lui/` when `NODE_ENV=production`.

- Use a production MySQL database and run `mysql-schema.sql` against it.
- Configure `NODE_ENV=production`, `PORT`, `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, and `APP_URL` in the hosting provider's secret/environment settings.
- Set `APP_URL` to the public site URL ending in `/Doc-Lui/`.
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` if password resets and appointment emails are required.
- Build with `npm ci` and `npm run build`, then start with `npm start`.
- Put the Node service behind the provider's HTTPS endpoint or a TLS reverse proxy. Keep the frontend and `/api` on the same origin so the session cookie works.
- Create the initial administrator through the `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_EMAIL`, and `BOOTSTRAP_ADMIN_PASSWORD` environment variables before the first start. Remove those bootstrap values after the administrator has been created.
- Never commit `.env`, passwords, or database dumps. Use a least-privilege MySQL account and the hosting provider's secret manager.
- If a database password was ever committed or shared, rotate it in MySQL; removing it from a template does not invalidate the old credential.
- Before a defense or release, verify signup, login, booking, admin decisions, rescheduling, client cancellation, email configuration behavior, password reset, and mobile layouts.

This is a deployment checklist, not a deployment to a hosting provider. Select a provider and confirm its MySQL, HTTPS, and backup features before going live.

## Create a local MySQL backup on Windows

The backup script uses MySQL's login-path store, so the password is not placed in the script or command line.

1. Add MySQL Server's `bin` directory to `PATH` so `mysql_config_editor` and `mysqldump` are available.
2. Create a login path. The command prompts for the database password:

   ```powershell
   mysql_config_editor set --login-path=doc-lui-backup --host=localhost --user=doc_lui_app --password
   ```

3. Run the backup script from the project directory:

   ```powershell
   .\scripts\backup-mysql.ps1
   ```

Backups are written to `backups\mysql\`, which is ignored by Git. To schedule it, create a daily task in Windows Task Scheduler that runs `powershell.exe` with `-NoProfile -File` followed by the full path to `scripts\backup-mysql.ps1`. Keep copies somewhere separate from the computer that hosts MySQL, and periodically test restoring a backup to a separate database.

For a hosted database, use the provider's managed backup feature or schedule backups in a protected environment. Do not copy production data into a public repository.
