// ============================================================
//  PasswordHub — File-based JSON Database
//  ข้อมูลเก็บใน database.json (ไฟล์จริงบนเครื่อง ไม่ใช่ browser)
//  Atomic write ป้องกันข้อมูลเสียหาย
// ============================================================

const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.json');
const DB_TEMP = path.join(__dirname, 'database.tmp.json');

// ---------- Initial schema ----------
function emptyDB() {
  return {
    version: 1,
    users: [],         // {id, username, email, password_hash, mfa_enabled, mfa_secret, created_at}
    vault: [],         // {id, user_id, site_name, site_username, encrypted_pass, iv, auth_tag, notes, created_at, updated_at}
    counters: { userId: 0, vaultId: 0 }
  };
}

// ---------- Load / Save ----------
let _cache = null;

function load() {
  if (_cache) return _cache;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      _cache = JSON.parse(raw);
      // Basic shape check
      if (!_cache.users || !_cache.vault || !_cache.counters) {
        console.warn('[DB] Corrupt database, re-initializing');
        _cache = emptyDB();
        save();
      }
    } else {
      _cache = emptyDB();
      save();
    }
  } catch (e) {
    console.error('[DB] Load error:', e.message);
    _cache = emptyDB();
    save();
  }
  return _cache;
}

function save() {
  if (!_cache) return;
  const data = JSON.stringify(_cache, null, 2);
  // Atomic write: write to temp, then rename
  fs.writeFileSync(DB_TEMP, data, 'utf8');
  fs.renameSync(DB_TEMP, DB_FILE);
}

// ---------- Users ----------
function getUserByUsername(username) {
  const db = load();
  const key = username.trim().toLowerCase();
  return db.users.find(u => u.username === key) || null;
}

function getUserById(id) {
  const db = load();
  return db.users.find(u => u.id === id) || null;
}

function insertUser(user) {
  const db = load();
  db.counters.userId++;
  const newUser = {
    id: db.counters.userId,
    username: user.username.toLowerCase(),
    email: user.email,
    password_hash: user.password_hash,
    mfa_enabled: 0,
    mfa_secret: null,
    mfa_secret_pending: null,
    created_at: new Date().toISOString()
  };
  db.users.push(newUser);
  save();
  return newUser;
}

function updateUser(id, patch) {
  const db = load();
  const idx = db.users.findIndex(u => u.id === id);
  if (idx === -1) return null;
  db.users[idx] = Object.assign({}, db.users[idx], patch);
  save();
  return db.users[idx];
}

// ---------- Vault ----------
function listVaultByUser(userId) {
  const db = load();
  return db.vault.filter(v => v.user_id === userId);
}

function insertVault(entry) {
  const db = load();
  db.counters.vaultId++;
  const now = new Date().toISOString();
  const newEntry = {
    id: db.counters.vaultId,
    user_id: entry.user_id,
    site_name: entry.site_name,
    site_username: entry.site_username,
    encrypted_pass: entry.encrypted_pass,
    iv: entry.iv,
    auth_tag: entry.auth_tag,
    notes: entry.notes || '',
    created_at: now,
    updated_at: now
  };
  db.vault.push(newEntry);
  save();
  return newEntry;
}

function updateVault(id, userId, patch) {
  const db = load();
  const idx = db.vault.findIndex(v => v.id === id && v.user_id === userId);
  if (idx === -1) return null;
  patch.updated_at = new Date().toISOString();
  db.vault[idx] = Object.assign({}, db.vault[idx], patch);
  save();
  return db.vault[idx];
}

function deleteVault(id, userId) {
  const db = load();
  const before = db.vault.length;
  db.vault = db.vault.filter(v => !(v.id === id && v.user_id === userId));
  const removed = before !== db.vault.length;
  if (removed) save();
  return removed;
}

function getVaultById(id, userId) {
  const db = load();
  return db.vault.find(v => v.id === id && v.user_id === userId) || null;
}

// ---------- Stats ----------
function stats() {
  const db = load();
  return {
    users: db.users.length,
    vault_entries: db.vault.length,
    db_file: DB_FILE
  };
}

module.exports = {
  load,
  save,
  getUserByUsername,
  getUserById,
  insertUser,
  updateUser,
  listVaultByUser,
  insertVault,
  updateVault,
  deleteVault,
  getVaultById,
  stats,
  DB_FILE
};
