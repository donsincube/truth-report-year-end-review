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

// Use the matching Short if TikTok rejects embedded playback.
const clip = document.querySelector('#phil-clip');
const alternate = document.querySelector('#alternate');
function switchPlayer() {
  clip.src = 'https://www.youtube-nocookie.com/embed/3QYtQ0Bcbo0';
  alternate.hidden = true;
  window.removeEventListener('message', handlePlayer);
}
function handlePlayer(event) {
  if (event.origin !== 'https://www.tiktok.com' || event.source !== clip.contentWindow) return;
  if (event.data?.['x-tiktok-player'] && event.data.type === 'onPlayerError') switchPlayer();
}
alternate.onclick = switchPlayer;
window.addEventListener('message', handlePlayer);

const nav = document.querySelector('.sections');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
let current;
function updateSection() {
  const line = nav.getBoundingClientRect().bottom + 28;
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const index = atEnd ? links.length - 1 :
    Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= line));
  const active = links[index];
  if (current === active) return;
  current?.removeAttribute('aria-current');
  active.setAttribute('aria-current', 'location');
  current = active;
  if (nav.scrollWidth > nav.clientWidth) {
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }
}
new ResizeObserver(() => {
  root.style.setProperty('--nav-height', nav.offsetHeight + 'px');
  current?.removeAttribute('aria-current');
  current = null;
  updateSection();
}).observe(nav);
window.addEventListener('scroll', updateSection, {passive: true});
window.addEventListener('load', updateSection);
updateSection();
