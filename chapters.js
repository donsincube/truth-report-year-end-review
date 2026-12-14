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

const picker = document.querySelector('#chapter');
picker.onchange = () => {
  if (picker.value) location.hash = 'c' + picker.value;
  picker.selectedIndex = 0;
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
