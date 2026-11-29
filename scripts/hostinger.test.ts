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

  const srcValidation = validateHostingerBundle({
    schemaSql: phpSchemaSql,
    bootstrapPhp: phpBootstrapPhp,
    htaccessContent: phpHtaccess,
    distRelativePaths: ['index.html', ...walk(phpBackendDir)],
  });
  assert.deepEqual(srcValidation, { ok: true, errors: [] });

  // Validate built dist/ when present
  if (fs.existsSync(distDir)) {
    const result = validateHostingerBundle({
      schemaSql: fs.readFileSync(path.join(distDir, 'schema.sql'), 'utf8'),
      bootstrapPhp: fs.readFileSync(path.join(distDir, 'api/_lib/bootstrap.php'), 'utf8'),
      htaccessContent: fs.readFileSync(path.join(distDir, '.htaccess'), 'utf8'),
      distRelativePaths: walk(distDir),
    });
    assert.deepEqual(result, { ok: true, errors: [] });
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
