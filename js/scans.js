// Scans gallery
const PAGES = [
  { src: 'scans/p01.jpg', caption: 'หน้า ๑ · คำนำ' },
  { src: 'scans/p02.jpg', caption: 'หน้า ๒ · ผังเครือญาติรวม' },
  { src: 'scans/p03.jpg', caption: 'หน้า ๓ · สายที่ ๑' },
  { src: 'scans/p04.jpg', caption: 'หน้า ๔ · สายที่ ๒' },
  { src: 'scans/p05.jpg', caption: 'หน้า ๕ · สายที่ ๓' },
  { src: 'scans/p06.jpg', caption: 'หน้า ๖ · สายที่ ๔' },
  { src: 'scans/p07.jpg', caption: 'หน้า ๗ · สายที่ ๕' },
  { src: 'scans/p08.jpg', caption: 'หน้า ๘ · สายที่ ๖-๗' },
  { src: 'scans/p09.jpg', caption: 'หน้า ๙ · สายที่ ๗-๘' },
  { src: 'scans/p10.jpg', caption: 'หน้า ๑๐ · สายที่ ๙-๑๐' },
  { src: 'scans/p11.jpg', caption: 'หน้า ๑๑ · สายที่ ๑๐-๑๑' },
  { src: 'scans/p12.jpg', caption: 'หน้า ๑๒ · สายที่ ๑๑-๑๒' },
  { src: 'scans/p13.jpg', caption: 'หน้า ๑๓ · ผังรวมกางออก' },
  { src: 'scans/p14.jpg', caption: 'หน้า ๑๔ · ดัชนีชื่อ' },
  { src: 'scans/p15.jpg', caption: 'หน้า ๑๕ · ดัชนีชื่อ (ต่อ)' },
  { src: 'scans/p16.jpg', caption: 'หน้า ๑๖ · หลังปก + ดัชนี' },
];

const gallery = document.getElementById('gallery');
gallery.innerHTML = PAGES.map((p, i) =>
  `<figure data-idx="${i}">
    <img src="${p.src}" alt="${p.caption}" loading="lazy">
    <figcaption>${p.caption}</figcaption>
  </figure>`).join('');

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');

gallery.querySelectorAll('figure').forEach(f => {
  f.addEventListener('click', () => {
    const p = PAGES[parseInt(f.dataset.idx)];
    lightboxImg.src = p.src;
    lightbox.classList.add('active');
  });
});

document.querySelectorAll('[data-close-lightbox]').forEach(el =>
  el.addEventListener('click', () => lightbox.classList.remove('active')));

lightbox.addEventListener('click', e => {
  if (e.target === lightbox) lightbox.classList.remove('active');
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') lightbox.classList.remove('active');
});

// Version
document.getElementById('app-version').textContent = 'v0.1.0';
