'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const menu = $('#mobile');
const toggle = $('.toggle');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
}
toggle.addEventListener('click', () => setMenu(menu.hidden));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia('(max-width:960px)').addEventListener('change', () => setMenu(false));

const panels = all('.gallery-panel');
const galleryTitle = $('#gallery-heading');
const galleryBack = $('.gallery-back');
const covers = $('.covers');
function showGallery() {
  const active = panels.find(panel => location.hash === '#' + panel.id);
  panels.forEach(panel => panel.hidden = panel !== active);
  covers.hidden = Boolean(active);
  galleryBack.hidden = !active;
  galleryTitle.querySelector('span').textContent = active?.getAttribute('aria-label') || 'Party gallery';
  if (active || location.hash === '#gallery') {
    galleryTitle.focus({preventScroll:true});
    $('#gallery').scrollIntoView({block:'start'});
  }
}
showGallery();
window.addEventListener('hashchange', () => {
  if (location.hash === '#gallery' || panels.some(panel => location.hash === '#' + panel.id)) showGallery();
});

const photos = all('#photos a');
const groups = $('#groups');
const filters = all('#groups button');
const more = $('#more');
groups.hidden = more.hidden = false;
let collection = photos;
function selectGallery(mode) {
  const favorites = mode === 'favorites';
  const everything = mode === 'all';
  collection = (favorites || everything) ? photos : photos.filter(link => link.dataset.group === mode);
  filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.view === mode)));
  photos.forEach((link, index) => {
    link.hidden = favorites ? index >= 8 : !collection.includes(link);
  });
  more.setAttribute('aria-expanded', String(!favorites));
  more.textContent = favorites ? 'View all ' + photos.length + ' photos' : 'Back to favorites';
}
filters.forEach(btn => btn.addEventListener('click', () => selectGallery(btn.dataset.view)));
more.addEventListener('click', () => {
  const mode = more.getAttribute('aria-expanded') === 'false' ? 'all' : 'favorites';
  selectGallery(mode);
  filters.find(btn => btn.dataset.view === mode).focus({preventScroll:true});
  $('#gallery').scrollIntoView({block:'start'});
});

const viewer = $('#viewer');
const boothPhotos = all('#backdrops a');
let slides = [];
let current = 0;
function view(i) {
  current = (i + slides.length) % slides.length;
  const link = slides[current];
  const img = viewer.querySelector('img');
  img.alt = link.querySelector('img').alt;
  img.src = link.href;
  $('#caption').textContent = link.dataset.name;
  $('#counter').textContent = (current + 1) + ' of ' + slides.length;
}
if (viewer.showModal) {
  [...photos, ...boothPhotos].forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    slides = boothPhotos.includes(link) ? boothPhotos : collection;
    view(slides.indexOf(link));
    viewer.showModal();
  }));
  $('.close').onclick = () => viewer.close();
  $('.controls button:first-child').onclick = () => view(current - 1);
  $('.controls button:last-child').onclick = () => view(current + 1);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') view(current - 1);
    if (event.key === 'ArrowRight') view(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  let swipe;
  viewer.addEventListener('touchstart', event => swipe = event.touches[0], {passive:true});
  viewer.addEventListener('touchend', event => {
    if (!swipe) return;
    const dx = event.changedTouches[0].clientX - swipe.clientX;
    const dy = event.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) view(current - Math.sign(dx));
    swipe = null;
  }, {passive:true});
}

const END = '2027-01-04';
const form = $('#inquiry');
const fields = form.elements;
const {day, time, hours} = fields;
const choices = all('input[name="service"]');
function today() {
  return new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Chicago'}).format(new Date());
}
function updateOffer() {
  const localDate = today();
  day.min = localDate;
  const expired = localDate > END;
  all('[data-promo]').forEach(el => el.hidden = expired);
  all('[data-regular]').forEach(el => el.hidden = !expired);
}
function requestText() {
  const date = new Date(day.value + 'T' + time.value).toLocaleString('en-US',
    {weekday:'long',month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const selected = choices.filter(input => input.checked).map(input => input.value);
  const services = new Intl.ListFormat('en-US').format(selected);
  const notes = fields.namedItem('notes').value.trim();
  return 'Hi STL Party Animals! This is ' + fields.namedItem('guest').value.trim() +
    '. I’m interested in ' + services + ' for an event at ' + fields.namedItem('location').value.trim() +
    ' on ' + date + ' Central. The event is ' + hours.value +
    (Number(hours.value) === 1 ? ' hour' : ' hours') + ' long.' +
    (notes ? '\n' + notes : '') + '\nCould you let me know about availability and pricing? Thanks!';
}
function requestLink(channel, message) {
  const body = encodeURIComponent(message);
  if (channel === 'mailto') return 'mailto:stlpartyanimals@gmail.com?subject=Party%20entertainment%20inquiry&body=' + body;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return 'sms:+16368759078' + (apple ? '&' : '?') + 'body=' + body;
}
updateOffer();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateOffer();
});
form.hidden = false;
all('[data-pick]').forEach(link => link.addEventListener('click', () => {
  const input = document.getElementById(link.dataset.pick);
  input.checked = true;
  input.dispatchEvent(new Event('input', {bubbles:true}));
}));
form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  if (event.target.name === 'service') choices[0].setCustomValidity('');
  $('.fallback').hidden = true;
});
form.addEventListener('submit', event => {
  event.preventDefault();
  updateOffer();
  choices[0].setCustomValidity(choices.some(input => input.checked) ? '' : 'Please select at least one service.');
  for (const key of ['guest','location']) {
    const field = fields.namedItem(key);
    field.setCustomValidity(field.value.trim() ? '' : 'Please enter this information.');
  }
  if (!form.reportValidity()) return;
  const message = requestText();
  $('.fallback textarea').value = message;
  $('.fallback').hidden = false;
  window.location.href = requestLink(event.submitter?.value || 'mailto', message);
});
