const nav = document.querySelector('#navigation');
const menu = document.querySelector('#menu');
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map(link => document.querySelector(link.hash));

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (open) links[0].focus({ preventScroll: true });
}

menu.hidden = false;
document.documentElement.classList.add('js');
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
window.matchMedia('(max-width: 940px)').addEventListener('change', () => setMenu(false));

// Highlight the section crossing the reading line below the sticky navigation.
function updateLocation() {
  const line = Math.min(innerHeight * 0.35, 260);
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= line) current = index;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    current = sections.length - 1;
  }
  if (links[current].hasAttribute('aria-current')) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[current].setAttribute('aria-current', 'location');
}
addEventListener('scroll', updateLocation, { passive: true });
addEventListener('resize', updateLocation);
addEventListener('load', updateLocation);
updateLocation();
