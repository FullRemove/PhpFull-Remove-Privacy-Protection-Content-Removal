import crypto from 'node:crypto';
import { normalizeGammalPayload, type GammalVerifiedTokenPayload } from './gammalPay';

export interface VerifyRs256JwtOptions {
  token: string;
  publicKeyPem: string;
  nowEpochSec?: number;
  clockSkewSec?: number;
}

export type VerifyRs256JwtResult =
  | { ok: true; payload: GammalVerifiedTokenPayload }
  | { ok: false; error: string; code: 'malformed_jwt' | 'unsupported_alg' | 'invalid_signature' | 'expired_token' | 'token_not_yet_valid' | 'missing_public_key' };

function decodeBase64UrlToBuffer(segment: string): Buffer | null {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) {
    return null;
  }
  const padded = segment + '='.repeat((4 - (segment.length % 4)) % 4);
  const b64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  try {
    return Buffer.from(b64, 'base64');
  } catch {
    return null;
  }
}

/**
 * Strictly verifies an RS256-signed JWT from Gammal Tech using RSA-SHA256 public key cryptography.
 * Rejects `alg: "none"`, symmetric HS256 downgrade attacks, expired tokens, and tampered signatures.
 */
export function verifyGammalRs256Jwt(opts: VerifyRs256JwtOptions): VerifyRs256JwtResult {
  const token = String(opts.token || '').trim();
  const pem = String(opts.publicKeyPem || '').trim();
  if (!pem || !pem.includes('BEGIN PUBLIC KEY')) {
    return {
      ok: false,
      code: 'missing_public_key',
      error: 'Gammal Tech RSA public key is unavailable.',
    };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      code: 'malformed_jwt',
      error: 'Payment token is not a valid 3-segment JWT.',
    };
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const headerBuf = decodeBase64UrlToBuffer(headerB64);
  const payloadBuf = decodeBase64UrlToBuffer(payloadB64);
  const sigBuf = decodeBase64UrlToBuffer(sigB64);

  if (!headerBuf || !payloadBuf || !sigBuf || sigBuf.length === 0) {
    return {
      ok: false,
      code: 'malformed_jwt',
      error: 'Payment token contains invalid Base64URL segments.',
    };
  }

  let header: Record<string, unknown>;
  let rawPayload: Record<string, unknown>;
  try {
    const parsedHeader = JSON.parse(headerBuf.toString('utf8'));
    const parsedPayload = JSON.parse(payloadBuf.toString('utf8'));
    if (!parsedHeader || typeof parsedHeader !== 'object' || !parsedPayload || typeof parsedPayload !== 'object') {
      return {
        ok: false,
        code: 'malformed_jwt',
        error: 'Payment token JSON envelope is invalid.',
      };
    }
    header = parsedHeader as Record<string, unknown>;
    rawPayload = parsedPayload as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      code: 'malformed_jwt',
      error: 'Payment token header or payload could not be parsed.',
    };
  }

  if (String(header.alg || '') !== 'RS256') {
    return {
      ok: false,
      code: 'unsupported_alg',
      error: 'Unsupported JWT signing algorithm; RS256 is strictly required.',
    };
  }

  const signingInput = `${headerB64}.${payloadB64}`;
  let verified = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(signingInput);
    verifier.end();
    verified = verifier.verify(pem, sigBuf);
  } catch {
    verified = false;
  }

  if (!verified) {
    return {
      ok: false,
      code: 'invalid_signature',
      error: 'Invalid RS256 JWT cryptographic signature.',
    };
  }

  const now = typeof opts.nowEpochSec === 'number' ? opts.nowEpochSec : Math.floor(Date.now() / 1000);
  const skew = typeof opts.clockSkewSec === 'number' ? opts.clockSkewSec : 60;

  if (typeof rawPayload.exp === 'number' && now - skew > rawPayload.exp) {
    return {
      ok: false,
      code: 'expired_token',
      error: 'Payment JWT has expired.',
    };
  }

  if (typeof rawPayload.nbf === 'number' && now + skew < rawPayload.nbf) {
    return {
      ok: false,
      code: 'token_not_yet_valid',
      error: 'Payment JWT is not yet valid.',
    };
  }

  return {
    ok: true,
    payload: normalizeGammalPayload(rawPayload),
  };
}
