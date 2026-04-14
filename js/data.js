// Data loader — fetches family.json, merges localStorage admin edits on top
const APP_VERSION = 'v0.1.3';
const DATA_KEY = 'unpuso_admin_overlay_v1';

async function loadFamily() {
  const res = await fetch('data/family.json?v=' + APP_VERSION);
  if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ');
  const base = await res.json();
  return mergeOverlay(base);
}

function mergeOverlay(base) {
  try {
    const overlay = JSON.parse(localStorage.getItem(DATA_KEY) || 'null');
    if (!overlay) return base;
    // Deep merge per สาย tree — overlay wins on same id
    if (overlay.preface) base.preface = overlay.preface;
    if (overlay.sai) {
      for (const key of Object.keys(overlay.sai)) {
        if (!base.sai[key]) base.sai[key] = overlay.sai[key];
        else {
          base.sai[key].tree = applyPatch(base.sai[key].tree, overlay.sai[key].patches || []);
          if (overlay.sai[key].title) base.sai[key].title = overlay.sai[key].title;
          if (overlay.sai[key].root_label) base.sai[key].root_label = overlay.sai[key].root_label;
        }
      }
    }
  } catch (e) {
    console.warn('overlay merge failed', e);
  }
  return base;
}

function applyPatch(tree, patches) {
  if (!tree) return tree;
  for (const p of patches) {
    const node = findById(tree, p.targetId);
    if (!node) continue;
    if (p.op === 'update') Object.assign(node, p.data);
    else if (p.op === 'addChild') {
      node.children = node.children || [];
      node.children.push(p.data);
    } else if (p.op === 'delete') {
      deleteById(tree, p.targetId);
    }
  }
  return tree;
}

function findById(node, id) {
  if (node.id === id) return node;
  if (node.children) {
    for (const c of node.children) {
      const f = findById(c, id);
      if (f) return f;
    }
  }
  return null;
}

function deleteById(root, id) {
  if (!root.children) return false;
  const i = root.children.findIndex(c => c.id === id);
  if (i >= 0) { root.children.splice(i, 1); return true; }
  for (const c of root.children) if (deleteById(c, id)) return true;
  return false;
}

function saveOverlay(overlay) {
  localStorage.setItem(DATA_KEY, JSON.stringify(overlay));
}

function getOverlay() {
  try { return JSON.parse(localStorage.getItem(DATA_KEY) || '{}'); }
  catch { return {}; }
}

function exportJSON(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'family.json';
  a.click();
  URL.revokeObjectURL(url);
}

// Flatten tree for search
function flattenTree(node, sai, depth = 0, acc = []) {
  if (!node) return acc;
  acc.push({ id: node.id, name: node.name || '', spouse: node.spouse || '', sai, depth });
  if (node.children) for (const c of node.children) flattenTree(c, sai, depth + 1, acc);
  return acc;
}

// Update version display on any page
document.addEventListener('DOMContentLoaded', () => {
  const v = document.getElementById('app-version');
  if (v) v.textContent = APP_VERSION;
});
