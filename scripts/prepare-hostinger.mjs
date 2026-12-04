import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');

/**
 * @param {{ schemaSql: string; bootstrapPhp: string; htaccessContent: string; distRelativePaths: string[] }} input
 * @returns {{ ok: boolean; errors: string[] }}
 */
export function validateHostingerBundle(input) {
  /** @type {string[]} */
  const errors = [];

  const requiredFiles = [
    'index.html',
    '.htaccess',
    'config.php',
    'config.local.php.example',
    'schema.sql',
    'api/health.php',
    'api/system/health.php',
    'api/kyc-file-download.php',
    'api/billing-receipt-download.php',
    'api/billing-gammal-config.php',
    'api/billing-gammal-checkout.php',
    'api/billing-gammal-verify.php',
    'api/gammal-webhook.php',
    'api/_lib/bootstrap.php',
    'api/_lib/audit.php',
    'api/_lib/domain.php',
    'api/_lib/gammal.php',
    'api/_lib/.htaccess',
    'api/cron/watchlist-sweep.php',
    'api/staff/kyc-review.php',
    'api/staff/audit-activity.php',
    'api/staff/domain-intel.php',
    'api/platform/audit-logs.php',
    'vault/.htaccess',
    'vault/index.html',
  ];

  const pathSet = new Set(input.distRelativePaths.map((p) => p.replace(/\\/g, '/')));
  for (const rel of requiredFiles) {
    if (!pathSet.has(rel)) {
      errors.push(`Missing required Hostinger file in dist/: ${rel}`);
    }
  }

  // Verify no indexed VARCHAR(>191) column in utf8mb4 schema.sql
  const createTableRegex = /CREATE TABLE IF NOT EXISTS `([^`]+)`\s*\(([\s\S]*?)\)\s*ENGINE=/gi;
  let tableMatch;
  while ((tableMatch = createTableRegex.exec(input.schemaSql)) !== null) {
    const tableName = tableMatch[1];
    const body = tableMatch[2];
    const colLengths = new Map();
    const colRegex = /`([^`]+)`\s+VARCHAR\((\d+)\)/gi;
    let colMatch;
    while ((colMatch = colRegex.exec(body)) !== null) {
      colLengths.set(colMatch[1], Number(colMatch[2]));
    }
    const keyRegex = /(?:PRIMARY\s+KEY|(?:UNIQUE\s+)?KEY\s+`[^`]+`)\s*\(([^)]+)\)/gi;
    let keyMatch;
    while ((keyMatch = keyRegex.exec(body)) !== null) {
      const cols = keyMatch[1]
        .split(',')
        .map((part) => part.replace(/`/g, '').trim().replace(/\(\d+\)$/, ''));
      for (const colName of cols) {
        const len = colLengths.get(colName);
        if (typeof len === 'number' && len > 191) {
          errors.push(
            `schema.sql table "${tableName}" indexes VARCHAR(${len}) column "${colName}" (>191 utf8mb4 MySQL/MariaDB safe limit)`
          );
        }
      }
    }
  }

  // Verify PHP 8.0 compatibility (avoid PHP 8.1+ : never return type)
  if (/function\s+\w+\([^)]*\)\s*:\s*never\b/.test(input.bootstrapPhp)) {
    errors.push('bootstrap.php uses PHP 8.1+ ": never" return type which fails on PHP 8.0');
  }

  // Verify Apache/LiteSpeed portability in .htaccess
  if (/^\s*Options\s+-Indexes\b/im.test(input.htaccessContent)) {
    errors.push('.htaccess uses "Options -Indexes" which can trigger HTTP 500 on restricted hosts (use "IndexIgnore *")');
  }
  if (/^\s*RewriteBase\s+\/\s*$/im.test(input.htaccessContent)) {
    errors.push('.htaccess hardcodes "RewriteBase /" which breaks subdirectory/staging deploys');
  }
  if (!/config\(\\\.local\)\?\\\.php(\(\\\.example\)\?)?|config\\\.php/.test(input.htaccessContent)) {
    errors.push('.htaccess does not deny direct access to config.php');
  }
  if (!/RewriteRule\s+\^api\/gammal-webhook\/\?\$\s+api\/gammal-webhook\.php/i.test(input.htaccessContent)) {
    errors.push('.htaccess does not rewrite /api/gammal-webhook to api/gammal-webhook.php');
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

/**
 * @param {string} baseDir
 * @param {string} [currentDir]
 * @returns {string[]}
 */
function collectFilesRecursive(baseDir, currentDir = baseDir) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  /** @type {string[]} */
  const results = [];
  for (const entry of entries) {
    const abs = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(baseDir, abs));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, abs).replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

// CRC32 implementation for standard ZIP archives
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/**
 * @param {Buffer} buf
 * @returns {number}
 */
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * @param {string} sourceDir
 * @param {string} outputZipPath
 * @returns {{ fileCount: number; zipBytes: number }}
 */
export function createZipArchiveFromDirectory(sourceDir, outputZipPath) {
  const relFiles = collectFilesRecursive(sourceDir);
  /** @type {Buffer[]} */
  const localChunks = [];
  /** @type {Buffer[]} */
  const centralChunks = [];
  let offset = 0;

  for (const rel of relFiles) {
    const fileBuf = fs.readFileSync(path.join(sourceDir, rel));
    const compressed = zlib.deflateRawSync(fileBuf, { level: 6 });
    const nameBuf = Buffer.from(rel, 'utf8');
    const crc = crc32(fileBuf);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed: 2.0
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(fileBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra length

    localChunks.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5421, 14); // mod date
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(fileBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuffer = Buffer.concat(centralChunks);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(relFiles.length, 8);
  endRecord.writeUInt16LE(relFiles.length, 10);
  endRecord.writeUInt32LE(centralDirBuffer.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  const finalZip = Buffer.concat([...localChunks, centralDirBuffer, endRecord]);
  fs.writeFileSync(outputZipPath, finalZip);
  return { fileCount: relFiles.length, zipBytes: finalZip.length };
}

function main() {
  const distDir = path.join(ROOT_DIR, 'dist');
  if (!fs.existsSync(distDir)) {
    console.error('dist/ directory not found. Run "npm run build" first.');
    process.exit(1);
  }

  const distPaths = collectFilesRecursive(distDir);
  const schemaPath = path.join(distDir, 'schema.sql');
  const bootstrapPath = path.join(distDir, 'api/_lib/bootstrap.php');
  const htaccessPath = path.join(distDir, '.htaccess');

  const check = validateHostingerBundle({
    schemaSql: fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf8') : '',
    bootstrapPhp: fs.existsSync(bootstrapPath) ? fs.readFileSync(bootstrapPath, 'utf8') : '',
    htaccessContent: fs.existsSync(htaccessPath) ? fs.readFileSync(htaccessPath, 'utf8') : '',
    distRelativePaths: distPaths,
  });

  if (!check.ok) {
    console.error('Hostinger package preflight failed:');
    for (const err of check.errors) {
      console.error('  - ' + err);
    }
    process.exit(1);
  }

  const outZip = path.join(ROOT_DIR, 'hostinger-public_html.zip');
  const { fileCount, zipBytes } = createZipArchiveFromDirectory(distDir, outZip);
  const mb = (zipBytes / (1024 * 1024)).toFixed(2);
  console.log(`Hostinger package ready: ${outZip} (${fileCount} files including .htaccess dotfiles, ${mb} MB).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
