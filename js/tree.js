// ═══════════════════════════════════════════════════════════
// Un-Pu-So Tree viewer — D3 v7, card nodes, sidebar, CRUD
// ═══════════════════════════════════════════════════════════
let FAMILY = null;
let CURRENT_SAI = null;
let ROOT = null;  // d3 hierarchy
let SELECTED_ID = null;

const container = document.getElementById('tree-container');
const saiList = document.getElementById('sai-list');
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
const detailPanel = document.getElementById('detail-panel');
const bcSai = document.getElementById('bc-sai');
const totalEl = document.getElementById('total-persons');

const NODE_W = 190;
const NODE_H = 56;
const DX = 78;   // vertical gap between siblings
const DY = 260;  // horizontal gap between generations

let svg, g, zoom;

async function init() {
  try {
    FAMILY = await loadFamily();
  } catch (e) {
    container.innerHTML = `<div class="empty" style="padding:40px;text-align:center">โหลดข้อมูลไม่สำเร็จ: ${e.message}</div>`;
    console.error(e);
    return;
  }

  renderSidebar();

  // URL param ?sai=saiN
  const params = new URLSearchParams(location.search);
  const initial = params.get('sai') || Object.keys(FAMILY.sai).sort(saiNumCmp)[0];
  loadSai(initial);

  searchInput.addEventListener('input', onSearch);
  searchInput.addEventListener('focus', onSearch);
  document.addEventListener('click', e => {
    if (!searchResults.contains(e.target) && e.target !== searchInput)
      searchResults.style.display = 'none';
  });

  document.getElementById('btn-expand').addEventListener('click', () => { expandAll(ROOT); render(); });
  document.getElementById('btn-collapse').addEventListener('click', () => { collapseAll(ROOT); render(); });
  document.getElementById('btn-zoom-in').addEventListener('click', () => zoomBy(1.25));
  document.getElementById('btn-zoom-out').addEventListener('click', () => zoomBy(1/1.25));
  document.getElementById('btn-zoom-reset').addEventListener('click', resetView);

  const exp = document.getElementById('export-btn');
  if (exp) exp.addEventListener('click', () => exportJSON(FAMILY));

  document.querySelectorAll('[data-close-detail]').forEach(el =>
    el.addEventListener('click', () => { detailPanel.classList.remove('active'); clearSelection(); }));

  setupEditHandlers();
  applyAdminUI();

  window.addEventListener('resize', () => { if (ROOT) render(); });
}

function saiNumCmp(a, b) {
  return parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10);
}

// ═══════════════════════════════════════════════════════════
// Sidebar
// ═══════════════════════════════════════════════════════════
function renderSidebar() {
  const keys = Object.keys(FAMILY.sai).sort(saiNumCmp);
  let total = 0;
  saiList.innerHTML = keys.map(key => {
    const s = FAMILY.sai[key];
    const count = countPersons(s.tree);
    total += count;
    const num = key.replace(/\D/g, '');
    const rootLabel = s.root_label || (s.tree && s.tree.name) || '';
    return `<a class="sai-item" data-key="${key}" href="?sai=${key}">
      <div class="sai-num">${toThaiNum(num)}</div>
      <div class="sai-meta">
        <div class="sai-title">${escapeHtml(s.title || 'สายที่ ' + num)}</div>
        <div class="sai-root">${escapeHtml(rootLabel)}</div>
      </div>
      <div class="sai-count">${count}</div>
    </a>`;
  }).join('');
  totalEl.textContent = total;

  saiList.querySelectorAll('.sai-item').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      loadSai(el.dataset.key);
      history.replaceState({}, '', `?sai=${el.dataset.key}`);
    });
  });
}

function markActiveSai(key) {
  saiList.querySelectorAll('.sai-item').forEach(el =>
    el.classList.toggle('active', el.dataset.key === key));
}

// ═══════════════════════════════════════════════════════════
// Load & render a สาย
// ═══════════════════════════════════════════════════════════
function loadSai(key) {
  CURRENT_SAI = key;
  markActiveSai(key);
  const s = FAMILY.sai[key];
  bcSai.textContent = s.title || key;
  detailPanel.classList.remove('active');

  if (!s || !s.tree) {
    container.querySelectorAll('svg').forEach(el => el.remove());
    return;
  }
  ROOT = d3.hierarchy(s.tree, d => d.children);
  // Collapse generations deeper than 2 by default
  ROOT.descendants().forEach(d => {
    if (d.depth >= 2 && d.children) { d._children = d.children; d.children = null; }
  });
  render();
}

// ═══════════════════════════════════════════════════════════
// Main render
// ═══════════════════════════════════════════════════════════
function render() {
  container.querySelectorAll('svg').forEach(el => el.remove());
  const width = container.clientWidth;
  const height = container.clientHeight;

  svg = d3.select(container).append('svg')
    .attr('width', width)
    .attr('height', height);

  g = svg.append('g');

  // Tree layout
  const layout = d3.tree().nodeSize([DX, DY]);
  layout(ROOT);

  // Compute bbox
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  ROOT.each(d => {
    if (d.x < x0) x0 = d.x;
    if (d.x > x1) x1 = d.x;
    if (d.y > y1) y1 = d.y;
  });
  const treeH = x1 - x0 + NODE_H * 2;
  const treeW = y1 + NODE_W * 2;

  // Draw generation bands
  drawGenBands();

  // ── Links (elbow style) ──
  g.append('g').attr('class', 'links')
    .selectAll('path')
    .data(ROOT.links())
    .enter().append('path')
    .attr('class', 'link')
    .attr('d', d => elbow(d));

  // ── Nodes ──
  const node = g.append('g').attr('class', 'nodes')
    .selectAll('.node-card')
    .data(ROOT.descendants(), d => d.data.id)
    .enter().append('g')
    .attr('class', d => {
      const classes = ['node-card'];
      if (d.children || d._children) classes.push('has-children');
      if (d.data.id === SELECTED_ID) classes.push('selected');
      return classes.join(' ');
    })
    .attr('data-id', d => d.data.id)
    .attr('transform', d => `translate(${d.y},${d.x})`);

  node.append('rect')
    .attr('x', 0)
    .attr('y', -NODE_H / 2)
    .attr('width', NODE_W)
    .attr('height', NODE_H)
    .attr('rx', 10)
    .attr('ry', 10);

  node.append('text')
    .attr('class', 'name')
    .attr('x', 14)
    .attr('y', -6)
    .text(d => truncate(d.data.name || '(ไม่ทราบชื่อ)', 22));

  node.append('text')
    .attr('class', 'spouse')
    .attr('x', 14)
    .attr('y', 12)
    .text(d => d.data.spouse ? '⚭ ' + truncate(d.data.spouse, 20) : '');

  // Toggle indicator (if collapsible)
  node.filter(d => d.children || d._children).append('g').attr('class', 'tg')
    .attr('transform', `translate(${NODE_W - 14}, 0)`)
    .each(function(d) {
      const sel = d3.select(this);
      sel.append('circle').attr('r', 9).attr('fill', '#fbf5e3').attr('stroke', '#c9b98f');
      sel.append('text').attr('class', 'toggle').attr('dy', 4)
        .text(d.children ? '−' : '+');
    });

  // Interactions
  node.on('click', (e, d) => {
    e.stopPropagation();
    // If click on toggle area, toggle
    const [mx] = d3.pointer(e, node.nodes()[0].ownerSVGElement);
    toggle(d);
    SELECTED_ID = d.data.id;
    showDetail(d);
    render();
  });

  // Zoom setup
  zoom = d3.zoom()
    .scaleExtent([0.2, 2.5])
    .on('zoom', e => {
      g.attr('transform', e.transform);
      // Update gen-bands transform too
      d3.select('#gen-bands').style('transform',
        `translate(${e.transform.x}px, ${e.transform.y}px) scale(${e.transform.k})`);
      d3.select('#gen-bands').style('transform-origin', '0 0');
    });
  svg.call(zoom);

  // Initial center
  fitToView(width, height, x0, x1, y1);
}

function elbow(d) {
  const sx = d.source.y + NODE_W;
  const sy = d.source.x;
  const tx = d.target.y;
  const ty = d.target.x;
  const mx = sx + (tx - sx) / 2;
  return `M${sx},${sy} H${mx} V${ty} H${tx}`;
}

function fitToView(width, height, x0, x1, y1) {
  const treeH = x1 - x0 + NODE_H * 2;
  const treeW = y1 + NODE_W * 2 + 60;
  const scale = Math.min(1, Math.min((width - 80) / treeW, (height - 80) / treeH));
  const k = Math.max(scale, 0.4);
  const tx = 40;
  const ty = (height / 2) - ((x0 + x1) / 2) * k;
  svg.call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(k));
}

function drawGenBands() {
  const bandsEl = document.getElementById('gen-bands');
  bandsEl.innerHTML = '';
  const maxDepth = d3.max(ROOT.descendants(), d => d.depth) || 0;
  for (let i = 0; i <= maxDepth; i++) {
    const b = document.createElement('div');
    b.className = 'gen-band';
    b.style.top = (30 + i * 110) + 'px';
    b.innerHTML = `<span class="label">รุ่นที่ ${toThaiNum(i + 1)}</span>`;
    bandsEl.appendChild(b);
  }
}

// ═══════════════════════════════════════════════════════════
// Interactions
// ═══════════════════════════════════════════════════════════
function toggle(d) {
  if (d.children) { d._children = d.children; d.children = null; }
  else if (d._children) { d.children = d._children; d._children = null; }
}

function expandAll(root) {
  root.each(d => { if (d._children) { d.children = d._children; d._children = null; } });
}
function collapseAll(root) {
  root.each(d => {
    if (d.depth >= 1 && d.children) { d._children = d.children; d.children = null; }
  });
}

function zoomBy(f) { svg.transition().duration(240).call(zoom.scaleBy, f); }
function resetView() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  ROOT.each(d => {
    if (d.x < x0) x0 = d.x;
    if (d.x > x1) x1 = d.x;
    if (d.y > y1) y1 = d.y;
  });
  svg.transition().duration(350).call(() => fitToView(width, height, x0, x1, y1));
  fitToView(width, height, x0, x1, y1);
}

function clearSelection() {
  SELECTED_ID = null;
  document.querySelectorAll('.node-card.selected').forEach(n => n.classList.remove('selected'));
}

function showDetail(d) {
  document.getElementById('detail-name').textContent = d.data.name || '(ไม่มีชื่อ)';
  document.getElementById('detail-spouse').textContent = d.data.spouse ? 'คู่สมรส: ' + d.data.spouse : '';
  const meta = [];
  meta.push(`รุ่นที่ ${toThaiNum(d.depth + 1)}`);
  const desc = countPersons(d.data);
  if (desc > 1) meta.push(`${desc - 1} ลูกหลาน`);
  meta.push(`${FAMILY.sai[CURRENT_SAI].title || CURRENT_SAI}`);
  document.getElementById('detail-meta').innerHTML = meta.map(m => `<span>${escapeHtml(m)}</span>`).join('');
  document.getElementById('detail-notes').textContent = d.data.notes || '';
  const ava = document.getElementById('detail-avatar');
  const firstChar = (d.data.name || '?').replace(/^(นาย|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|ช\.|ญ\.|ปู่|ย่า|ตา|ยาย)\s?/, '').charAt(0) || '?';
  ava.textContent = firstChar;
  detailPanel.classList.add('active');
  detailPanel._targetId = d.data.id;
  const actions = document.getElementById('detail-actions');
  actions.classList.toggle('hidden', !isAdmin());
}

// ═══════════════════════════════════════════════════════════
// Search
// ═══════════════════════════════════════════════════════════
function onSearch() {
  const q = searchInput.value.trim();
  if (!q) { searchResults.style.display = 'none'; return; }
  const results = [];
  for (const [key, s] of Object.entries(FAMILY.sai)) {
    if (!s.tree) continue;
    const flat = flattenTree(s.tree, key);
    for (const p of flat) {
      const n = p.name || '';
      const sp = p.spouse || '';
      if (n.includes(q) || sp.includes(q)) {
        results.push({ ...p, saiTitle: s.title || key });
        if (results.length >= 50) break;
      }
    }
    if (results.length >= 50) break;
  }
  searchResults.innerHTML = results.length ? results.map(r =>
    `<div class="item" data-sai="${r.sai}" data-id="${r.id}">
      <div>
        <span class="nm">${escapeHtml(r.name)}</span>
        ${r.spouse ? `<span class="sp"> ⚭ ${escapeHtml(r.spouse)}</span>` : ''}
      </div>
      <span class="sai">${escapeHtml(r.saiTitle)}</span>
    </div>`).join('') : '<div class="item" style="justify-content:center;color:var(--ink-soft)">ไม่พบ</div>';
  searchResults.style.display = 'block';

  searchResults.querySelectorAll('.item[data-sai]').forEach(el => {
    el.addEventListener('click', () => {
      const saiKey = el.dataset.sai;
      const pid = el.dataset.id;
      if (saiKey !== CURRENT_SAI) {
        loadSai(saiKey);
        history.replaceState({}, '', `?sai=${saiKey}`);
      }
      searchResults.style.display = 'none';
      searchInput.value = '';
      setTimeout(() => revealNode(pid), 100);
    });
  });
}

function revealNode(id) {
  // Expand ancestors of the node, then highlight
  const path = findPathById(ROOT, id);
  if (!path) return;
  path.forEach(n => { if (n._children) { n.children = n._children; n._children = null; } });
  SELECTED_ID = id;
  render();
  const last = path[path.length - 1];
  if (last) showDetail(last);
}

function findPathById(node, id, path = []) {
  path = path.concat([node]);
  if (node.data.id === id) return path;
  const kids = node.children || node._children;
  if (kids) {
    for (const c of kids) {
      const p = findPathById(c, id, path);
      if (p) return p;
    }
  }
  return null;
}

// ═══════════════════════════════════════════════════════════
// Admin CRUD
// ═══════════════════════════════════════════════════════════
function setupEditHandlers() {
  const editModal = document.getElementById('edit-modal');
  const editName = document.getElementById('edit-name');
  const editSpouse = document.getElementById('edit-spouse');
  const editNotes = document.getElementById('edit-notes');
  const editSave = document.getElementById('edit-save');
  let mode = 'edit';
  let targetId = null;

  document.querySelectorAll('[data-close-edit]').forEach(el =>
    el.addEventListener('click', () => editModal.classList.remove('active')));

  document.getElementById('btn-edit').addEventListener('click', () => {
    if (!isAdmin()) return;
    targetId = detailPanel._targetId;
    const node = findById(FAMILY.sai[CURRENT_SAI].tree, targetId);
    if (!node) return;
    mode = 'edit';
    document.getElementById('edit-title').textContent = 'แก้ไขข้อมูล';
    editName.value = node.name || '';
    editSpouse.value = node.spouse || '';
    editNotes.value = node.notes || '';
    editModal.classList.add('active');
  });

  document.getElementById('btn-add-child').addEventListener('click', () => {
    if (!isAdmin()) return;
    targetId = detailPanel._targetId;
    mode = 'add';
    document.getElementById('edit-title').textContent = 'เพิ่มลูก';
    editName.value = '';
    editSpouse.value = '';
    editNotes.value = '';
    editModal.classList.add('active');
  });

  document.getElementById('btn-delete').addEventListener('click', () => {
    if (!isAdmin()) return;
    targetId = detailPanel._targetId;
    if (!confirm('ลบข้อมูลคนนี้? (รวมลูกหลานทั้งหมด)')) return;
    const tree = FAMILY.sai[CURRENT_SAI].tree;
    if (tree.id === targetId) { alert('ลบบุคคลต้นสายไม่ได้'); return; }
    deleteById(tree, targetId);
    recordPatch({ op: 'delete', targetId });
    detailPanel.classList.remove('active');
    loadSai(CURRENT_SAI);
  });

  editSave.addEventListener('click', () => {
    const tree = FAMILY.sai[CURRENT_SAI].tree;
    if (mode === 'edit') {
      const node = findById(tree, targetId);
      if (!node) return;
      node.name = editName.value.trim();
      node.spouse = editSpouse.value.trim();
      node.notes = editNotes.value.trim();
      recordPatch({ op: 'update', targetId, data: {
        name: node.name, spouse: node.spouse, notes: node.notes
      }});
    } else if (mode === 'add') {
      const parent = findById(tree, targetId);
      if (!parent) return;
      parent.children = parent.children || [];
      const newId = `${CURRENT_SAI}_new_${Date.now()}`;
      const child = {
        id: newId,
        name: editName.value.trim(),
        spouse: editSpouse.value.trim(),
        notes: editNotes.value.trim()
      };
      parent.children.push(child);
      recordPatch({ op: 'addChild', targetId, data: child });
    }
    editModal.classList.remove('active');
    detailPanel.classList.remove('active');
    loadSai(CURRENT_SAI);
  });
}

function recordPatch(patch) {
  const overlay = getOverlay();
  overlay.sai = overlay.sai || {};
  overlay.sai[CURRENT_SAI] = overlay.sai[CURRENT_SAI] || { patches: [] };
  overlay.sai[CURRENT_SAI].patches.push(patch);
  saveOverlay(overlay);
}

// ═══════════════════════════════════════════════════════════
// Utilities
// ═══════════════════════════════════════════════════════════
function countPersons(node) {
  if (!node) return 0;
  let n = 1;
  const kids = node.children || node._children || [];
  for (const c of kids) n += countPersons(c);
  return n;
}

function truncate(s, n) {
  s = String(s || '');
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function toThaiNum(s) {
  const map = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  return String(s).split('').map(c => /\d/.test(c) ? map[+c] : c).join('');
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

// ═══════════════════════════════════════════════════════════
init();
