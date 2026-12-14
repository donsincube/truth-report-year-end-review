const chapters = [...document.querySelectorAll('section')];
const picker = document.querySelector('#chapter');
const next = document.querySelector('#next');

function show() {
  const index = Math.max(0, chapters.findIndex(section => '#' + section.id === location.hash));
  chapters.forEach((section, i) => {
    section.hidden = i !== index;
    // Removing inactive players stops audio and avoids loading hidden chapters.
    section.querySelectorAll('.videos').forEach(group => {
      if (section.hidden) {
        group.querySelectorAll('iframe').forEach(player => player.remove());
      } else if (!group.querySelector('iframe')) {
        group.append(group.querySelector('template').content.cloneNode(true));
      }
    });
  });
  picker.selectedIndex = index;
  next.textContent = index === chapters.length - 1 ? 'Back to first chapter' : 'Next chapter →';
}

picker.onchange = () => location.hash = 'c' + picker.value;
next.onclick = () => location.hash = 'c' + ((picker.selectedIndex + 1) % chapters.length + 1);
window.onhashchange = show;
show();
