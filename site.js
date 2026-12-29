// The side-scroller: scrolling drives the rig along the surface, then drills it down the side of the page,
// picking up ore on the way. The sky and hills slide past at different speeds.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const badge = document.getElementById('depth');
const label = badge.querySelector('span');
const scene = document.querySelector('.scene');
const layers = [['.far', 0.15], ['.mid', 0.4], ['.near', 0.75]].map(([s, k]) => [document.querySelector('.layer' + s), k]);

function make(cls, parent = document.body) {
  const e = document.createElement('div');
  e.className = cls;
  e.setAttribute('aria-hidden', 'true');
  parent.appendChild(e);
  return e;
}
const shaft = make('shaft');
const rig = make('driller');
rig.innerHTML = '<img src="img/art/rig-bug.webp" alt="">';
let ores = [], got = 0, surface = 0, bottom = 0, lane = 48, idle, lastDig = 0, lastY = scrollY;

function measure() {
  lane = innerWidth < 800 ? 24 : 52;
  surface = scene.offsetTop + scene.offsetHeight - 44;
  bottom = document.querySelector('footer').offsetTop - 30;
  ores.forEach(o => o.el.remove());
  ores = [];
  const kinds = ['amber', 'amethyst', 'alexandrite'];
  for (let y = surface + 240, i = 0; y < bottom; y += 230, i++) {
    const el = make('ore');
    el.style.cssText = `left:${lane + (i % 2 ? 9 : -9) - 16}px;top:${y - 16}px;background-image:url(img/art/ore-${kinds[i % 3]}.webp)`;
    ores.push({ el, y });
  }
  shaft.style.left = lane - (innerWidth < 800 ? 18 : 30) + 'px';
  shaft.style.top = surface + 14 + 'px';
  update();
}

function update() {
  const y = scrollY, small = innerWidth < 800, size = small ? 40 : 68;
  // How far you scroll while the rig is still up top.
  const drive = Math.max(220, surface - innerHeight * 0.55);
  let x, top, turn, depth = 0;
  if (y < drive) {                                 // on the grass, heading for the dig site
    const t = y / drive;
    x = (innerWidth * (small ? 0.82 : 0.86)) * (1 - t) + lane * t;
    top = surface - size + 14;
    turn = 'scaleX(-1)';
    shaft.style.height = '0px';
  } else {                                         // digging
    const most = document.documentElement.scrollHeight - innerHeight;
    const t = Math.min(1, (y - drive) / Math.max(1, most - drive));
    depth = surface + t * (bottom - surface);
    x = lane;
    top = depth - size / 2;
    turn = 'rotate(90deg)';
    shaft.style.height = Math.max(0, depth - surface - 14) + 'px';
  }
  rig.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${top}px;transform:${turn}`;

  got = 0;
  ores.forEach(o => {
    const taken = depth >= o.y;
    o.el.classList.toggle('got', taken);
    if (taken) got++;
  });
  label.textContent = (depth ? Math.round((depth - surface) / (bottom - surface) * 1100) : 0) + ' m' + (got ? ' · ' + got + ' ore' : '');
  document.body.classList.toggle('digging', y >= drive);
  if (!still) layers.forEach(([l, k]) => l && (l.style.backgroundPositionX = -y * k + 'px'));
}

function moving() {
  update();
  if (still) return;
  rig.classList.add('moving');
  clearTimeout(idle);
  idle = setTimeout(() => rig.classList.remove('moving'), 160);
  const now = performance.now();
  if (document.body.classList.contains('digging') && scrollY > lastY && now - lastDig > 70) {   // flying dirt
    lastDig = now;
    for (let i = 0; i < 3; i++) {
      const bit = make('bit');
      bit.style.cssText = `left:${parseFloat(rig.style.left) + rig.offsetWidth / 2}px;top:${parseFloat(rig.style.top) + rig.offsetHeight * 0.8}px;` +
        `--dx:${(Math.random() - 0.5) * 90}px;--dy:${-20 - Math.random() * 50}px`;
      setTimeout(() => bit.remove(), 600);
    }
  }
  lastY = scrollY;
}

addEventListener('scroll', moving, { passive: true });
addEventListener('resize', measure);
addEventListener('load', measure);
new ResizeObserver(measure).observe(document.querySelector('main'));
