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
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
  const hero = $('.hero');
  const rotation = $('.rotation');
  const track = $('.slides');
  let paused = reduced.matches;
  let inView = true;
  let timer;
  function scheduleFeature() {
    clearTimeout(timer);
    const stopped = paused || document.hidden || !inView ||
      !!$('#viewer[open]') || menu.classList.contains('open') ||
      !!hero.querySelector('.slide :focus-visible') ||
      (matchMedia('(hover: hover)').matches && !!hero.querySelector('.slide .actions :hover'));
    track.setAttribute('aria-live', stopped ? 'polite' : 'off');
    if (!stopped) timer = setTimeout(() => feature(featured + 1), 6000);
  }
  function setPaused(value) {
    paused = value;
    rotation.classList.toggle('paused', paused);
    rotation.title = paused ? 'Play featured games' : 'Pause featured games';
    rotation.setAttribute('aria-label', rotation.title);
    scheduleFeature();
  }
  rotation.hidden = false;
  rotation.onclick = () => setPaused(!paused);
  reduced.addEventListener('change', () => setPaused(reduced.matches));
  document.addEventListener('visibilitychange', scheduleFeature);
  new MutationObserver(scheduleFeature).observe($('#viewer'),{attributes:true,attributeFilter:['open']});
  new MutationObserver(scheduleFeature).observe(menu,{attributes:true,attributeFilter:['class']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      scheduleFeature();
    }).observe(hero);
  }
  for (const action of all('.slide .actions > *')) {
    action.addEventListener('pointerenter', scheduleFeature);
    action.addEventListener('pointerleave', scheduleFeature);
    action.addEventListener('focus', scheduleFeature);
    action.addEventListener('blur', scheduleFeature);
  }
  setPaused(paused);

  function feature(index) {
    featured = (index + slides.length) % slides.length;
    slides.forEach((slide,i) => {
      slide.classList.toggle('current', i === featured);
      slide.inert = i !== featured;
      slide.setAttribute('aria-hidden', String(slide.inert));
      picks[i].setAttribute('aria-pressed', String(!slide.inert));
    });
    $('.progress b').textContent = '0' + (featured + 1);
    hero.classList.toggle('second', featured === 1);
    scheduleFeature();
  }
  picks.forEach((button,i) => button.onclick = () => feature(i));
  $('.controls .prev').onclick = () => feature(featured - 1);
  $('.controls .next').onclick = () => feature(featured + 1);
  swipe($('.hero'), d => feature(featured + d));

  document.querySelector('.hero').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') feature(featured + (e.key === 'ArrowRight' ? 1 : -1));
  });
  function legacyLink() {
    const hash = location.hash;
    const slug = hash === '#download-arrow-escape' ? 'arrow-escape' : Object.values(catalog).find(g => '#p-' + g.id === hash)?.slug;
    if (slug) location.replace(slug + '/');
    else if (['#screens','#highlights','#lineup'].includes(hash)) $('#games').scrollIntoView();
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
if (viewer) {
  $('#viewer .prev').onclick = () => stepPhoto(-1);
  $('#viewer .next').onclick = () => stepPhoto(1);
  $('#viewer .close').onclick = () => viewer.close();
  swipe($('#viewer img'), stepPhoto);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false);
    $('.burger').focus();
  }
  if (!viewer?.open) return;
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

// Keep navigation available even when motion is disabled or the browser lacks IntersectionObserver.
const mast = $('header');
const scene = $('.hero, .billboard');
let frame;
function paintScroll() {
  frame = 0;
  mast.classList.toggle('scrolled', scrollY > 18);
  if (scene && scrollY <= scene.offsetHeight + 200) {
    scene.style.setProperty('--drift', (reduced.matches ? 0 : Math.max(0,scrollY)*0.14) + 'px');
  }
}
function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(paintScroll);
}
window.addEventListener('scroll',scheduleScroll,{passive:true});
reduced.addEventListener('change',scheduleScroll);
paintScroll();
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -4% 0px'});
  for (const block of all('.section-bar, .overview, .questions, .tile, .studio .wrap, .contact, .guide li, .media .strip, .more h2')) {
    if (block.getBoundingClientRect().top < innerHeight * 0.92) continue;
    block.classList.add('reveal');
    observer.observe(block);
  }
}

// Each chapter opens its own screenshot in the existing full-screen viewer.
const chapters = all('.chapter button');
if (chapters.length) {
  const art = $('.illustration');
  const image = art.querySelector('img');
  function selectChapter(selected) {
    for (const button of chapters) {
      button.setAttribute('aria-expanded', String(button === selected));
      button.setAttribute('aria-disabled', String(button === selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== selected;
    }
    art.dataset.index = selected.dataset.shot;
    art.setAttribute('aria-label', 'Enlarge ' + selected.dataset.alt);
    image.src = selected.dataset.src;
    image.alt = selected.dataset.alt;
  }
  for (const button of chapters) button.onclick = () => selectChapter(button);
  selectChapter(chapters[0]);
}
