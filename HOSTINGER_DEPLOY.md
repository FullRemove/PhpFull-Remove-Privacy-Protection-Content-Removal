# Deploying Full Remove on Hostinger Hosting

> **Important Note on Hostinger Git Deployment:**
> Do **not** point Hostinger **Shared Hosting Git Deployment** directly at the raw source repository into `public_html/`. Shared PHP hosting does not run `npm run build`, so cloning raw source files exposes Vite's dev `index.html` (`/src/main.tsx`) instead of the compiled bundle. Instead, use **Option A (Hostinger Shared Hosting — PHP 8+ & MySQL)** via `npm run build:hostinger` or **Option B (Hostinger Node.js Web App)**.

---

## Option A — Hostinger Shared Hosting (PHP 8.0–8.3 & MySQL) *(Recommended)*

### Step 1: Build & Package the Hostinger Archive Locally
Run:
```bash
npm install
npm run build:hostinger
```
This compiles the frontend, copies the PHP backend + assets into `dist/`, validates MySQL `schema.sql` & `.htaccess` compatibility, and creates **`hostinger-public_html.zip`** at the project root with every dotfile (`.htaccess`, `api/_lib/.htaccess`, `vault/.htaccess`) intact at the root of the ZIP.

### Step 2: Create the MySQL Database & Import `schema.sql`
1. Log in to **hPanel** (`https://hpanel.hostinger.com`) → **Databases** → **Management**.
2. Create a MySQL database and user (host is `localhost`).
3. Click **Enter phpMyAdmin** → **Import** → select `dist/schema.sql` → click **Import**.
   *(All indexed `utf8mb4` columns use `VARCHAR(191)` so every table and `audit_logs` imports cleanly on MariaDB and MySQL without key-length errors.)*

### Step 3: Upload & Extract `hostinger-public_html.zip`
1. Open **hPanel** → **Files** → **File Manager** → `public_html/`.
2. Delete any default `default.php` file if present.
3. Upload **`hostinger-public_html.zip`**, right-click it → **Extract** directly into `.` (`public_html/`).
4. Ensure `public_html/vault/` has writable permissions (`755`).

### Step 4: Configure Database & Secrets (`config.local.php` or `config.php`)
Edit `public_html/config.php` — **or** create `public_html/config.local.php` returning only the overrides (`.htaccess` blocks HTTP access to both, and `config.local.php` prevents future updates from overwriting your live secrets):

```php
<?php
return [
    'DB_HOST' => 'localhost',
    'DB_PORT' => '3306',
    'DB_NAME' => 'u123456789_fullremove',
    'DB_USER' => 'u123456789_admin',
    'DB_PASS' => 'YOUR_MYSQL_PASSWORD',
    'VAULT_KEY' => 'replace-with-32-plus-char-random-secret',
    'GEMINI_API_KEY' => '',
    'ALLOW_DEMO_LOGIN' => false,
    'ALLOW_DEV_LOGIN_CODE' => false,
];
```

*(Optional SMTP for live email OTP codes: set `SMTP_HOST` to `smtp.hostinger.com`, `SMTP_PORT` to `465`, `SMTP_SECURE` to `true`, plus `SMTP_USER`, `SMTP_PASS`, and `FROM_EMAIL`.)*

### Step 5: Verify on Hostinger
1. In **hPanel** → **Advanced** → **PHP Configuration**, select **PHP 8.1, 8.2, or 8.3** (PHP 8.0+ is supported).
2. Enable SSL in **Security** → **SSL**.
3. Open `https://yourdomain.com/api/health.php` — verify `"ok": true`, `"db_connected": true`, `"schema_ready": true`, `"missing_tables": []`, and `"vault_writable": true`.
4. Confirm `https://yourdomain.com/config.php` returns **403 Forbidden**.

### Step 6: Configure Automated Watchlist Cron Job & Email Reappearance Alerts
The automated watchlist script (`public_html/api/cron/watchlist-sweep.php`) probes all monitored URLs (`monitoring_enabled = 1`) and dispatches SMTP reappearance alert emails whenever a previously resolved/closed/actioned link returns online.

1. **Configure SMTP & Alert Settings** in `public_html/config.local.php` (or `config.php`):
   - Set `'SMTP_HOST' => 'smtp.hostinger.com'`, `'SMTP_PORT' => '465'`, `'SMTP_SECURE' => true`, `'SMTP_USER'`, `'SMTP_PASS'`, and `'FROM_EMAIL'`.
   - Set `'CRON_SECRET'` to a strong random 32+ character token (required if triggering over HTTPS).
   - *(Optional)* Set `'ALERT_STAFF_EMAILS' => 'ops@yourdomain.com,security@yourdomain.com'` (if blank, alerts notify the case customer, assigned specialist, and active `owner`/`admin` staff accounts).
2. **Schedule via Hostinger hPanel Cron Jobs *(Recommended — PHP CLI)***:
   - Open **hPanel** → **Advanced** → **Cron Jobs** → **Custom** (`0 */6 * * *` to run every 6 hours).
   - Command (replace `u123456789` and `yourdomain.com` with your Hostinger account user & domain):
     ```bash
     /usr/bin/php /home/u123456789/domains/yourdomain.com/public_html/api/cron/watchlist-sweep.php
     ```
3. **Or trigger via Secret-Token-Protected HTTPS Request**:
   ```bash
   curl -fsS -X POST "https://yourdomain.com/api/cron/watchlist-sweep.php" \
     -H "X-Cron-Token: YOUR_CRON_SECRET"
   ```
   *(Tokens passed in URL query strings are intentionally rejected so secrets never appear in server access logs.)*

---

## Option B — Hostinger Node.js Web App Hosting

If deploying on a Hostinger **Node.js Web App** (Node 20+):
- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Environment variables:** `NODE_ENV=production`, `DATA_DIR=./.data`, `CRON_SECRET=...`, `WATCHLIST_INTERVAL_MINUTES=360`, `ALERT_STAFF_EMAILS=...`, plus SMTP/Vault variables from `.env.example`.

---

## Deployed `public_html/` Layout

```text
public_html/
├── .htaccess                        # LiteSpeed/Apache SPA routing, Auth header passthrough & file blocks
├── config.php                       # Server-side DB, VAULT_KEY, CRON_SECRET, GEMINI_API_KEY & SMTP config
├── config.local.php                 # (Optional) persistent credential overrides not overwritten by upgrades
├── schema.sql                       # MySQL/MariaDB 22-table schema + seed data (delete after import)
├── index.html
├── assets/
├── src/assets/images/
├── vault/
│   ├── .htaccess
│   └── index.html
└── api/
    ├── _lib/ (.htaccess, audit.php, bootstrap.php, domain.php)
    ├── cron/
    │   └── watchlist-sweep.php      # Secret-token & CLI automated watchlist probe + SMTP reappearance alerts
    ├── health.php                   # Full PHP/MySQL/schema/vault preflight diagnostics
    ├── auth/
    ├── staff/
    └── platform/
```
