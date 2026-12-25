'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const series = (title, labels) => labels.map((alt, i) => ['games/' + title + '-' + (i + 1) + '.webp', alt]);
const titles = new Map([
  ['lastshell', {
    name: 'Last Shell', genre: 'Coming soon', policy: 'last-shell',
    copy: 'Everyone at the table secretly loads a live round or a blank. A live hit cracks a mask. The third breaks it. Play Confession to uncover a rival’s choice or Veil to protect yourself. The last player with a mask wins.',
    shots: series('shell', ['Call their bluff', 'Play with friends around a four-seat table', 'Live round or blank?', 'Confession and Veil ability cards', 'A mask begins to crack', 'The Last Shell game table'])
  }],
  ['killcode', {
    name: 'Kill Code', genre: 'Online typing battle', policy: 'kill-code',
    apple: 'kill-code-typing-battle/id6823431919', android: 'killcode',
    copy: 'Read the three digits on a rival’s visor and enter them on your keypad before they crack yours. Keep moving, take cover and team up with friends in a private room or jump into Quick Play.',
    shots: series('code', ['Crack their code', 'An exposed visor', 'Protect your own code', 'Team battle on the water', 'Raid the ship', 'Find the key', 'Guard the captain'])
  }],
  ['lastbrick', {
    name: 'Last Brick 3D', genre: 'Physics puzzle', policy: 'games',
    apple: 'last-brick-cat-rescue-puzzle/id6814111682', android: 'lastbrick',
    copy: 'A cat is balanced on a tower. Tap to remove bricks without letting it fall. Work out which blocks carry the weight before you make the next move.',
    shots: [['lastbrick_ss1.jpg','A brick tower'],['lastbrick_ss2.jpg','Removing bricks'],['lastbrick_ss3.jpg','A tower puzzle'],['3rd.png','Explosive bricks']]
  }],
  ['arrowescape', {
    name: 'Arrow Escape: Time Trap', genre: 'Timed maze puzzle', policy: 'games', android: 'arrowescape',
    copy: 'Trace each arrow’s path through the maze. Clear the way in the right order and get every arrow out before time runs out.',
    shots: [['screenshot3.jpg','Arrow puzzle'],['screenshot5.jpg','Maze levels'],['screenshot2.jpg','Challenges'],['screenshot4.jpg','Leaderboards']]
  }],
  ['mindolock', {
    name: 'Mindolock', genre: 'Brain training', policy: 'mindolock',
    apple: 'mindolock-brain-training/id6812595599', android: 'mindolock',
    copy: 'Fit a short memory or attention exercise into your day. Recall sequences, spot details and follow your streaks and results over time.',
    shots: [['mindolock_ss1.jpg','Memory training'],['mindolock_ss4.jpg','Focus exercise'],['mindolock_ss2.jpg','Sequence exercise'],['mindolock_ss3.jpg','Training results']]
  }]
]);

const menu = $('#menu');
function toggleMenu(open) {
  $('.burger').setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}
$('.burger').onclick = () => toggleMenu(!menu.classList.contains('open'));
document.addEventListener('click', e => { if (!e.target.closest('.burger')) toggleMenu(false); });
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
swipe($('.hero'), d => feature(featured + d));

function filter(kind) {
  for (const b of all('[data-filter]')) b.setAttribute('aria-pressed', String(b.dataset.filter === kind));
  for (const tile of all('.tile')) tile.hidden = kind !== 'all' && tile.dataset.kind !== kind;
  $('.grid').classList.toggle('games', kind === 'game');
  $('.grid').classList.toggle('apps', kind === 'app');
}
for (const b of all('[data-filter]')) b.onclick = () => filter(b.dataset.filter);

const details = $('#details');
const viewer = $('#viewer');
let game, current;
function photo(step = 0) {
  current = (current + step + game.shots.length) % game.shots.length;
  const [src,alt] = game.shots[current];
  for (const img of all('dialog img')) {
    img.src = 'images/' + src;
    img.alt = game.name + ' — ' + alt;
  }
  for (const count of all('.rail span')) count.textContent = (current + 1) + ' / ' + game.shots.length;
}
function storeLink(label,url) {
  const link = document.createElement('a');
  link.className = 'primary';
  link.textContent = label;
  link.setAttribute('aria-label', game.name + ' on ' + label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.append($('.contact-link svg').cloneNode(true));
  $('.stores').append(link);
}
function show(key, gallery = false) {
  game = titles.get(key);
  if (!game) return;
  current = 0;
  photo();
  if (gallery) { viewer.showModal(); return; }
  $('#game-title').textContent = game.name;
  $('#details .kicker').textContent = game.genre;
  $('.description').textContent = game.copy;
  $('.frame').classList.toggle('portrait', ['mindolock','lastbrick','arrowescape'].includes(key));
  $('.policy').href = 'privacy/' + game.policy + '/';
  $('.stores').replaceChildren();
  if (game.apple) storeLink('App Store','https://apps.apple.com/us/app/' + game.apple);
  if (game.android) storeLink('Google Play','https://play.google.com/store/apps/details?id=com.bhorizonstudios.' + game.android);
  details.showModal();
  details.scrollTop = 0;
}
for (const link of all('[data-open]')) link.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  show(link.dataset.open);
});
for (const button of all('[data-gallery]')) button.onclick = () => show(button.dataset.gallery, true);
$('.frame').onclick = () => viewer.showModal();
for (const dialog of [details,viewer]) {
  dialog.querySelector('.prev').onclick = () => photo(-1);
  dialog.querySelector('.next').onclick = () => photo(1);
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
  swipe(dialog.querySelector('img'), photo);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {toggleMenu(false);$('.burger').focus();}
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const dir = e.key === 'ArrowRight' ? 1 : -1;
  if (details.open || viewer.open) photo(dir);
  else if (e.target.closest('.hero')) feature(featured + dir);
});
function deepLink() {
  const hash = location.hash;
  if (hash.startsWith('#p-') && titles.has(hash.slice(3))) {
    filter('all');
    show(hash.slice(3));
  } else if (['#screens','#highlights'].includes(hash)) $('#lineup').scrollIntoView();
  else if (hash === '#download-arrow-escape') show('arrowescape');
}
window.addEventListener('hashchange', deepLink);
deepLink();
$('#copy').onclick = async () => {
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
