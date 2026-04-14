// Home page logic
(async () => {
  const preface = document.getElementById('preface');
  const grid = document.getElementById('sai-grid');

  try {
    const data = await loadFamily();

    // Preface
    if (data.preface) {
      preface.textContent = data.preface;
      preface.classList.remove('loading');
    } else {
      preface.textContent = '(คำนำยังไม่ได้ถูกนำเข้า)';
    }

    // สาย cards
    const saiKeys = Object.keys(data.sai || {}).sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, ''), 10);
      const nb = parseInt(b.replace(/\D/g, ''), 10);
      return na - nb;
    });

    grid.innerHTML = saiKeys.map(key => {
      const s = data.sai[key];
      const num = key.replace(/\D/g, '');
      const persons = countPersons(s.tree);
      return `<a class="sai-card" href="tree.html?sai=${key}">
        <div class="num">${toThaiNumeral(num)}</div>
        <div class="title">${escapeHtml(s.title || 'สายที่ ' + num)}</div>
        <div class="root">${escapeHtml(s.root_label || s.tree?.name || '')}</div>
        <div class="count">${persons} คน</div>
      </a>`;
    }).join('');
  } catch (e) {
    preface.textContent = 'ไม่สามารถโหลดข้อมูลได้: ' + e.message;
    console.error(e);
  }
})();

function countPersons(node) {
  if (!node) return 0;
  let n = 1;
  if (node.children) for (const c of node.children) n += countPersons(c);
  return n;
}

function toThaiNumeral(s) {
  const map = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  return String(s).split('').map(c => /\d/.test(c) ? map[+c] : c).join('');
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}
