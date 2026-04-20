// ============================================================
//  PasswordHub — Crypto Utilities (Server-side)
//  AES-256-GCM for vault encryption, TOTP for MFA
// ============================================================

const crypto = require('crypto');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');

// ---------- App Secret ----------
// ในโปรดักชันจริงควรเก็บใน env var — ที่นี่ generate และเก็บใน .secret file
const fs = require('fs');
const path = require('path');
const SECRET_FILE = path.join(__dirname, '.app-secret');

let APP_SECRET;
try {
  APP_SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();
  if (!APP_SECRET || APP_SECRET.length < 32) throw new Error('too short');
} catch {
  APP_SECRET = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, APP_SECRET, { mode: 0o600 });
  console.log('[crypto] Generated new app secret → .app-secret');
}

// Derive a 32-byte key from app secret (used for vault encryption)
const VAULT_KEY = crypto.scryptSync(APP_SECRET, 'passwordhub-vault-salt-v1', 32);

// ---------- AES-256-GCM ----------
function encrypt(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', VAULT_KEY, iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    encrypted_pass: ct.toString('base64'),
    auth_tag: tag.toString('base64')
  };
}

function decrypt({ encrypted_pass, iv, auth_tag }) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', VAULT_KEY, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(auth_tag, 'base64'));
  const pt = Buffer.concat([
    decipher.update(Buffer.from(encrypted_pass, 'base64')),
    decipher.final()
  ]);
  return pt.toString('utf8');
}

// ---------- TOTP (MFA) ----------
// Configure otplib
authenticator.options = { window: 1 }; // allow ±1 time step drift

function generateTOTPSecret() {
  return authenticator.generateSecret();
}

function verifyTOTP(secret, token) {
  if (!secret || !token) return false;
  try {
    return authenticator.check(String(token), secret);
  } catch {
    return false;
  }
}

function getTOTPUri(secret, username) {
  return authenticator.keyuri(username, 'PasswordHub', secret);
}

async function getTOTPQrCode(secret, username) {
  const uri = getTOTPUri(secret, username);
  return await QRCode.toDataURL(uri);
}

// ---------- Session secret ----------
function getSessionSecret() {
  return crypto.createHash('sha256').update(APP_SECRET + ':session').digest('hex');
}

module.exports = {
  encrypt,
  decrypt,
  generateTOTPSecret,
  verifyTOTP,
  getTOTPUri,
  getTOTPQrCode,
  getSessionSecret
};
