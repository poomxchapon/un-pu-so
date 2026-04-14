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
  const btn = document.getElementById('admin-btn');
  if (btn) btn.textContent = on ? '🔓 Logout' : '🔒 Admin';
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('admin-btn');
  const modal = document.getElementById('login-modal');
  const pass = document.getElementById('admin-pass');
  const submit = document.getElementById('admin-submit');
  const err = document.getElementById('login-error');

  if (!btn || !modal) return;

  btn.addEventListener('click', () => {
    if (isAdmin()) {
      if (confirm('ออกจากระบบผู้ดูแล?')) setAdmin(false);
    } else {
      modal.classList.add('active');
      pass.value = '';
      err.classList.add('hidden');
      setTimeout(() => pass.focus(), 100);
    }
  });

  modal.querySelectorAll('[data-close]').forEach(el =>
    el.addEventListener('click', () => modal.classList.remove('active')));

  async function tryLogin() {
    const v = pass.value;
    const h = await sha256(v);
    if (h === ADMIN_HASH) {
      setAdmin(true);
      modal.classList.remove('active');
    } else {
      err.classList.remove('hidden');
      pass.select();
    }
  }
  submit.addEventListener('click', tryLogin);
  pass.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

  applyAdminUI();
});
