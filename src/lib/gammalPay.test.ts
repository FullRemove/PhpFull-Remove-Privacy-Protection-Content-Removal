import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildGammalCheckoutUrl,
  buildGammalDashboardSetupValues,
  evaluateGammalSettlement,
  extractInvoiceNumberFromText,
  parseGammalCallbackParams,
  parseGammalGatewayConfigResponse,
  summarizeGammalPublicKey,
} from './gammalPay';
import { verifyGammalRs256Jwt } from './gammalJwt';

function toB64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function signTestRs256Jwt(
  payload: Record<string, unknown>,
  privateKeyPem: string,
  header: Record<string, unknown> = { alg: 'RS256', typ: 'JWT' }
): string {
  const headerSeg = toB64Url(JSON.stringify(header));
  const payloadSeg = toB64Url(JSON.stringify(payload));
  const signingInput = `${headerSeg}.${payloadSeg}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const sig = signer.sign(privateKeyPem);
  return `${signingInput}.${toB64Url(sig)}`;
}

test('buildGammalCheckoutUrl encodes pid, amount, desc, currency, and callback safely', () => {
  const usdUrl = buildGammalCheckoutUrl({
    projectId: 'proj-fremove-01',
    amount: 450,
    description: 'Full Remove Invoice INV-2026-1003',
    currency: 'USD',
    callbackUrl: 'https://fremove.com/payment-success?invoice_id=inv-1',
  });
  const parsed = new URL(usdUrl);
  assert.equal(parsed.origin + parsed.pathname, 'https://api.gammal.tech/sdk/pay/link/');
  assert.equal(parsed.searchParams.get('pid'), 'proj-fremove-01');
  assert.equal(parsed.searchParams.get('amount'), '450');
  assert.equal(parsed.searchParams.get('currency'), 'USD');
  assert.equal(parsed.searchParams.get('desc'), 'Full Remove Invoice INV-2026-1003');
  assert.equal(
    parsed.searchParams.get('callback'),
    'https://fremove.com/payment-success?invoice_id=inv-1'
  );

  // EGP/omitted currency mode does not append USD currency param
  const egpUrl = buildGammalCheckoutUrl({
    projectId: 'proj-fremove-01',
    amount: 250,
    description: 'INV-2026-1004',
    currency: 'EGP',
    callbackUrl: 'https://fremove.com/payment-success',
    noFees: true,
  });
  const egpParsed = new URL(egpUrl);
  assert.equal(egpParsed.origin + egpParsed.pathname, 'https://api.gammal.tech/sdk/pay/link-no-fees/');
  assert.equal(egpParsed.searchParams.has('currency'), false);

  const prefixedParsed = new URL(
    buildGammalCheckoutUrl({
      projectId: ' #342 ',
      amount: 100,
      description: 'INV-2026-1005',
      currency: 'USD',
      callbackUrl: 'https://fremove.com/payment-success',
    })
  );
  assert.equal(prefixedParsed.searchParams.get('pid'), '342');

  assert.throws(
    () =>
      buildGammalCheckoutUrl({
        projectId: '',
        amount: 100,
        description: 'Test',
        callbackUrl: 'https://fremove.com/payment-success',
      }),
    /GAMMAL_PROJECT_ID/
  );
});

test('buildGammalDashboardSetupValues formats exact domain, callback, and webhook values', () => {
  const setup = buildGammalDashboardSetupValues('https://fremove.com');
  assert.equal(setup.projectName, 'Fremove');
  assert.equal(setup.publicProjectName, 'Fremove');
  assert.equal(setup.primaryDomain, 'fremove.com');
  assert.equal(setup.wwwDomain, 'www.fremove.com');
  assert.equal(setup.verificationFileUrl, 'https://fremove.com/gammal-tech.html');
  assert.equal(setup.loginCallbackUrl, 'https://fremove.com/auth/callback');
  assert.equal(setup.paymentCallbackUrl, 'https://fremove.com/payment-success');
  assert.equal(setup.webhookUrl, 'https://fremove.com/api/gammal-webhook');

  const wwwSetup = buildGammalDashboardSetupValues('https://www.dentaliraq.com');
  assert.equal(wwwSetup.primaryDomain, 'dentaliraq.com');
  assert.equal(wwwSetup.wwwDomain, 'www.dentaliraq.com');
});

test('extractInvoiceNumberFromText and parseGammalCallbackParams parse real callback URLs', () => {
  assert.equal(
    extractInvoiceNumberFromText('Full Remove Removal Invoice inv-2026-1042 settled'),
    'INV-2026-1042'
  );
  assert.equal(extractInvoiceNumberFromText('No invoice ref here'), null);

  const parsed = parseGammalCallbackParams(
    '?invoice_id=inv-88&status=success&txn=GT-TXN-9988&payment_token=abc.def.ghi'
  );
  assert.deepEqual(parsed, {
    paymentToken: 'abc.def.ghi',
    status: 'success',
    txn: 'GT-TXN-9988',
    invoiceId: 'inv-88',
    error: '',
  });
});

test('verifyGammalRs256Jwt verifies valid RS256 tokens and rejects tampered/alg=none/expired tokens', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const otherPair = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const now = 1796000000;
  const validJwt = signTestRs256Jwt(
    {
      txn: 'GT-TXN-775511',
      amount: 450,
      currency: 'USD',
      desc: 'Full Remove Invoice INV-2026-1003',
      email: 'client@example.com',
      iat: now - 10,
      exp: now + 300,
    },
    privateKey
  );

  const okRes = verifyGammalRs256Jwt({
    token: validJwt,
    publicKeyPem: publicKey,
    nowEpochSec: now,
  });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.payload.txn, 'GT-TXN-775511');
    assert.equal(okRes.payload.amount, 450);
    assert.equal(okRes.payload.currency, 'USD');
    assert.equal(okRes.payload.email, 'client@example.com');
  }

  // Tampered payload
  const parts = validJwt.split('.');
  const tamperedPayload = toB64Url(
    JSON.stringify({
      txn: 'GT-TXN-775511',
      amount: 1,
      currency: 'USD',
      exp: now + 300,
    })
  );
  const tamperedRes = verifyGammalRs256Jwt({
    token: `${parts[0]}.${tamperedPayload}.${parts[2]}`,
    publicKeyPem: publicKey,
    nowEpochSec: now,
  });
  assert.equal(tamperedRes.ok, false);
  if (!tamperedRes.ok) assert.equal(tamperedRes.code, 'invalid_signature');

  // Wrong RSA key
  const wrongKeyRes = verifyGammalRs256Jwt({
    token: validJwt,
    publicKeyPem: otherPair.publicKey,
    nowEpochSec: now,
  });
  assert.equal(wrongKeyRes.ok, false);
  if (!wrongKeyRes.ok) assert.equal(wrongKeyRes.code, 'invalid_signature');

  // Algorithm downgrade attack (alg: none)
  const algNoneToken = `${toB64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }))}.${parts[1]}.fake`;
  const algNoneRes = verifyGammalRs256Jwt({
    token: algNoneToken,
    publicKeyPem: publicKey,
    nowEpochSec: now,
  });
  assert.equal(algNoneRes.ok, false);
  if (!algNoneRes.ok) assert.equal(algNoneRes.code, 'unsupported_alg');

  // Expired JWT
  const expiredJwt = signTestRs256Jwt(
    {
      txn: 'GT-TXN-OLD',
      amount: 450,
      currency: 'USD',
      exp: now - 300,
    },
    privateKey
  );
  const expiredRes = verifyGammalRs256Jwt({
    token: expiredJwt,
    publicKeyPem: publicKey,
    nowEpochSec: now,
  });
  assert.equal(expiredRes.ok, false);
  if (!expiredRes.ok) assert.equal(expiredRes.code, 'expired_token');
});

test('evaluateGammalSettlement enforces duplicate txn idempotency and USD amount match', () => {
  assert.deepEqual(
    evaluateGammalSettlement({
      invoiceAmountUsd: 450,
      invoiceStatus: 'unpaid',
      verifiedTxn: 'GT-TXN-NEW',
      verifiedAmount: 450,
      verifiedCurrency: 'USD',
      existingPaymentReferences: ['CARD-4242-ABCD'],
    }),
    { action: 'settle', txn: 'GT-TXN-NEW' }
  );

  // Duplicate webhook replay must return already_processed instead of double-settling
  assert.deepEqual(
    evaluateGammalSettlement({
      invoiceAmountUsd: 450,
      invoiceStatus: 'paid',
      verifiedTxn: 'GT-TXN-DUP',
      verifiedAmount: 450,
      verifiedCurrency: 'USD',
      existingPaymentReferences: ['GT-TXN-DUP'],
    }),
    { action: 'already_processed', txn: 'GT-TXN-DUP' }
  );

  // Underpayment attack in USD is rejected
  const underpaid = evaluateGammalSettlement({
    invoiceAmountUsd: 450,
    invoiceStatus: 'unpaid',
    verifiedTxn: 'GT-TXN-CHEAP',
    verifiedAmount: 5,
    verifiedCurrency: 'USD',
    existingPaymentReferences: [],
  });
  assert.equal(underpaid.action, 'reject');
  if (underpaid.action === 'reject') assert.equal(underpaid.code, 'underpaid_usd');
});

test('parseGammalGatewayConfigResponse and summarizeGammalPublicKey normalize config and key states', () => {
  const { publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const cfg = parseGammalGatewayConfigResponse({
    configured: true,
    project_id: '#342',
    currency: 'usd',
    no_fees: true,
    public_key: publicKey,
    public_key_url: 'https://api.gammal.tech/api/token/public-key.php',
    verify_url: 'https://api.gammal.tech/sdk/pay/link/verify.php',
  });
  assert.deepEqual(cfg, {
    configured: true,
    projectId: '342',
    currency: 'USD',
    noFees: true,
    publicKey: publicKey.trim(),
    publicKeyUrl: 'https://api.gammal.tech/api/token/public-key.php',
    verifyUrl: 'https://api.gammal.tech/sdk/pay/link/verify.php',
  });

  const pemSummary = summarizeGammalPublicKey(cfg.publicKey, cfg.publicKeyUrl);
  assert.equal(pemSummary.hasPem, true);
  assert.equal(pemSummary.mode, 'pem_loaded');
  assert.equal(pemSummary.hostLabel, 'api.gammal.tech');
  assert.ok(pemSummary.preview.includes('…'));

  const remoteSummary = summarizeGammalPublicKey('', 'https://api.gammal.tech/api/token/public-key.php');
  assert.equal(remoteSummary.hasPem, false);
  assert.equal(remoteSummary.mode, 'remote_url');
  assert.equal(remoteSummary.hostLabel, 'api.gammal.tech');

  const unconfigured = parseGammalGatewayConfigResponse({ project_id: '' });
  assert.equal(unconfigured.configured, false);
  assert.equal(unconfigured.currency, 'USD');
});

