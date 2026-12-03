# Deploying Full Remove on Hostinger Hosting

Full Remove runs on **Hostinger Shared PHP Hosting (PHP 8.0–8.3 & MySQL)** via **Git Deployment directly to `public_html`** OR via **ZIP Archive upload (`hostinger-public_html.zip`)**.

---

## Option A — Hostinger Git Deployment to `public_html` *(PHP 8+ & MySQL)*

1. In **hPanel** (`https://hpanel.hostinger.com`), open **Websites → fremove.com → Manage → Advanced → Git**.
2. Connect GitHub repository **`PhpFull-Remove-Privacy-Protection-Content-Removal`**, branch **`main`**, and set the deployment directory to **`public_html`**.
   - Root `.htaccess` automatically routes public traffic and SPA routes to compiled `dist/`, serves `/api/*` directly through `php-backend/api/*`, passes Bearer `Authorization` headers, and blocks HTTP access to `config*.php*`, `schema.sql`, `server.ts`, `DataDIR/`, and `vault/`.
3. Open **hPanel → Databases → phpMyAdmin** for database **`u356028330_fremove`**, click **Import**, and import **`php-backend/schema.sql`**.
4. In **hPanel → Files → File Manager**, copy **`php-backend/config.local.php.example`** to **`php-backend/config.local.php`** *(or `public_html/config.local.php`)* and fill in your secrets (neither file is overwritten by future Git pulls):
   - `'DB_NAME' => 'u356028330_fremove'`
   - `'DB_USER' => 'u356028330_fremove'` *(or your assigned MySQL user from hPanel → Databases)*
   - `'DB_PASS' => 'YOUR_MYSQL_PASSWORD'`
   - `'ALLOW_DEV_LOGIN_CODE' => false`
   - `'SMTP_HOST' => 'smtp.hostinger.com'`, `'SMTP_PORT' => 465`, `'SMTP_SECURE' => true`, `'SMTP_USER'`, `'SMTP_PASS'`, `'FROM_EMAIL'`
   - `'CRON_SECRET' => '<64-char random hex>'`
   - `'VAULT_KEY' => '<32+ char secret>'`
5. Ensure `public_html/php-backend/vault/` has writable permissions (`755`).
6. Verify `https://fremove.com/api/health.php` returns `"ok": true`, `"db_connected": true`, `"schema_ready": true`, `"missing_tables": []`, and `"vault_writable": true`, and confirm `https://fremove.com/php-backend/config.php` returns **403 Forbidden**.

> **Maintainer note:** Run `npm run build` before pushing commits to `main` so the compiled frontend in `dist/` stays up to date for shared PHP hosting.

---

## Option B — Prebuilt ZIP Upload (`hostinger-public_html.zip`)

1. Run:
   ```bash
   npm install
   npm run build:hostinger
   ```
2. Import `dist/schema.sql` into your Hostinger MySQL database (`u356028330_fremove`) via phpMyAdmin.
3. Upload **`hostinger-public_html.zip`** to `public_html/` and extract it directly into `.` (`public_html/`).
4. Create `public_html/config.local.php` with your MySQL, SMTP, `CRON_SECRET`, and `VAULT_KEY` settings.

---

## Automated Watchlist Cron Job (Hostinger hPanel → Advanced → Cron Jobs)

Schedule a Custom Cron Job (`0 */6 * * *`):
```bash
/usr/bin/php /home/u356028330/domains/fremove.com/public_html/php-backend/api/cron/watchlist-sweep.php
```
*(Or `/public_html/api/cron/watchlist-sweep.php` if extracted from ZIP.)*
