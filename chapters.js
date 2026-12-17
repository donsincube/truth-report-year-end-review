const root = document.documentElement;
const theme = document.querySelector('#theme');
function setTheme(mode) {
  root.dataset.theme = mode;
  theme.ariaLabel = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}
let mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try { mode = localStorage.getItem('report-theme') || mode; } catch {}
setTheme(mode);
theme.onclick = () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('report-theme', root.dataset.theme); } catch {}
};

const nav = document.querySelector('.sections');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
let current;
const header = nav.closest('header');
const indicator = nav.querySelector('.ink i');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function select(index, animate = true) {
  const next = links[index];
  if (animate && current === next) return;
  const start = indicator.getBoundingClientRect();
  const origin = nav.getBoundingClientRect();
  current?.removeAttribute('aria-current');
  next.setAttribute('aria-current', 'location');
  current = next;
  indicator.getAnimations().forEach(animation => animation.cancel());
  const width = next.offsetWidth;
  const endX = next.offsetLeft;
  const endY = next.offsetTop + (next.offsetHeight - 22) / 2;
  const shape = (x,y,sx,sy) => `translate(${x}px,${y}px) scale(${sx},${sy})`;
  const end = shape(endX,endY,1,1);
  indicator.style.width = width + 'px';
  indicator.style.transform = end;
  if (!animate || reducedMotion.matches || !start.width) return;

  // Start from the visible shape, including a move interrupted mid-flight.
  const x = start.left + start.width / 2 - origin.left - width / 2;
  const y = start.top + start.height / 2 - origin.top - 11;
  const dx = endX - x;
  const dy = endY - y;
  const distance = Math.hypot(dx,dy);
  if (distance < 1) return;
  const stretch = 1 + Math.min(.28,distance / (width * 8));
  const crossingRows = Math.abs(dy) > 10;
  indicator.animate([
    {transform:shape(x,y,start.width / width,start.height / 22), easing:'cubic-bezier(.4,0,.7,.65)'},
    {offset:.35, transform:shape(x + dx*.32,y + dy*.32,crossingRows ? .88 : stretch,crossingRows ? 1.16 : 1/stretch), easing:'cubic-bezier(.15,.6,.25,1)'},
    {offset:.8, transform:shape(endX,endY,.97,1.03), easing:'ease-out'},
    {transform:end}
  ], {duration:Math.min(510,310 + distance*.35)});

}
function updateSection() {
  const line = header.offsetHeight + innerHeight * .26;
  let row = sections.findLastIndex(section => section.getBoundingClientRect().top <= line);
  if (scrollY + innerHeight >= root.scrollHeight - 2) row = sections.length - 1;
  row = Math.max(0,row);
  const rowTop = sections[row].offsetTop;
  const first = sections.findIndex(section => section.offsetTop === rowTop);
  const index = sections[links.indexOf(current)]?.offsetTop === rowTop ? links.indexOf(current) : first;
  if (links[index] !== current) select(index);
}
links.forEach((link,index) => link.addEventListener('click', () => select(index)));
window.addEventListener('scroll', updateSection, {passive:true});
new ResizeObserver(() => {
  root.style.setProperty('--header-height', header.offsetHeight + 'px');
  select(Math.max(0,links.indexOf(current)), false);
}).observe(header);
select(Math.max(0,links.findIndex(link => link.hash === location.hash)), false);
const meter = document.querySelector('.meter div');
function progress() {
  const total = root.scrollHeight - innerHeight;
  meter.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / (total || 1))) + ')';
}
window.addEventListener('scroll', progress, {passive:true});
window.addEventListener('resize', progress);
progress();

function openTray(dialog, target) {
  select(sections.indexOf(dialog.closest('section')));
  const trigger = document.activeElement.getBoundingClientRect();
  const drift = (center, viewport) => Math.max(-32, Math.min(32, (center - viewport / 2) * .12));
  dialog.style.setProperty('--from-x', drift(trigger.left + trigger.width / 2, innerWidth) + 'px');
  dialog.style.setProperty('--from-y', drift(trigger.top + trigger.height / 2, innerHeight) + 'px');
  dialog.showModal();
  dialog.scrollTop = target ? target.getBoundingClientRect().top - dialog.getBoundingClientRect().top - 90 : 0;
}
for (const section of sections) {
  const dialog = section.querySelector('dialog');
  if (!dialog) continue;
  section.querySelector('.more').onclick = () => openTray(dialog);
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    progress();
  });
}
document.querySelector('a[href="#vigil"]').onclick = event => {
  event.preventDefault();
  event.currentTarget.closest('dialog').close();
  const target = document.querySelector('#vigil');
  openTray(target.closest('dialog'), target);
};
function deepLink() {
  const target = document.getElementById(location.hash.slice(1));
  const dialog = target?.closest('dialog');
  if (dialog && !dialog.open) {
    dialog.closest('section').scrollIntoView();
    openTray(dialog, target);
  }
}
window.addEventListener('hashchange', deepLink);
deepLink();

const narrow = matchMedia('(max-width: 700px)');
function drawSignals() {
  const paths = document.createDocumentFragment();
  for (let i = 0; i < 68; i++) {
    const t = i / 67;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = '';
    for (let k = 0; k <= 240; k++) {
      const x = k / 240;
      const y = narrow.matches ? .84 + .085*Math.sin(7*x+3*t) + .09*t :
        .62 + .16*Math.sin(7*x+2*t) + .28*Math.sin(11*x-3*t)*x - .21*x;
      d += (k ? 'L' : 'M') + k*5 + ' ' + (y*800).toFixed(2);
    }
    path.setAttribute('d', d);
    path.setAttribute('stroke-opacity', .15 + t*.52);
    paths.append(path);
  }
  document.querySelectorAll('.signal').forEach(svg => svg.replaceChildren(paths.cloneNode(true)));
}
drawSignals();
narrow.addEventListener('change', drawSignals);

