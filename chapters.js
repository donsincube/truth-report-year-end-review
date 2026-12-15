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
  const line = nav.getBoundingClientRect().bottom + innerHeight * .27;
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

const meter = document.querySelector('.meter div');
function progress() {
  const total = root.scrollHeight - innerHeight;
  meter.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / (total || 1))) + ')';
}
window.addEventListener('scroll', progress, {passive:true});
window.addEventListener('resize', progress);
progress();

function openTray(dialog, target) {
  dialog.showModal();
  dialog.scrollTop = target ? target.getBoundingClientRect().top - dialog.getBoundingClientRect().top - 90 : 0;
}
for (const section of sections) {
  const dialog = section.querySelector('dialog');
  section.querySelector('.more').onclick = () => openTray(dialog);
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.querySelectorAll('iframe').forEach(frame => { frame.src = frame.src; });
    progress();
  });
}
document.querySelector('a[href="#vigil"]').onclick = event => {
  event.preventDefault();
  event.target.closest('dialog').close();
  const video = document.querySelector('#vigil');
  openTray(video.closest('dialog'), video);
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

const reveal = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    requestAnimationFrame(() => entry.target.classList.add('land'));
    reveal.unobserve(entry.target);
  });
}, {threshold:0});
document.querySelectorAll('.fall').forEach(title => {
  title.setAttribute('aria-label', title.innerText.replace(/\s+/g,' '));
  let index = 0;
  function split(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) { split(child); continue; }
      child.replaceWith(...child.data.split(/(\s+)/).map(token => {
        if (!token.trim()) return token;
        const word = document.createElement('span');
        word.className = 'word';
        word.setAttribute('aria-hidden','true');
        for (const letter of token) {
          const span = document.createElement('span');
          span.textContent = letter;
          span.style.setProperty('--delay', (index++ * 17) + 'ms');
          word.append(span);
        }
        return word;
      }));
    }
  }
  split(title);
  reveal.observe(title);
});

// Layered signal lines scale with each full-width scene.
const waves = new ResizeObserver(entries => {
  for (const {target:canvas,contentRect:{width:w,height:h}} of entries) {
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = w*ratio;
    canvas.height = h*ratio;
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    const mobile = w < 700;
    const green = canvas.closest('#c7') ? '#183321' : '#79b538';
    ctx.strokeStyle = green;
    ctx.lineWidth = 1.2;
    for(let i=0;i<68;i++){
      const t=i/67;
      ctx.globalAlpha = .15 + t*.52;
      ctx.beginPath();
      for(let k=0;k<=240;k++){
        const x=k/240;
        const y = mobile ? .84 + .085*Math.sin(7*x+3*t) + .09*t :
          .62 + .16*Math.sin(7*x+2*t) + .28*Math.sin(11*x-3*t)*x - .21*x;
        ctx.lineTo(x*w,y*h);
      }
      ctx.stroke();
    }
  }
});
document.querySelectorAll('canvas').forEach(canvas => waves.observe(canvas));
