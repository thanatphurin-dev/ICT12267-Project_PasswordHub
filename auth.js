// ============================================================
//  PasswordHub — Frontend Auth (API Client)
//  ทุก function คุยกับ backend ผ่าน /api/*
// ============================================================

// ---------- API helper ----------
async function api(method, path, body) {
  try {
    const opts = {
      method: method,
      headers: { 'Accept': 'application/json' },
      credentials: 'same-origin'
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    const data = await res.json().catch(() => ({ ok: false, msg: 'Invalid JSON response' }));
    return data;
  } catch (e) {
    console.error('[api]', method, path, e);
    return { ok: false, msg: 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ (กรุณารัน node server.js)' };
  }
}

// ---------- Auth ----------
async function registerUser(username, email, password) {
  return await api('POST', '/api/auth/register', { username, email, password });
}

async function loginUser(username, password) {
  return await api('POST', '/api/auth/login', { username, password });
}

async function verifyMFALogin(username, code) {
  return await api('POST', '/api/auth/mfa-verify', { code });
}

async function getCurrentUser() {
  const res = await api('GET', '/api/auth/me');
  if (!res.ok) return null;
  return res.user;
}

async function logoutApi() {
  return await api('POST', '/api/auth/logout');
}

function logout() {
  logoutApi().finally(() => {
    window.location.href = 'index.html';
  });
}

// ---------- MFA ----------
async function setupMFA() {
  return await api('POST', '/api/mfa/setup');
}

async function confirmEnableMFA(code) {
  return await api('POST', '/api/mfa/confirm', { code });
}

async function disableMFA() {
  return await api('POST', '/api/mfa/disable');
}

// ---------- Vault ----------
async function vaultList() {
  return await api('GET', '/api/vault');
}

async function vaultAdd(site, user, pass, notes) {
  return await api('POST', '/api/vault', { site, user, pass, notes });
}

async function vaultUpdate(id, patch) {
  return await api('PUT', '/api/vault/' + id, patch);
}

async function vaultDelete(id) {
  return await api('DELETE', '/api/vault/' + id);
}

// ---------- UI helpers ----------
function togglePassword(id, btn) {
  var el = document.getElementById(id);
  if (!el) return;
  var show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  if (btn) btn.textContent = show ? '\u{1F648}' : '\u{1F441}';
}

function showMsg(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = 'login-message ' + (type || '');
}

// Local TOTP compute (for profile setup "current code" display)
var B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Decode(str) {
  var bits = '';
  for (var i = 0; i < str.length; i++) { var v = B32.indexOf(str[i].toUpperCase()); if (v >= 0) bits += v.toString(2).padStart(5, '0'); }
  var bytes = [];
  for (var j = 0; j + 8 <= bits.length; j += 8) bytes.push(parseInt(bits.substr(j, 8), 2));
  return new Uint8Array(bytes);
}

async function computeTOTP(secretB32, timeStep) {
  if (!window.crypto || !window.crypto.subtle) return '000000';
  if (timeStep === undefined) timeStep = Math.floor(Date.now() / 1000 / 30);
  try {
    var key = await crypto.subtle.importKey('raw', base32Decode(secretB32), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    var buf = new ArrayBuffer(8);
    new DataView(buf).setUint32(4, timeStep, false);
    var sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
    var off = sig[sig.length - 1] & 0x0f;
    var code = ((sig[off] & 0x7f) << 24 | sig[off + 1] << 16 | sig[off + 2] << 8 | sig[off + 3]) % 1000000;
    return code.toString().padStart(6, '0');
  } catch (e) { return '000000'; }
}
