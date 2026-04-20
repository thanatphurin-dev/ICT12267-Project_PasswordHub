// ================= UTILITIES =================
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show ' + (type === 'error' ? 'error' : '');
    clearTimeout(t._tid);
    t._tid = setTimeout(() => { t.className = 'toast'; }, 2200);
}

// secure random integer in [0, max)
function secureRandomInt(max) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let x;
    do {
        crypto.getRandomValues(arr);
        x = arr[0];
    } while (x >= limit);
    return x % max;
}

function secureRandomChar(str) {
    return str[secureRandomInt(str.length)];
}

// ================= PASSWORD GENERATOR =================
function shuffleSecure(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = secureRandomInt(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function generatePassword() {
    const len = parseInt(document.getElementById('length').value);
    const useUpper = document.getElementById('upper').checked;
    const useLower = document.getElementById('lower').checked;
    const useNumber = document.getElementById('number').checked;
    const useSymbol = document.getElementById('symbol').checked;
    const excludeSimilar = document.getElementById('excludeSimilar').checked;
    const noRepeat = document.getElementById('noRepeat').checked;

    let upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let lower = 'abcdefghijklmnopqrstuvwxyz';
    let number = '0123456789';
    let symbol = '!@#$%^&*()_+-=[]{}<>?/';

    if (excludeSimilar) {
        upper = upper.replace(/[ILO]/g, '');
        lower = lower.replace(/[lo]/g, '');
        number = number.replace(/[01]/g, '');
    }

    const sets = [];
    if (useUpper) sets.push(upper);
    if (useLower) sets.push(lower);
    if (useNumber) sets.push(number);
    if (useSymbol) sets.push(symbol);

    const resultEl = document.getElementById('passwordResult');

    if (sets.length === 0) {
        resultEl.innerText = 'กรุณาเลือกอย่างน้อย 1 เงื่อนไข';
        showToast('เลือกเงื่อนไขอย่างน้อย 1 ข้อ', 'error');
        return;
    }

    const all = sets.join('');
    let chars = [];

    // ensure at least one of each chosen set
    sets.forEach(s => chars.push(secureRandomChar(s)));

    // fill the rest
    let attempts = 0;
    while (chars.length < len) {
        const c = secureRandomChar(all);
        if (noRepeat && chars.length > 0 && chars[chars.length - 1] === c) {
            attempts++;
            if (attempts > 200) break;
            continue;
        }
        chars.push(c);
    }

    chars = shuffleSecure(chars);

    // post-shuffle: avoid adjacent duplicates if requested
    if (noRepeat) {
        for (let i = 1; i < chars.length; i++) {
            if (chars[i] === chars[i - 1]) {
                for (let j = i + 1; j < chars.length; j++) {
                    if (chars[j] !== chars[i] && (j + 1 >= chars.length || chars[j + 1] !== chars[i])) {
                        [chars[i], chars[j]] = [chars[j], chars[i]];
                        break;
                    }
                }
            }
        }
    }

    const password = chars.join('');
    resultEl.innerText = password;
    resultEl.classList.remove('flash');
    void resultEl.offsetWidth;
    resultEl.classList.add('flash');

    updateEntropyDisplay(password, all.length);
}

function updateEntropyDisplay(password, charsetSize) {
    const bits = password.length * Math.log2(charsetSize);
    const entropyEl = document.getElementById('entropyValue');
    const fillEl = document.getElementById('entropyFill');
    const crackEl = document.getElementById('crackTime');
    if (!entropyEl) return;

    entropyEl.innerText = bits.toFixed(1) + ' bits';

    // map: 0 → 0%, 128 → 100%
    const pct = Math.min(100, (bits / 128) * 100);
    fillEl.style.width = pct + '%';

    // crack time at 1e11 guesses/sec (modern GPU rig)
    const guesses = Math.pow(2, bits) / 2;
    const seconds = guesses / 1e11;
    crackEl.innerText = formatTime(seconds);
}

function formatTime(seconds) {
    if (seconds < 1) return 'ทันที';
    if (seconds < 60) return seconds.toFixed(1) + ' วินาที';
    if (seconds < 3600) return (seconds / 60).toFixed(1) + ' นาที';
    if (seconds < 86400) return (seconds / 3600).toFixed(1) + ' ชั่วโมง';
    if (seconds < 31536000) return (seconds / 86400).toFixed(1) + ' วัน';
    const years = seconds / 31536000;
    if (years < 1000) return years.toFixed(1) + ' ปี';
    if (years < 1e6) return (years / 1000).toFixed(1) + ' พันปี';
    if (years < 1e9) return (years / 1e6).toFixed(1) + ' ล้านปี';
    if (years < 1e12) return (years / 1e9).toFixed(1) + ' พันล้านปี';
    return '∞ (ปลอดภัยสุด ๆ)';
}

function copyPassword() {
    const text = document.getElementById('passwordResult').innerText;
    if (!text || text.includes('กรุณา') || text.includes('กดปุ่ม')) {
        showToast('ยังไม่มีรหัสผ่านให้คัดลอก', 'error');
        return;
    }
    navigator.clipboard.writeText(text)
        .then(() => showToast('คัดลอกรหัสผ่านแล้ว ✓'))
        .catch(() => showToast('คัดลอกไม่สำเร็จ', 'error'));
}

// ================= STRENGTH CHECK =================
function checkStrength() {
    const p = document.getElementById('checkPassword').value;
    let score = 0;

    const c1 = p.length >= 8;
    const c2 = /[A-Z]/.test(p);
    const c3 = /[a-z]/.test(p);
    const c4 = /[0-9]/.test(p);
    const c5 = /[^A-Za-z0-9]/.test(p);

    if (c1) score++;
    if (c2) score++;
    if (c3) score++;
    if (c4) score++;
    if (c5) score++;

    markCondition('c1', c1);
    markCondition('c2', c2);
    markCondition('c3', c3);
    markCondition('c4', c4);
    markCondition('c5', c5);

    const text = document.getElementById('strengthText');
    const meter = document.getElementById('meterFill');

    const percent = score * 20;
    if (meter) meter.style.width = percent + '%';

    if (p.length === 0) {
        text.innerText = 'สถานะ: ยังไม่ได้กรอกข้อมูล';
        text.style.color = '#aaa';
    } else if (score <= 2) {
        text.innerText = 'สถานะ: Weak';
        text.style.color = '#ff4d6d';
    } else if (score <= 4) {
        text.innerText = 'สถานะ: Medium';
        text.style.color = '#ffb84d';
    } else {
        text.innerText = 'สถานะ: Strong';
        text.style.color = '#22c55e';
    }
}

function markCondition(id, ok) {
    const el = document.getElementById(id);
    if (!el) return;
    if (ok) {
        el.style.color = '#22c55e';
        el.style.borderColor = 'rgba(34,197,94,.4)';
        el.style.background = 'rgba(34,197,94,.08)';
    } else {
        el.style.color = '#b7c4df';
        el.style.borderColor = 'rgba(255,255,255,.08)';
        el.style.background = 'rgba(255,255,255,.04)';
    }
}

// ================= SCROLL BUTTON =================
window.addEventListener('scroll', function () {
    const btn = document.getElementById('topBtn');
    if (!btn) return;
    if (window.scrollY > 300) btn.classList.add('show');
    else btn.classList.remove('show');
});

// ================= SCROLL REVEAL =================
function initReveal() {
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add('visible');
                obs.unobserve(e.target);
            }
        });
    }, { threshold: 0.12 });
    els.forEach((el) => obs.observe(el));
}

// ================= NAV EFFECT =================
document.querySelectorAll('.dropdown-menu a').forEach(link => {
    link.addEventListener('click', function () {
        this.classList.add('flash-click');
        setTimeout(() => this.classList.remove('flash-click'), 400);
    });
});

// ================= PASSWORD MANAGER (VAULT) =================
// Vault ใช้ API บน server (AES-256-GCM encryption ที่ server)
// แต่ละ user มี vault แยก เชื่อมกับ session ที่ login

let vaultData = [];  // cached entries from server

async function unlockVault() {
    // Check if logged in
    const me = await getCurrentUser();
    const msgEl = document.getElementById('vaultMsg');
    msgEl.className = 'vault-msg'; msgEl.textContent = '';

    if (!me) {
        msgEl.textContent = 'กรุณาเข้าสู่ระบบก่อนใช้ Vault';
        msgEl.className = 'vault-msg error';
        showToast('กรุณา Login ก่อน', 'error');
        setTimeout(() => { window.location.href = 'login_new.html'; }, 1200);
        return;
    }

    // Load vault entries
    const res = await vaultList();
    if (!res.ok) {
        msgEl.textContent = res.msg || 'โหลด Vault ไม่สำเร็จ';
        msgEl.className = 'vault-msg error';
        return;
    }

    vaultData = res.entries || [];
    document.getElementById('vaultLock').style.display = 'none';
    document.getElementById('vaultOpen').style.display = 'grid';
    renderVault();
    showToast('เปิด Vault สำเร็จ (' + vaultData.length + ' รายการ)');
}

function lockVault() {
    vaultData = [];
    document.getElementById('vaultOpen').style.display = 'none';
    document.getElementById('vaultLock').style.display = 'block';
    showToast('ปิด Vault แล้ว');
}

async function resetVault() {
    if (!confirm('ต้องการลบรายการทั้งหมดใน Vault ของคุณใช่หรือไม่?\nการกระทำนี้ไม่สามารถย้อนกลับได้')) return;
    // Delete all entries one by one
    const res = await vaultList();
    if (res.ok && res.entries) {
        for (const e of res.entries) {
            await vaultDelete(e.id);
        }
    }
    vaultData = [];
    document.getElementById('vaultMsg').textContent = 'ลบทั้งหมดแล้ว';
    document.getElementById('vaultMsg').className = 'vault-msg success';
    showToast('Reset Vault สำเร็จ');
    renderVault();
}

async function updateVaultLockUI() {
    const me = await getCurrentUser();
    const title = document.getElementById('vaultLockTitle');
    const hint = document.getElementById('vaultLockHint');
    if (title) title.textContent = me ? 'เปิด Vault ของคุณ' : 'กรุณาเข้าสู่ระบบก่อน';
    if (hint) hint.textContent = me
        ? 'คลิกปุ่มด้านล่างเพื่อเปิด Vault ของคุณ'
        : 'Vault ต้องเข้าสู่ระบบก่อนถึงจะใช้งานได้';
}

async function addToVault() {
    const site = document.getElementById('newSite').value.trim();
    const user = document.getElementById('newUser').value.trim();
    const pass = document.getElementById('newPass').value;

    if (!site || !user || !pass) { showToast('กรอกข้อมูลให้ครบ', 'error'); return; }

    const res = await vaultAdd(site, user, pass, '');
    if (!res.ok) { showToast(res.msg || 'บันทึกไม่สำเร็จ', 'error'); return; }

    vaultData.push(res.entry);
    document.getElementById('newSite').value = '';
    document.getElementById('newUser').value = '';
    document.getElementById('newPass').value = '';
    renderVault();
    showToast('บันทึกลง Vault แล้ว');
}

async function deleteVaultItem(id) {
    if (!confirm('ลบรายการนี้?')) return;
    const res = await vaultDelete(id);
    if (!res.ok) { showToast(res.msg || 'ลบไม่สำเร็จ', 'error'); return; }
    vaultData = vaultData.filter(it => it.id !== id);
    renderVault();
    showToast('ลบแล้ว');
}

function copyVaultPass(id) {
    const item = vaultData.find(it => it.id === id);
    if (!item) return;
    navigator.clipboard.writeText(item.pass)
        .then(() => showToast('คัดลอกรหัสแล้ว'))
        .catch(() => showToast('คัดลอกไม่สำเร็จ', 'error'));
}

function toggleVaultPass(id, btn) {
    const span = document.getElementById('pwd-' + id);
    if (!span) return;
    const item = vaultData.find(it => it.id === id);
    if (!item) return;
    if (span.dataset.shown === '1') {
        span.textContent = '••••••••••••'; span.dataset.shown = '0'; btn.textContent = '👁';
    } else {
        span.textContent = item.pass; span.dataset.shown = '1'; btn.textContent = '🙈';
    }
}

function renderVault() {
    const list = document.getElementById('vaultList');
    const search = (document.getElementById('vaultSearch')?.value || '').toLowerCase();
    const countEl = document.getElementById('vaultCount');
    if (countEl) countEl.textContent = vaultData.length;

    const filtered = vaultData.filter(it =>
        it.site.toLowerCase().includes(search) || it.user.toLowerCase().includes(search)
    );

    if (filtered.length === 0) {
        list.innerHTML = '<div class="vault-empty">' + (vaultData.length === 0 ? '📭 ยังไม่มีรายการใน Vault' : '🔍 ไม่พบรายการที่ค้นหา') + '</div>';
        return;
    }

    list.innerHTML = filtered.map(it => `
        <div class="vault-item">
            <div class="vault-info-col">
                <div class="vault-site">
                    <span class="vault-site-icon">${escapeHtml(it.site.charAt(0).toUpperCase())}</span>
                    ${escapeHtml(it.site)}
                </div>
                <div class="vault-user">👤 ${escapeHtml(it.user)}</div>
                <div class="vault-pwd"><span id="pwd-${it.id}" data-shown="0">••••••••••••</span></div>
            </div>
            <div class="vault-actions">
                <button class="icon-btn" title="แสดง/ซ่อน" onclick="toggleVaultPass(${it.id}, this)">👁</button>
                <button class="icon-btn" title="คัดลอก" onclick="copyVaultPass(${it.id})">📋</button>
                <button class="icon-btn danger" title="ลบ" onclick="deleteVaultItem(${it.id})">🗑</button>
            </div>
        </div>
    `).join('');
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function fillFromGenerator() {
    const text = document.getElementById('passwordResult').innerText;
    if (!text || text.includes('กรุณา') || text.includes('กดปุ่ม')) {
        showToast('สร้างรหัสจาก Generator ก่อน', 'error');
        document.getElementById('generator').scrollIntoView({ behavior: 'smooth' });
        return;
    }
    document.getElementById('newPass').value = text;
    showToast('ใส่รหัสจาก Generator แล้ว');
}

function saveToVault() {
    if (!vaultKey) {
        showToast('กรุณาปลดล็อก Vault ก่อน', 'error');
        document.getElementById('manager').scrollIntoView({ behavior: 'smooth' });
        return;
    }
    fillFromGenerator();
    document.getElementById('manager').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => document.getElementById('newSite').focus(), 600);
}

// ================= CYBER PARTICLE NETWORK =================
function initCyberCanvas() {
    const canvas = document.getElementById('cyberCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w, h, particles;
    let mouse = { x: -1000, y: -1000 };

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        const count = Math.min(90, Math.floor((w * h) / 18000));
        particles = Array.from({ length: count }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4,
            r: Math.random() * 1.6 + 0.6
        }));
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });
    resize();

    function frame() {
        ctx.clearRect(0, 0, w, h);

        // update
        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > w) p.vx *= -1;
            if (p.y < 0 || p.y > h) p.vy *= -1;

            // mouse repel
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 14000) {
                const f = (14000 - d2) / 14000 * 0.08;
                p.x += dx * f / Math.sqrt(d2 + 1);
                p.y += dy * f / Math.sqrt(d2 + 1);
            }
        });

        // connections
        for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            for (let j = i + 1; j < particles.length; j++) {
                const b = particles[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 140) {
                    const alpha = (1 - dist / 140) * 0.35;
                    // gradient line
                    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
                    grad.addColorStop(0, `rgba(139, 92, 255, ${alpha})`);
                    grad.addColorStop(1, `rgba(0, 229, 212, ${alpha})`);
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 0.8;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        // particles
        particles.forEach(p => {
            ctx.beginPath();
            ctx.fillStyle = 'rgba(0, 229, 212, 0.85)';
            ctx.shadowColor = 'rgba(0, 229, 212, 0.9)';
            ctx.shadowBlur = 8;
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.shadowBlur = 0;

        requestAnimationFrame(frame);
    }
    frame();
}

// ================= CYBER CLOCK =================
function initCyberClock() {
    const el = document.getElementById('cyberClock');
    if (!el) return;
    function tick() {
        const d = new Date();
        el.textContent = d.toLocaleTimeString('en-GB');
    }
    tick();
    setInterval(tick, 1000);
}

// ================= CURSOR GLOW =================
function initCursorGlow() {
    const glow = document.getElementById('cursorGlow');
    if (!glow) return;
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let cx = mx, cy = my;

    document.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        glow.style.opacity = '1';
    });

    document.addEventListener('mouseleave', () => {
        glow.style.opacity = '0';
    });

    function animate() {
        cx += (mx - cx) * 0.12;
        cy += (my - cy) * 0.12;
        glow.style.left = cx + 'px';
        glow.style.top = cy + 'px';
        requestAnimationFrame(animate);
    }
    animate();
}

// ================= CARD MOUSE TRACK =================
function initCardTracking() {
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            card.style.setProperty('--mouse-x', x + '%');
            card.style.setProperty('--mouse-y', y + '%');
        });
    });
}

// ================= HERO TYPING ANIMATION =================
function initHeroTyping() {
    const el = document.getElementById('heroPassword');
    if (!el) return;
    const samples = [
        'A7#mQ2!pL9@x',
        'Sky!Walk_2026#',
        'BlueMoon#7River!9',
        'k9$Vn4@Lq2&Pm8X',
        'MyCat&Dog#2026!'
    ];
    let idx = 0;

    function typeWord(word, cb) {
        el.textContent = '';
        let i = 0;
        const tid = setInterval(() => {
            el.textContent = word.slice(0, ++i);
            if (i >= word.length) {
                clearInterval(tid);
                setTimeout(cb, 2200);
            }
        }, 70);
    }

    function eraseWord(cb) {
        const word = el.textContent;
        let i = word.length;
        const tid = setInterval(() => {
            el.textContent = word.slice(0, --i);
            if (i <= 0) {
                clearInterval(tid);
                cb();
            }
        }, 35);
    }

    function loop() {
        typeWord(samples[idx], () => {
            eraseWord(() => {
                idx = (idx + 1) % samples.length;
                loop();
            });
        });
    }
    loop();
}

// ================= ACTIVE NAV ON SCROLL =================
function initActiveNav() {
    const sections = document.querySelectorAll('section[id]');
    const navItems = document.querySelectorAll('.nav-item[href^="#"]');
    if (!sections.length) return;

    const obs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) {
                const id = e.target.id;
                navItems.forEach(n => {
                    if (n.getAttribute('href') === '#' + id) n.classList.add('active-link');
                    else n.classList.remove('active-link');
                });
            }
        });
    }, { rootMargin: '-40% 0px -50% 0px' });

    sections.forEach(s => obs.observe(s));
}

// ================= INIT =================
document.addEventListener('DOMContentLoaded', function () {
    initCyberCanvas();
    initCyberClock();
    initCursorGlow();
    initCardTracking();
    initHeroTyping();
    initActiveNav();

    // length slider live update
    const lenInput = document.getElementById('length');
    const lenVal = document.getElementById('lengthValue');
    if (lenInput && lenVal) {
        lenInput.addEventListener('input', () => {
            lenVal.textContent = lenInput.value;
        });
    }

    initReveal();
    updateVaultLockUI();

    // ===== LOGIN / PROFILE (ดึงจาก API) =====
    (async function setupAuthUI() {
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const profileMenu = document.getElementById('profileMenu');
        const profileAvatar = document.getElementById('profileAvatar');
        const profileNameEl = document.getElementById('profileName');
        const dropdownUserEl = document.getElementById('dropdownUser');
        const logoutBtn = document.getElementById('logoutBtn');

        let user = null;
        try { user = await getCurrentUser(); } catch (_) { user = null; }

        if (user) {
            if (loginBtn) loginBtn.style.display = 'none';
            if (registerBtn) registerBtn.style.display = 'none';
            if (profileMenu) profileMenu.style.display = 'block';
            if (profileAvatar) profileAvatar.textContent = user.username.charAt(0).toUpperCase();
            if (profileNameEl) profileNameEl.textContent = user.username;
            if (dropdownUserEl) dropdownUserEl.textContent = 'Logged in as: ' + user.username;
        } else {
            if (loginBtn) loginBtn.style.display = 'inline-flex';
            if (registerBtn) registerBtn.style.display = 'inline-flex';
            if (profileMenu) profileMenu.style.display = 'none';
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', function (e) {
                e.preventDefault();
                logout();
            });
        }
    })();

    // (vault unlock ไม่ต้องใช้ master password แล้ว — ใช้ session จาก server)

    // ================= HERO STAT COUNTER ANIMATION =================
    const statNums = document.querySelectorAll('.hero-stat-num');
    if (statNums.length) {
        const animateCounter = (el) => {
            const target = parseInt(el.dataset.target);
            const duration = 1500;
            const start = performance.now();
            const step = (now) => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = Math.round(target * eased);
                if (progress < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    statNums.forEach(el => animateCounter(el));
                    observer.disconnect();
                }
            });
        }, { threshold: 0.5 });

        statNums.forEach(el => observer.observe(el));
    }

    // ================= TERMINAL TYPING EFFECT =================
    const typingEl = document.getElementById('terminalTyping');
    if (typingEl) {
        const commands = [
            'generate --strong --length 16',
            'check --password "MyP@ss2026!"',
            'analyze --breach-database',
            'generate --passphrase --words 4'
        ];
        let cmdIndex = 0;

        function typeCommand() {
            const cmd = commands[cmdIndex % commands.length];
            typingEl.textContent = '';
            let i = 0;
            const interval = setInterval(() => {
                typingEl.textContent += cmd[i];
                i++;
                if (i >= cmd.length) {
                    clearInterval(interval);
                    setTimeout(() => {
                        cmdIndex++;
                        typeCommand();
                    }, 3000);
                }
            }, 60);
        }

        setTimeout(typeCommand, 1500);
    }
});
