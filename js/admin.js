// Admin login — password-gated edit mode
// Password hash (SHA-256) — default "unpuso2026"
const ADMIN_HASH = '5628f1f28310c80fc488ebccd192c9307f8b2763a32f85f96f036d799b37968a'; // unpuso2026
const SESSION_KEY = 'unpuso_admin_session';

async function sha256(s) {
  const buf = new TextEncoder().encode(s);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function isAdmin() {
  return sessionStorage.getItem(SESSION_KEY) === '1';
}

function setAdmin(on) {
  if (on) sessionStorage.setItem(SESSION_KEY, '1');
  else sessionStorage.removeItem(SESSION_KEY);
  applyAdminUI();
}

function applyAdminUI() {
  const on = isAdmin();
  document.querySelectorAll('.admin-only').forEach(el => el.classList.toggle('hidden', !on));
  const ind = document.getElementById('admin-indicator');
  if (ind) ind.classList.toggle('hidden', !on);
  const exp = document.getElementById('export-btn');
  if (exp) exp.classList.toggle('hidden', !on);
  // Subtle hint on version string when admin is on
  const ver = document.getElementById('app-version');
  if (ver) ver.classList.toggle('admin-on', on);
}

// Stealth trigger: tap on the version string in footer 3 times
// (so no accidental opens; looks like plain text)
function wireStealthTrigger() {
  const ver = document.getElementById('app-version');
  const modal = document.getElementById('login-modal');
  if (!ver || !modal) return;

  // If already admin, allow single-tap to logout
  let tapCount = 0;
  let tapTimer = null;

  ver.addEventListener('click', () => {
    if (isAdmin()) {
      if (confirm('ออกจากระบบผู้ดูแล?')) setAdmin(false);
      return;
    }
    tapCount++;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { tapCount = 0; }, 800);
    if (tapCount >= 3) {
      tapCount = 0;
      openLogin();
    }
  });
}

function openLogin() {
  const modal = document.getElementById('login-modal');
  const pass = document.getElementById('admin-pass');
  const err = document.getElementById('login-error');
  if (!modal) return;
  modal.classList.add('active');
  if (pass) { pass.value = ''; setTimeout(() => pass.focus(), 100); }
  if (err) err.classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('login-modal');
  const pass = document.getElementById('admin-pass');
  const submit = document.getElementById('admin-submit');
  const err = document.getElementById('login-error');

  wireStealthTrigger();

  if (!modal || !pass || !submit) { applyAdminUI(); return; }

  modal.querySelectorAll('[data-close]').forEach(el =>
    el.addEventListener('click', () => modal.classList.remove('active')));
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('active');
  });

  async function tryLogin() {
    const v = pass.value;
    const h = await sha256(v);
    if (h === ADMIN_HASH) {
      setAdmin(true);
      modal.classList.remove('active');
    } else {
      if (err) err.classList.remove('hidden');
      pass.select();
    }
  }
  submit.addEventListener('click', tryLogin);
  pass.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

  applyAdminUI();
});
