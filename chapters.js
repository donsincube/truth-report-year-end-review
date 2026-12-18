const root = document.documentElement;
const theme = document.querySelector('#theme');
function setTheme(mode) {
  root.dataset.theme = mode;
  theme.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
let mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try { mode = localStorage.getItem('report-theme') || mode; } catch {}
setTheme(mode);
root.classList.add('theme-ready');
const scenes = document.querySelectorAll('.scene');
function loadScene(image) {
  const original = image.dataset.original;
  image.onerror = () => {
    image.onerror = () => {
      image.hidden = true;
      image.closest('section').classList.add('missing-art');
    };

    image.src = original;
  };
  if (image.complete && !image.naturalWidth) image.onerror();
  if ('IntersectionObserver' in window) image.loading = 'eager';
}
if ('IntersectionObserver' in window) {
  const nearby = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      nearby.unobserve(entry.target);
      loadScene(entry.target);
    }
  }, {rootMargin: '400px 0px'});
  scenes.forEach(image => nearby.observe(image));
} else {
  scenes.forEach(loadScene);
}

document.querySelectorAll('img.screen').forEach(image => {
  image.onerror = () => { image.hidden = true; };
  if (image.complete && !image.naturalWidth) image.hidden = true;
});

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
// Exclude the sticky header and keep video independent of image preloading.
let measurePlayback, syncVisible;
if ('IntersectionObserver' in window) {
  const visible = new Set();
  const pending = new Map();
  const group = new Set(document.querySelectorAll('.phone-scene video, .timeline-films video'));
  const queue = new Set();
  const downloads = new Map();
  const stagger = new Map([...document.querySelectorAll('.timeline-films video')]
    .map((video, i) => [video, i * 85]));
  function canPlay(video) {
    return visible.has(video) && !document.hidden && !reducedMotion.matches &&
      !document.querySelector('dialog[open]');
  }
  // These five short clips can share a viewport. Finish each small file
  // before playback so the decoders never compete for a slow connection.
  function drainQueue() {
    while (queue.size && downloads.size < 2) {
      const video = queue.values().next().value;
      queue.delete(video);
      if (canPlay(video)) download(video);
    }
  }
  async function download(video) {
    const controller = new AbortController();
    downloads.set(video, controller);
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(video.dataset.src, {signal: controller.signal});
      if (!response.ok) throw new Error('Video unavailable');
      const clip = await response.blob();
      if (downloads.get(video) !== controller || !canPlay(video)) return;
      // Reuse this URL for the life of the page, including return visits.
      video.src = URL.createObjectURL(clip);
      playVideo(video);
    } catch {
      if (downloads.get(video) === controller && canPlay(video)) streamVideo(video);
    } finally {
      clearTimeout(timeout);
      if (downloads.get(video) === controller) downloads.delete(video);
      drainQueue();
    }
  }
  function streamVideo(video) {
    video.src = video.dataset.src;
    playVideo(video);
  }
  function startVideo(video) {
    pending.delete(video);
    if (!canPlay(video)) return;
    if (group.has(video) && window.AbortController && window.fetch && URL.createObjectURL) {
      queue.add(video);
      drainQueue();
    } else streamVideo(video);
  }
  function playVideo(video) {
    video.muted = true;
    video.play()?.catch(() => {
      if (video.paused) video.classList.remove('playing');
    });
  }
  function syncVideo(video) {
    if (!canPlay(video)) {
      clearTimeout(pending.get(video));
      pending.delete(video);
      queue.delete(video);
      downloads.get(video)?.abort();
      downloads.delete(video);
      video.pause();
      video.classList.remove('playing');
      // Release the connection if we scrolled away before the first frame.
      if (video.hasAttribute('src') && !video.src.startsWith('blob:') && video.readyState < 2 && !video.currentTime) {
        video.preload = 'none';
        video.removeAttribute('src');
        video.load();
      }
      return;
    }
    if (pending.has(video) || queue.has(video) || downloads.has(video) || !video.paused) return;
    if (video.hasAttribute('src') && !video.error) return playVideo(video);
    // Ignore quick passes and spread out the four timeline decoder starts.
    pending.set(video, setTimeout(() => startVideo(video), 140 + (stagger.get(video) || 0)));
  }
  function updatePlayback(entries) {
    for (const {target: video, intersectionRatio} of entries) {
      if (intersectionRatio >= .1) visible.add(video);
      else visible.delete(video);
      syncVideo(video);
    }
  }
  const videos = document.querySelectorAll('video.screen');
  // The badges can enter much later than the video, especially on phones.
  const cues = document.querySelectorAll('.watch-cue, .timeline-links');
  function updateCues(entries) {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio >= .8) target.classList.add('cue-visible');
      else if (!intersectionRatio) target.classList.remove('cue-visible');
    }
  }
  let playback, cueObserver, inset;
  measurePlayback = height => {
    if (height === inset) return;
    inset = height;
    playback?.disconnect();
    cueObserver?.disconnect();
    const rootMargin = '-' + height + 'px 0px 0px';
    playback = new IntersectionObserver(updatePlayback, {rootMargin, threshold: .1});
    cueObserver = new IntersectionObserver(updateCues, {rootMargin, threshold: [0, .8]});
    videos.forEach(video => playback.observe(video));
    cues.forEach(cue => cueObserver.observe(cue));
  };
  videos.forEach(video => {
    video.addEventListener('playing', () => {
      if (!video.paused) video.classList.add('playing');
    });
    video.addEventListener('error', () => {
      video.classList.remove('playing');
      if (video.src.startsWith('blob:')) {
        URL.revokeObjectURL(video.src);
        video.removeAttribute('src');
        if (canPlay(video)) streamVideo(video);
      }
    });
  });
  syncVisible = () => visible.forEach(syncVideo);
  window.addEventListener('online', syncVisible);
  document.addEventListener('visibilitychange', syncVisible);
  reducedMotion.addEventListener?.('change', syncVisible);
  window.addEventListener('pageshow', syncVisible);
}

function select(index, animate = true) {
  const next = links[index];
  if (animate && current === next) return;
  const start = indicator.getBoundingClientRect();
  const origin = nav.getBoundingClientRect();
  current?.removeAttribute('aria-current');
  next.setAttribute('aria-current', 'location');
  current = next;
  indicator.getAnimations?.().forEach(animation => animation.cancel());
  const width = next.offsetWidth;
  const endX = next.offsetLeft;
  const endY = next.offsetTop + (next.offsetHeight - 22) / 2;
  const shape = (x,y,sx,sy) => `translate(${x}px,${y}px) scale(${sx},${sy})`;
  const end = shape(endX,endY,1,1);
  indicator.style.width = width + 'px';
  indicator.style.transform = end;
  if (!indicator.animate || !animate || reducedMotion.matches || !start.width) return;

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
const meter = document.querySelector('.meter div');
let rows = [];
let frame = 0;
function updateSection() {
  frame = 0;
  if (document.querySelector('dialog[open]')) return;
  const total = root.scrollHeight - innerHeight;
  const line = scrollY + header.offsetHeight + innerHeight * .26;
  let row = rows[0];
  for (const candidate of rows) {
    if (candidate.top > line) break;
    row = candidate;
  }
  if (scrollY >= total - 2) row = rows[rows.length - 1];
  if (row && !row.indices.includes(links.indexOf(current))) select(row.indices[0]);
  meter.style.transform = 'scaleX(' + Math.min(1, Math.max(0,scrollY / (total || 1))) + ')';
}
function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateSection);
}
function measure() {
  rows = [];
  sections.forEach((section,index) => {
    const top = Math.round(section.getBoundingClientRect().top + scrollY);
    const previous = rows[rows.length-1];
    if (previous && previous.top === top) previous.indices.push(index);
    else rows.push({top,indices:[index]});
  });
  measurePlayback?.(header.offsetHeight);
  root.style.setProperty('--header-height',header.offsetHeight + 'px');
  select(Math.max(0,links.indexOf(current)),false);
  scheduleUpdate();
}
links.forEach((link,index) => link.addEventListener('click', () => select(index)));
window.addEventListener('scroll',scheduleUpdate,{passive:true});
window.addEventListener('resize',measure);
window.addEventListener('load',measure);
if ('ResizeObserver' in window) {
  const layout = new ResizeObserver(measure);
  layout.observe(header);
  layout.observe(document.querySelector('main'));
}
select(Math.max(0,links.findIndex(link => link.hash === location.hash)),false);
measure();

function openTray(dialog, target) {
  select(sections.indexOf(dialog.closest('section')));
  const trigger = document.activeElement.getBoundingClientRect();
  const drift = (center, viewport) => Math.max(-32, Math.min(32, (center - viewport / 2) * .12));
  dialog.style.setProperty('--from-x', drift(trigger.left + trigger.width / 2, innerWidth) + 'px');
  dialog.style.setProperty('--from-y', drift(trigger.top + trigger.height / 2, innerHeight) + 'px');
  dialog.showModal();
  syncVisible?.();
  dialog.scrollTop = target ? target.getBoundingClientRect().top - dialog.getBoundingClientRect().top - 90 : 0;
}
if (typeof document.createElement('dialog').showModal === 'function') {
  document.querySelectorAll('.fallback').forEach(content => {
    const section = content.closest('section');
    const trigger = section.querySelector('.more');
    const dialog = document.createElement('dialog');
    dialog.id = content.id;
    dialog.setAttribute('aria-labelledby',content.getAttribute('aria-labelledby'));
    dialog.append(...content.childNodes);
    content.replaceWith(dialog);
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.onclick = event => {
      event.preventDefault();
      openTray(dialog);
    };
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close';
    close.setAttribute('aria-label','Close details');
    close.textContent = '×';
    dialog.querySelector('.close').replaceWith(close);
    close.onclick = event => {
      event.preventDefault();
      dialog.close();
    };
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close',() => {
      syncVisible?.();
      if (location.hash && dialog.contains(document.getElementById(location.hash.slice(1)))) {
        history.replaceState(null,'','#' + section.id);
      }
      scheduleUpdate();
    });
  });
  function deepLink() {
    const target = document.getElementById(location.hash.slice(1));
    const dialog = target?.closest('dialog');
    const previous = document.querySelector('dialog[open]');
    if (previous && previous !== dialog) previous.close();
    if (dialog && !dialog.open) {
      dialog.closest('section').scrollIntoView();
      openTray(dialog, target === dialog ? null : target);
    }
    const index = links.findIndex(link => link.hash === location.hash);
    if (index >= 0) select(index);
  }
  window.addEventListener('hashchange',deepLink);
  deepLink();
}

const narrow = matchMedia('(max-width: 700px)');
function drawSignals() {
  const paths = document.createDocumentFragment();
  for (let i = 0; i < 48; i++) {
    const t = i / 47;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = '';
    for (let k = 0; k <= 80; k++) {
      const x = k / 80;
      const y = narrow.matches ? .84 + .085*Math.sin(7*x+3*t) + .09*t :
        .62 + .16*Math.sin(7*x+2*t) + .28*Math.sin(11*x-3*t)*x - .21*x;
      d += (k ? 'L' : 'M') + k*15 + ' ' + (y*800).toFixed(2);
    }
    path.setAttribute('d', d);
    path.setAttribute('stroke-opacity', .15 + t*.52);
    paths.append(path);
  }
  document.querySelectorAll('.signal').forEach(svg => svg.replaceChildren(paths.cloneNode(true)));
}
drawSignals();
narrow.addEventListener?.('change', drawSignals);

