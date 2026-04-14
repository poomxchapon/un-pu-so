// Home page: navbar scroll, mobile menu, data loading, reveal on scroll
(async () => {
  // ── Navbar scroll effect ──
  const nav = document.getElementById('home-nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ── Mobile menu toggle ──
  const menuBtn = document.getElementById('mobile-menu');
  const links = document.querySelector('.nav-links');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => links.classList.remove('open')));
  }

  // ── Intersection reveal ──
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('revealed');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  // ── Load data ──
  const prefaceEl = document.getElementById('preface-text');
  const grid = document.getElementById('sai-grid');
  const statEl = document.getElementById('stat-total');

  try {
    const data = await loadFamily();

    // Preface
    if (data.preface) {
      prefaceEl.textContent = data.preface;
      prefaceEl.classList.remove('loading');
    } else {
      prefaceEl.textContent = '(คำนำยังไม่ได้ถูกนำเข้า)';
    }

    // Total count
    let total = 0;
    const saiKeys = Object.keys(data.sai || {}).sort((a, b) =>
      parseInt(a.replace(/\D/g, '')) - parseInt(b.replace(/\D/g, '')));
    const counts = {};
    for (const k of saiKeys) {
      const c = countPersons(data.sai[k].tree);
      counts[k] = c;
      total += c;
    }
    if (statEl) statEl.textContent = toThaiNumeral(total);

    // Grid
    grid.innerHTML = saiKeys.map(key => {
      const s = data.sai[key];
      const num = key.replace(/\D/g, '');
      const rootLabel = s.root_label || (s.tree && s.tree.name) || '—';
      return `<a class="sai-card-v2" href="tree.html?sai=${key}" data-reveal>
        <div class="row1">
          <div class="num-big">${toThaiNumeral(num)}</div>
          <div class="count-pill">${counts[key]} คน</div>
        </div>
        <div class="sai-label">${escapeHtml(s.title || 'สายที่ ' + num)}</div>
        <div class="root-name">${escapeHtml(truncate(rootLabel, 36))}</div>
        <div class="arrow">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </div>
      </a>`;
    }).join('');

    // Observe newly added cards
    grid.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
  } catch (e) {
    prefaceEl.textContent = 'ไม่สามารถโหลดข้อมูลได้: ' + e.message;
    console.error(e);
  }
})();

function countPersons(node) {
  if (!node) return 0;
  let n = 1;
  const kids = node.children || node._children || [];
  for (const c of kids) n += countPersons(c);
  return n;
}

function toThaiNumeral(s) {
  const map = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  return String(s).split('').map(c => /\d/.test(c) ? map[+c] : c).join('');
}

function truncate(s, n) {
  s = String(s || '');
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}
