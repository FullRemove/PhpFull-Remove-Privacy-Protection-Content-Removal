import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import {
  createZipArchiveFromDirectory,
  validateHostingerBundle,
} from './prepare-hostinger.mjs';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(THIS_DIR, '..');

test('php-backend files and built dist/ satisfy Hostinger MySQL utf8mb4, PHP 8.0+, cron secret, and LiteSpeed .htaccess rules', () => {
  const phpBackendDir = path.join(ROOT_DIR, 'php-backend');
  const distDir = path.join(ROOT_DIR, 'dist');

  const walk = (baseDir: string, currentDir: string = baseDir): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const abs = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        out.push(...walk(baseDir, abs));
      } else if (entry.isFile()) {
        out.push(path.relative(baseDir, abs).replace(/\\/g, '/'));
      }
    }
    return out;
  };

  // Validate php-backend source files directly (even if dist/ has not been built yet)
  const phpSchemaSql = fs.readFileSync(path.join(phpBackendDir, 'schema.sql'), 'utf8');
  const phpBootstrapPhp = fs.readFileSync(path.join(phpBackendDir, 'api/_lib/bootstrap.php'), 'utf8');
  const phpHtaccess = fs.readFileSync(path.join(phpBackendDir, '.htaccess'), 'utf8');
  const phpConfig = fs.readFileSync(path.join(phpBackendDir, 'config.php'), 'utf8');
  const phpCron = fs.readFileSync(path.join(phpBackendDir, 'api/cron/watchlist-sweep.php'), 'utf8');

  assert.equal(phpConfig.includes("'CRON_SECRET'"), true, 'config.php must define CRON_SECRET');
  assert.equal(
    phpConfig.includes("'ALERT_STAFF_EMAILS'"),
    true,
    'config.php must define ALERT_STAFF_EMAILS'
  );
  assert.equal(
    phpCron.includes('hash_equals(') && phpCron.includes("PHP_SAPI === 'cli'"),
    true,
    'cron/watchlist-sweep.php must support CLI and constant-time hash_equals HTTP token verification'
  );
  assert.equal(
    phpSchemaSql.includes('id_document_vault_id') &&
      phpSchemaSql.includes('face_photo_vault_id') &&
      phpSchemaSql.includes("`kyc_status` ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending'"),
    true,
    'schema.sql must include encrypted KYC vault columns and kyc_status'
  );
  assert.equal(
    fs.existsSync(path.join(phpBackendDir, 'api/kyc-file-download.php')),
    true,
    'api/kyc-file-download.php must exist'
  );
  assert.equal(
    fs.existsSync(path.join(phpBackendDir, 'api/staff/kyc-review.php')),
    true,
    'api/staff/kyc-review.php must exist'
  );
  const phpSystemHealthPath = path.join(phpBackendDir, 'api/system/health.php');
  assert.equal(fs.existsSync(phpSystemHealthPath), true, 'api/system/health.php must exist');
  const phpSystemHealth = fs.readFileSync(phpSystemHealthPath, 'utf8');
  assert.equal(
    phpSystemHealth.includes('Cache-Control: no-store') &&
      phpSystemHealth.includes("'server_time'") &&
      phpSystemHealth.includes("'session_valid'") &&
      phpSystemHealth.includes("'session_status'"),
    true,
    'api/system/health.php must emit non-cacheable status, time, and session checks'
  );
  assert.equal(
    fs.existsSync(path.join(phpBackendDir, 'api/auth/demo.php')),
    false,
    'api/auth/demo.php must be deleted completely'
  );
  const phpConfigLocalExample = fs.readFileSync(
    path.join(phpBackendDir, 'config.local.php.example'),
    'utf8'
  );
  assert.equal(
    !phpConfigLocalExample.includes('ALLOW_DEMO_LOGIN') &&
      !phpConfig.includes('ALLOW_DEMO_LOGIN') &&
      !phpSchemaSql.includes('sara@example.com') &&
      !phpSchemaSql.includes('ops@fremove.com') &&
      phpSchemaSql.includes('fullremove2026@gmail.com') &&
      phpConfigLocalExample.includes("'ALLOW_DEV_LOGIN_CODE' => false") &&
      phpConfigLocalExample.includes("'SMTP_HOST' => 'smtp.hostinger.com'") &&
      phpConfigLocalExample.includes("'SMTP_PORT' => 465") &&
      phpConfigLocalExample.includes("'CRON_SECRET' => ''"),
    true,
    'php-backend must exclude demo shortcuts/seed accounts, keep fullremove2026@gmail.com Core Admin, and preconfigure Hostinger SMTP'
  );
  const phpAuthVerify = fs.readFileSync(path.join(phpBackendDir, 'api/auth/verify.php'), 'utf8');
  assert.equal(
    phpSchemaSql.includes('`failed_attempts` INT UNSIGNED NOT NULL DEFAULT 0') &&
      phpAuthVerify.includes('failed_attempts') &&
      phpAuthVerify.includes('otp_invalidated_max_attempts'),
    true,
    'schema.sql and auth/verify.php must enforce per-email failed_attempts OTP lockout'
  );
  const phpGammalLib = fs.readFileSync(path.join(phpBackendDir, 'api/_lib/gammal.php'), 'utf8');
  const phpGammalWebhook = fs.readFileSync(path.join(phpBackendDir, 'api/gammal-webhook.php'), 'utf8');
  assert.equal(
    phpConfig.includes("'GAMMAL_PROJECT_ID'") &&
      phpConfigLocalExample.includes("'GAMMAL_PROJECT_ID'") &&
      phpGammalLib.includes('OPENSSL_ALGO_SHA256') &&
      phpGammalLib.includes("!== 'RS256'") &&
      phpGammalWebhook.includes('gammal_verify_rs256_jwt'),
    true,
    'Gammal Tech PHP integration must configure GAMMAL_PROJECT_ID and strictly verify RS256 signatures'
  );
  assert.equal(
    phpHtaccess.includes('RewriteRule ^api/gammal-webhook/?$ api/gammal-webhook.php'),
    true,
    '.htaccess must rewrite extensionless /api/gammal-webhook to api/gammal-webhook.php'
  );

  const srcValidation = validateHostingerBundle({
    schemaSql: phpSchemaSql,
    bootstrapPhp: phpBootstrapPhp,
    htaccessContent: phpHtaccess,
    distRelativePaths: ['index.html', ...walk(phpBackendDir)],
  });
  assert.deepEqual(srcValidation, { ok: true, errors: [] });

  // Verify root .htaccess & Git deploy configuration for direct Hostinger Git deploy to public_html/
  const rootHtaccessPath = path.join(ROOT_DIR, '.htaccess');
  assert.equal(fs.existsSync(rootHtaccessPath), true, 'root .htaccess must exist for Hostinger Git deploy');
  const rootHtaccess = fs.readFileSync(rootHtaccessPath, 'utf8');
  assert.equal(
    rootHtaccess.includes('RewriteRule ^api/(.+)$ php-backend/api/$1 [L,QSA]') &&
      rootHtaccess.includes('RewriteRule ^api/gammal-webhook/?$ php-backend/api/gammal-webhook.php [L,QSA]') &&
      rootHtaccess.includes('RewriteRule ^$ dist/index.html [L]') &&
      rootHtaccess.includes('RewriteRule ^ dist/index.html [L]') &&
      rootHtaccess.includes('RewriteRule ^assets/(.+)$ dist/assets/$1 [L]') &&
      !/^\s*Options\s+-Indexes\b/im.test(rootHtaccess) &&
      !/^\s*RewriteBase\s+\/\s*$/im.test(rootHtaccess),
    true,
    'root .htaccess must safely route /api/* -> php-backend/api/* and SPA assets -> dist/ for Git deploy'
  );
  assert.equal(
    phpBootstrapPhp.includes("$parentDir . '/config.local.php'"),
    true,
    'bootstrap.php must support config.local.php in both php-backend/ and public_html/ root'
  );
  assert.equal(
    phpConfig.includes("'u356028330_fremove'") && phpConfigLocalExample.includes("'u356028330_fremove'"),
    true,
    'php-backend config templates should reference database u356028330_fremove cleanly'
  );
  const rootGitignore = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf8');
  assert.equal(
    !rootGitignore.split(/\r?\n/).includes('dist/') &&
      rootGitignore.includes('config.local.php') &&
      rootGitignore.includes('php-backend/config.local.php'),
    true,
    '.gitignore must allow compiled dist/ for Hostinger Git deploy while excluding config.local.php secrets'
  );

  // Validate built dist/ when present
  if (fs.existsSync(distDir)) {
    const result = validateHostingerBundle({
      schemaSql: fs.readFileSync(path.join(distDir, 'schema.sql'), 'utf8'),
      bootstrapPhp: fs.readFileSync(path.join(distDir, 'api/_lib/bootstrap.php'), 'utf8'),
      htaccessContent: fs.readFileSync(path.join(distDir, '.htaccess'), 'utf8'),
      distRelativePaths: walk(distDir),
    });
    assert.deepEqual(result, { ok: true, errors: [] });

    const distIndexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    const distSwJs = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8');
    for (const lazyPrefix of [
      'WorkspacePage-',
      'StaffPage-',
      'PlatformOpsPage-',
      'AuditActivityChartSection-',
      'vendor-d3-',
      'jspdf.',
      'html2canvas-',
      'caseReportPdf-',
      'portalTranslations-',
    ]) {
      assert.equal(
        distIndexHtml.includes(lazyPrefix),
        false,
        `dist/index.html must not eagerly load ${lazyPrefix}`
      );
    }
    for (const swExcludedPrefix of [
      'StaffPage-',
      'PlatformOpsPage-',
      'AuditActivityChartSection-',
      'vendor-d3-',
      'jspdf.',
      'html2canvas-',
      'caseReportPdf-',
    ]) {
      assert.equal(
        distSwJs.includes(swExcludedPrefix),
        false,
        `dist/sw.js initial precache must exclude ${swExcludedPrefix}`
      );
    }
  }
});

test('validateHostingerBundle rejects indexed utf8mb4 VARCHAR(255) columns, : never, and unsafe .htaccess directives', () => {
  const badResult = validateHostingerBundle({
    schemaSql:
      'CREATE TABLE IF NOT EXISTS `broken` (`email` VARCHAR(255) NOT NULL, PRIMARY KEY (`email`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    bootstrapPhp: '<?php function json_response(array $p): never { exit; }',
    htaccessContent: 'Options -Indexes\nRewriteBase /\n',
    distRelativePaths: ['index.html'],
  });

  assert.equal(badResult.ok, false);
  assert.equal(
    badResult.errors.some((e) => e.includes('indexes VARCHAR(255) column "email"')),
    true
  );
  assert.equal(
    badResult.errors.some((e) => e.includes(': never')),
    true
  );
  assert.equal(
    badResult.errors.some((e) => e.includes('Options -Indexes')),
    true
  );
  assert.equal(
    badResult.errors.some((e) => e.includes('RewriteBase /')),
    true
  );
});

test('createZipArchiveFromDirectory preserves dotfiles like .htaccess at archive root', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-zip-test-'));
  const sampleDir = path.join(tmpRoot, 'sample');
  fs.mkdirSync(path.join(sampleDir, 'api/_lib'), { recursive: true });
  fs.writeFileSync(path.join(sampleDir, '.htaccess'), 'IndexIgnore *\n');
  fs.writeFileSync(path.join(sampleDir, 'index.html'), '<!doctype html><title>Test</title>');
  fs.writeFileSync(path.join(sampleDir, 'api/_lib/.htaccess'), 'Require all denied\n');

  const outZip = path.join(tmpRoot, 'out.zip');
  const stats = createZipArchiveFromDirectory(sampleDir, outZip);
  assert.equal(stats.fileCount, 3);
  assert.equal(fs.existsSync(outZip), true);

  // Verify ZIP entries cleanly using Python's built-in zipfile module
  const entriesRaw = execFileSync(
    'python3',
    ['-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); print("\\n".join(sorted(z.namelist())))', outZip],
    { encoding: 'utf8' }
  );
  const entries = entriesRaw.trim().split(/\r?\n/);
  assert.deepEqual(entries, ['.htaccess', 'api/_lib/.htaccess', 'index.html']);

  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  const pngSignature = '89504e470d0a1a0a';
  assert.equal(buf.subarray(0, 8).toString('hex'), pngSignature, `${filePath} must be a valid PNG`);
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${filePath} must have IHDR chunk`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('public/manifest.json, PWA icons, and index.html metadata meet installability requirements', () => {
  const publicDir = path.join(ROOT_DIR, 'public');
  const manifestPath = path.join(publicDir, 'manifest.json');
  assert.equal(fs.existsSync(manifestPath), true, 'public/manifest.json must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.id, '/');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(typeof manifest.name === 'string' && manifest.name.length > 0);
  assert.ok(
    typeof manifest.short_name === 'string' &&
      manifest.short_name.length > 0 &&
      manifest.short_name.length <= 12,
    'short_name should stay concise (<= 12 chars) to avoid home screen truncation'
  );
  assert.match(manifest.theme_color, /^#[0-9A-Fa-f]{6}$/);
  assert.match(manifest.background_color, /^#[0-9A-Fa-f]{6}$/);

  const icons: Array<{ src: string; sizes: string; type: string; purpose?: string }> = manifest.icons || [];
  assert.ok(icons.length >= 5, 'manifest must define complete any + maskable icon entries');

  for (const icon of icons) {
    assert.ok(icon.src.startsWith('/'), `icon src must start with /: ${icon.src}`);
    const rel = icon.src.replace(/^\/+/, '');
    const iconFile = path.join(publicDir, rel);
    assert.equal(fs.existsSync(iconFile), true, `Referenced icon file missing: public/${rel}`);
    assert.notEqual(icon.purpose, 'any maskable', 'Never combine "any maskable" on one icon entry');
    if (icon.type === 'image/png') {
      const [wStr, hStr] = icon.sizes.split('x');
      const dims = readPngDimensions(iconFile);
      assert.equal(dims.width, Number(wStr), `Width mismatch for ${rel}`);
      assert.equal(dims.height, Number(hStr), `Height mismatch for ${rel}`);
    }
  }

  const anySizes = new Set(icons.filter((i) => i.purpose === 'any').map((i) => i.sizes));
  const maskableSizes = new Set(icons.filter((i) => i.purpose === 'maskable').map((i) => i.sizes));
  assert.ok(anySizes.has('192x192') && anySizes.has('512x512'), '192x192 and 512x512 "any" icons required');
  assert.ok(
    maskableSizes.has('192x192') && maskableSizes.has('512x512'),
    '192x192 and 512x512 "maskable" icons required'
  );

  // Verify iOS apple-touch-icon.png (180x180 PNG) and index.html tags
  const appleTouchPath = path.join(publicDir, 'apple-touch-icon.png');
  assert.equal(fs.existsSync(appleTouchPath), true, 'public/apple-touch-icon.png must exist');
  assert.deepEqual(readPngDimensions(appleTouchPath), { width: 180, height: 180 });

  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<link rel="manifest" href="/manifest.json"'), 'index.html must link /manifest.json');
  assert.ok(
    indexHtml.includes('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'),
    'index.html must link 180x180 apple-touch-icon.png'
  );
  assert.ok(indexHtml.includes('name="theme-color"'), 'index.html must set theme-color');
});

