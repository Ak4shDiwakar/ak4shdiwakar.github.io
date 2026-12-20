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

// This layer is decorative. Keep the fingerprint and the tool links usable without it.
function initScanner() {
  const hero = document.querySelector('#About');
  const art = hero.querySelector('.art');
  const print = art.querySelector('.scanner');
  const beam = print.querySelector('.beam');
  const field = hero.querySelector('.pointer-field');
  const ctx = field.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, limit) => Math.max(-limit, Math.min(v, limit));

  // Draw only the small area around the pointer. Grid coordinates are relative
  // to the page so the network appears to light up in place as the cursor moves.
  function drawField(x, y) {
    if (!ctx) return;
    const radius = 260;
    const spacing = 59;
    const points = [];
    ctx.setTransform(field.width / (2 * radius), 0, 0, field.height / (2 * radius), 0, 0);
    ctx.clearRect(0, 0, 2 * radius, 2 * radius);
    ctx.translate(radius, radius);
    ctx.strokeStyle = '#56efc2';
    ctx.fillStyle = '#73ffda';
    for (let i = Math.floor(x / spacing) - 5; i <= Math.floor(x / spacing) + 5; i++) {
      for (let j = Math.floor(y / spacing) - 5; j <= Math.floor(y / spacing) + 5; j++) {
        const dx = i * spacing + 21 * Math.sin(17 * i + 4 * j) - x;
        const dy = j * spacing + 21 * Math.cos(19 * j - 8 * i) - y;
        const strength = 1 - Math.hypot(dx, dy) / radius;
        if (strength <= 0) continue;
        const pull = 1 - .35 * strength ** 3;
        const px = dx * pull;
        const py = dy * pull;
        for (const other of points) {
          const distance = Math.hypot(px - other.x, py - other.y);
          if (distance > 94) continue;
          ctx.globalAlpha = Math.min(strength, other.strength) * (1 - distance / 94) * .68;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(other.x, other.y);
          ctx.stroke();
        }
        points.push({ x: px, y: py, strength });
        ctx.globalAlpha = strength * .84;
        ctx.beginPath();
        ctx.arc(px, py, .8 + 1.8 * strength, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    field.style.transform = `translate3d(${x - radius}px, ${y - radius}px, 0)`;
  }

  let frame = 0;
  let release = 0;
  let active = false;
  let x = 0, y = 0, targetX = 0, targetY = 0, intensity = 0;
  let previousTime = 0;

  function render(time) {
    frame = 0;
    const bounds = hero.getBoundingClientRect();
    const box = art.getBoundingClientRect();
    const step = 1 - Math.exp(-Math.min(50, time - previousTime) / 56);
    previousTime = time;
    x += (targetX - x) * step;
    y += (targetY - y) * step;
    intensity += (Number(active) - intensity) * step;
    if (!active && intensity < .01) {
      reset();
      return;
    }

    const dx = clamp((x - bounds.left) / bounds.width * 2 - 1, 1) * intensity;
    const dy = clamp((y - box.top) / box.height * 2 - 1, 1) * intensity;
    const scan = dy * box.height * .36;
    print.style.transform = `perspective(820px) translate3d(${dx * 10}px, ${dy * 6}px, 0) rotateX(${-dy * 9}deg) rotateY(${dx * 12}deg)`;
    beam.style.transform = `translateY(${scan}px)`;
    field.style.opacity = intensity;
    drawField(x - bounds.left, y - bounds.top);

    // No continuous animation loop when the pointer stops or leaves the page.
    if (!active || intensity < .99 || Math.abs(x - targetX) + Math.abs(y - targetY) > .3) {
      frame = requestAnimationFrame(render);
    }
  }

  function startFrame() {
    if (frame) return;
    previousTime = performance.now() - 16;
    frame = requestAnimationFrame(render);
  }

  function move(event) {
    if (reduced.matches || !event.isPrimary) return;
    clearTimeout(release);
    targetX = event.clientX;
    targetY = event.clientY;
    if (!active) {
      x = targetX;
      y = targetY;
    }
    active = true;
    startFrame();
  }

  function leave() {
    if (!active) return;
    active = false;
    startFrame();
  }

  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(release);
    frame = 0;
    active = false;
    intensity = 0;
    print.style.transform = '';
    beam.style.transform = '';
    field.style.opacity = '';
    field.style.transform = '';
  }

  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerdown', move, { passive: true });
  hero.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') leave();
  });
  hero.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && event.isPrimary) release = setTimeout(leave, 340);
  });
  hero.addEventListener('pointercancel', leave);
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('scroll', leave, { passive: true });
}

initScanner();
