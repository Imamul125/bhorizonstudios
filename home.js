'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const menu = $('#menu');
function toggleMenu(open) {
  $('.burger').setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}
$('.burger').onclick = () => toggleMenu(!menu.classList.contains('open'));
document.addEventListener('click', e => { if (!e.target.closest('.burger')) toggleMenu(false); });
if ($('.hero')) {
  function highlightSection() {
    const section = all('nav a').filter(a => $(a.hash).getBoundingClientRect().top <= 100).pop();
    for (const a of all('nav a')) a.classList.toggle('active', a === section);
  }
  window.addEventListener('scroll', highlightSection, {passive:true});
  highlightSection();

  let featured = 0;
  const slides = all('.slide');
  const picks = all('.picks button');
  function feature(index) {
    featured = (index + slides.length) % slides.length;
    slides.forEach((slide,i) => {
      slide.classList.toggle('current', i === featured);
      slide.inert = i !== featured;
      slide.setAttribute('aria-hidden', String(slide.inert));
      picks[i].setAttribute('aria-pressed', String(!slide.inert));
    });
    $('.progress b').textContent = '0' + (featured + 1);
    $('.hero').classList.toggle('second', featured === 1);
  }
  picks.forEach((button,i) => button.onclick = () => feature(i));
  $('.controls .prev').onclick = () => feature(featured - 1);
  $('.controls .next').onclick = () => feature(featured + 1);
  swipe($('.hero'), d => feature(featured + d));

  function filter(kind) {
    for (const b of all('[data-filter]')) b.setAttribute('aria-pressed', String(b.dataset.filter === kind));
    for (const tile of all('.tile')) tile.hidden = kind !== 'all' && tile.dataset.kind !== kind;
    $('.grid').classList.toggle('games', kind === 'game');
    $('.grid').classList.toggle('apps', kind === 'app');
  }
  for (const b of all('[data-filter]')) b.onclick = () => filter(b.dataset.filter);

  document.querySelector('.hero').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') feature(featured + (e.key === 'ArrowRight' ? 1 : -1));
  });
  function legacyLink() {
    const hash = location.hash;
    const slug = hash === '#download-arrow-escape' ? 'arrow-escape' : Object.values(catalog).find(g => '#p-' + g.id === hash)?.slug;
    if (slug) location.replace(slug + '/');
    else if (['#screens','#highlights'].includes(hash)) $('#lineup').scrollIntoView();
  }
  window.addEventListener('hashchange', legacyLink);
  legacyLink();
}
function swipe(target, change) {
  let start;
  target.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  target.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0];
    const dx = start.clientX - end.clientX;
    if (Math.abs(dx) > Math.max(45, 1.6 * Math.abs(start.clientY - end.clientY))) change(Math.sign(dx));
    start = null;
  }, {passive:true});
}
if ($('#copy')) $('#copy').onclick = async () => {
  const email = $('.email a').textContent.trim();
  try {
    await navigator.clipboard.writeText(email);
    $('#message').textContent = 'Email address copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.email a'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('#message').textContent = 'Email selected. Copy it with your device’s copy command.';
  }
  setTimeout(() => $('#message').textContent = '', 3500);
};

const viewer = $('#viewer');
let gallery, index;
function stepPhoto(delta) {
  index = (index + delta + gallery.shots.length) % gallery.shots.length;
  const [file,alt] = gallery.shots[index];
  const img = $('#viewer img');
  img.alt = gallery.name + ' — ' + alt;
  img.src = (document.body.classList.contains('product') ? '../' : '') + 'images/' + file;
  $('#viewer .rail span').textContent = (index + 1) + ' / ' + gallery.shots.length;
}
for (const button of all('[data-gallery]')) {
  button.onclick = () => {
    gallery = catalog[button.dataset.gallery];
    index = Number(button.dataset.index || 0);
    stepPhoto(0);
    viewer.showModal();
  };
}
$('#viewer .prev').onclick = () => stepPhoto(-1);
$('#viewer .next').onclick = () => stepPhoto(1);
$('#viewer .close').onclick = () => viewer.close();
swipe($('#viewer img'), stepPhoto);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false);
    $('.burger').focus();
  }
  if (!viewer.open) return;
  if (e.key === 'ArrowLeft') stepPhoto(-1);
  if (e.key === 'ArrowRight') stepPhoto(1);
});
const strip = $('.strip');
if (strip) {
  const prev = $('.pager .prev');
  const next = $('.pager .next');
  function updateControls() {
    const max = strip.scrollWidth - strip.clientWidth;
    $('.pager').hidden = max <= 1;
    prev.disabled = strip.scrollLeft <= 1;
    next.disabled = strip.scrollLeft >= max - 1;
  }
  function advance(dir) {
    const distance = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
    strip.scrollBy({left:dir * distance});
  }
  prev.onclick = () => advance(-1);
  next.onclick = () => advance(1);
  strip.addEventListener('scroll', updateControls, {passive:true});
  new ResizeObserver(updateControls).observe(strip);
  updateControls();
  const share = $('.share');
  share.onclick = async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    const message = $('.help [role=status]');
    try {
      await navigator.clipboard.writeText(url);
      message.textContent = 'Link copied';
      setTimeout(() => message.textContent = '', 3000);
    } catch {
      message.textContent = url;
    }
  };
}
