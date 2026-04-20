// ============================================================
//  PasswordHub — Express Server
//  Node.js + Express + File-based JSON DB + AES-256-GCM + TOTP
// ============================================================

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = require('./db');
const { encrypt, decrypt, generateTOTPSecret, verifyTOTP, getTOTPQrCode, getSessionSecret } = require('./crypto-utils');

const PORT = process.env.PORT || 3000;
const app = express();

// ---------- Middleware ----------
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.use(session({
  secret: getSessionSecret(),
  name: 'pwhub.sid',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,      // set true if behind HTTPS
    maxAge: 24 * 60 * 60 * 1000  // 24h
  }
}));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Simple request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api')) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} (${Date.now() - start}ms)`);
    }
  });
  next();
});

// ---------- Auth middleware ----------
function requireLogin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ ok: false, msg: 'กรุณาเข้าสู่ระบบ' });
  }
  next();
}

// ---------- Seed demo account ----------
(function seedDemo() {
  const existing = db.getUserByUsername('admin');
  if (!existing) {
    db.insertUser({
      username: 'admin',
      email: 'admin@passwordhub.demo',
      password_hash: bcrypt.hashSync('@uKiT68004235', 10)
    });
    console.log('[seed] Created demo account: admin / @uKiT68004235');
  }
})();

// ============ API: AUTH ============

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if (!username || !email || !password)
      return res.status(400).json({ ok: false, msg: 'กรุณากรอกข้อมูลให้ครบ' });
    if (username.trim().length < 3)
      return res.status(400).json({ ok: false, msg: 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร' });
    if (password.length < 8)
      return res.status(400).json({ ok: false, msg: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ ok: false, msg: 'อีเมลไม่ถูกต้อง' });

    const exists = db.getUserByUsername(username);
    if (exists) return res.status(409).json({ ok: false, msg: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว' });

    const user = db.insertUser({
      username: username.trim(),
      email: email.trim(),
      password_hash: bcrypt.hashSync(password, 10)
    });

    // Auto-login
    req.session.userId = user.id;
    req.session.username = user.username;

    res.json({
      ok: true,
      msg: 'สมัครสมาชิกสำเร็จ!',
      user: { id: user.id, username: user.username, email: user.email, mfaEnabled: false }
    });
  } catch (e) {
    console.error('[register]', e);
    res.status(500).json({ ok: false, msg: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password)
      return res.status(400).json({ ok: false, msg: 'กรุณากรอกข้อมูลให้ครบ' });

    const user = db.getUserByUsername(username);
    if (!user) return res.status(401).json({ ok: false, msg: 'ไม่พบชื่อผู้ใช้นี้ในระบบ' });

    if (!bcrypt.compareSync(password, user.password_hash))
      return res.status(401).json({ ok: false, msg: 'รหัสผ่านไม่ถูกต้อง' });

    if (user.mfa_enabled && user.mfa_secret) {
      // Store pending userId in session, but don't grant access yet
      req.session.pendingUserId = user.id;
      return res.json({ ok: true, needMFA: true, msg: 'กรุณากรอกรหัส MFA 6 หลัก' });
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({
      ok: true,
      needMFA: false,
      msg: 'เข้าสู่ระบบสำเร็จ!',
      user: { id: user.id, username: user.username, email: user.email, mfaEnabled: false }
    });
  } catch (e) {
    console.error('[login]', e);
    res.status(500).json({ ok: false, msg: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
  }
});

// POST /api/auth/mfa-verify
app.post('/api/auth/mfa-verify', (req, res) => {
  try {
    const { code } = req.body || {};
    const pendingUserId = req.session.pendingUserId;
    if (!pendingUserId) return res.status(400).json({ ok: false, msg: 'ไม่มีการล็อกอินรอยืนยัน' });

    const user = db.getUserById(pendingUserId);
    if (!user || !user.mfa_secret) return res.status(400).json({ ok: false, msg: 'ไม่พบข้อมูล MFA' });

    if (!verifyTOTP(user.mfa_secret, code))
      return res.status(401).json({ ok: false, msg: 'รหัส MFA ไม่ถูกต้อง' });

    // Promote pending to real session
    req.session.userId = user.id;
    req.session.username = user.username;
    delete req.session.pendingUserId;

    res.json({
      ok: true,
      msg: 'เข้าสู่ระบบสำเร็จ!',
      user: { id: user.id, username: user.username, email: user.email, mfaEnabled: true }
    });
  } catch (e) {
    console.error('[mfa-verify]', e);
    res.status(500).json({ ok: false, msg: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์' });
  }
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) console.error('[logout]', err);
    res.clearCookie('pwhub.sid');
    res.json({ ok: true, msg: 'ออกจากระบบแล้ว' });
  });
});

// GET /api/auth/me
app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ ok: false, msg: 'ยังไม่ได้เข้าสู่ระบบ' });
  const user = db.getUserById(req.session.userId);
  if (!user) { req.session.destroy(() => {}); return res.status(401).json({ ok: false, msg: 'ไม่พบผู้ใช้' }); }
  res.json({
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      mfaEnabled: !!user.mfa_enabled,
      createdAt: user.created_at
    }
  });
});

// ============ API: MFA ============

// POST /api/mfa/setup — generate secret + QR, store as pending
app.post('/api/mfa/setup', requireLogin, async (req, res) => {
  try {
    const user = db.getUserById(req.session.userId);
    const secret = generateTOTPSecret();
    const qr = await getTOTPQrCode(secret, user.username);
    db.updateUser(user.id, { mfa_secret_pending: secret });
    res.json({ ok: true, secret, qr });
  } catch (e) {
    console.error('[mfa-setup]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถสร้าง MFA secret ได้' });
  }
});

// POST /api/mfa/confirm — verify code against pending secret, then enable
app.post('/api/mfa/confirm', requireLogin, (req, res) => {
  try {
    const { code } = req.body || {};
    const user = db.getUserById(req.session.userId);
    const pending = user.mfa_secret_pending;
    if (!pending) return res.status(400).json({ ok: false, msg: 'กรุณาสร้าง MFA ก่อน' });
    if (!verifyTOTP(pending, code))
      return res.status(401).json({ ok: false, msg: 'รหัสไม่ถูกต้อง กรุณาลองใหม่' });

    db.updateUser(user.id, {
      mfa_enabled: 1,
      mfa_secret: pending,
      mfa_secret_pending: null
    });
    res.json({ ok: true, msg: 'เปิดใช้ MFA สำเร็จ!' });
  } catch (e) {
    console.error('[mfa-confirm]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถยืนยัน MFA ได้' });
  }
});

// POST /api/mfa/disable
app.post('/api/mfa/disable', requireLogin, (req, res) => {
  db.updateUser(req.session.userId, {
    mfa_enabled: 0,
    mfa_secret: null,
    mfa_secret_pending: null
  });
  res.json({ ok: true, msg: 'ปิด MFA แล้ว' });
});

// ============ API: VAULT ============

// GET /api/vault — list entries (decrypted for current user)
app.get('/api/vault', requireLogin, (req, res) => {
  try {
    const entries = db.listVaultByUser(req.session.userId);
    const decrypted = entries.map(e => {
      let pass = '';
      try { pass = decrypt({ encrypted_pass: e.encrypted_pass, iv: e.iv, auth_tag: e.auth_tag }); }
      catch { pass = ''; }
      return {
        id: e.id,
        site: e.site_name,
        user: e.site_username,
        pass: pass,
        notes: e.notes,
        created: e.created_at,
        updated: e.updated_at
      };
    });
    res.json({ ok: true, entries: decrypted });
  } catch (e) {
    console.error('[vault-list]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถดึงข้อมูล Vault ได้' });
  }
});

// POST /api/vault — add new entry
app.post('/api/vault', requireLogin, (req, res) => {
  try {
    const { site, user, pass, notes } = req.body || {};
    if (!site || !user || !pass)
      return res.status(400).json({ ok: false, msg: 'กรอกข้อมูลให้ครบ (site, user, pass)' });

    const enc = encrypt(pass);
    const entry = db.insertVault({
      user_id: req.session.userId,
      site_name: site,
      site_username: user,
      encrypted_pass: enc.encrypted_pass,
      iv: enc.iv,
      auth_tag: enc.auth_tag,
      notes: notes || ''
    });

    res.json({
      ok: true,
      msg: 'บันทึกลง Vault แล้ว',
      entry: { id: entry.id, site, user, pass, notes: entry.notes, created: entry.created_at }
    });
  } catch (e) {
    console.error('[vault-add]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถบันทึกได้' });
  }
});

// PUT /api/vault/:id — update
app.put('/api/vault/:id', requireLogin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { site, user, pass, notes } = req.body || {};
    const existing = db.getVaultById(id, req.session.userId);
    if (!existing) return res.status(404).json({ ok: false, msg: 'ไม่พบรายการนี้' });

    const patch = {};
    if (site !== undefined) patch.site_name = site;
    if (user !== undefined) patch.site_username = user;
    if (pass !== undefined) {
      const enc = encrypt(pass);
      patch.encrypted_pass = enc.encrypted_pass;
      patch.iv = enc.iv;
      patch.auth_tag = enc.auth_tag;
    }
    if (notes !== undefined) patch.notes = notes;

    const updated = db.updateVault(id, req.session.userId, patch);
    res.json({ ok: true, msg: 'แก้ไขแล้ว', entry: updated });
  } catch (e) {
    console.error('[vault-update]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถแก้ไขได้' });
  }
});

// DELETE /api/vault/:id
app.delete('/api/vault/:id', requireLogin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const ok = db.deleteVault(id, req.session.userId);
    if (!ok) return res.status(404).json({ ok: false, msg: 'ไม่พบรายการนี้' });
    res.json({ ok: true, msg: 'ลบแล้ว' });
  } catch (e) {
    console.error('[vault-delete]', e);
    res.status(500).json({ ok: false, msg: 'ไม่สามารถลบได้' });
  }
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ...db.stats(), uptime: process.uptime() });
});

// ============ STATIC FILES ============
// Serve HTML/CSS/JS from project root (แต่ห้ามเข้าถึงไฟล์สำคัญ)
const BLOCK_FILES = ['database.json', '.app-secret', 'package.json', 'package-lock.json', 'server.js', 'db.js', 'crypto-utils.js'];
app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase().replace(/^\//, '');
  if (BLOCK_FILES.some(f => reqPath === f.toLowerCase())) {
    return res.status(403).send('Forbidden');
  }
  next();
});
app.use(express.static(__dirname, {
  extensions: ['html'],
  index: 'index.html'
}));

// 404 fallback
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, msg: 'API endpoint not found' });
  }
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║       PasswordHub Server — Ready                     ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║  URL:  http://localhost:${PORT}                          ║`);
  console.log(`║  DB:   ${path.basename(db.DB_FILE).padEnd(46)}║`);
  console.log(`║  Demo: admin / @uKiT68004235                         ║`);
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log('');
});
