// nameInput.js: name your axolotl (design doc, section 16, "Sharing").
//
// A small box on top of the game with a text field, a dice for a random name,
// a check mark and an X. It's a plain web-page box (not drawn by the game) so
// phones show their own keyboard. The name stays on this device; the game only
// shows it on screen and on the picture card.

const NAMES = [
  'Bubbles', 'Noodle', 'Gilly', 'Wiggles', 'Mochi', 'Pickle', 'Sprout', 'Ziggy',
  'Peaches', 'Moonbeam', 'Biscuit', 'Waffles', 'Coral', 'Squishy', 'Pebble', 'Lulu',
];
export const NAME_MAX = 14;

// Letters (any language), numbers, spaces, hyphens and apostrophes only.
export function cleanName(text) {
  return String(text || '')
    .replace(/[^\p{L}\p{N} '\-]/gu, '')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, NAME_MAX);
}

// Open the box. onDone(name) runs with the new name, or isn't called if closed with X.
// An empty name means "not named", which the game shows as Albus (systems/save.js).
export function askName(current, onDone) {
  const old = document.getElementById('name-box');
  if (old) old.remove();

  const box = document.createElement('div');
  box.id = 'name-box';
  box.innerHTML = `
    <div class="name-card" role="dialog" aria-label="Name your axolotl">
      <input type="text" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words"
             spellcheck="false" aria-label="Name" placeholder="Albus">
      <div class="name-buttons">
        <button type="button" class="name-dice" aria-label="Random name">🎲</button>
        <button type="button" class="name-cancel" aria-label="Cancel">✕</button>
        <button type="button" class="name-ok" aria-label="OK">✓</button>
      </div>
    </div>`;
  document.body.appendChild(box);

  const input = box.querySelector('input');
  input.value = cleanName(current);
  const close = (name) => {
    box.remove();
    if (name !== undefined && onDone) onDone(cleanName(name).trim());
  };
  // Keep taps and keys from reaching the game underneath.
  for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown', 'keyup']) {
    box.addEventListener(type, (e) => e.stopPropagation());
  }
  // The whole name is picked when the box opens, so typing replaces it
  // (Albus or the old name) instead of adding to the end.
  input.addEventListener('focus', () => input.select());
  input.addEventListener('input', () => {
    const clean = cleanName(input.value);
    if (clean !== input.value) input.value = clean;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') close(input.value);
    if (e.key === 'Escape') close();
  });
  box.querySelector('.name-dice').addEventListener('click', () => {
    let pick = input.value;
    while (pick === input.value) pick = NAMES[Math.floor(Math.random() * NAMES.length)];
    input.value = pick;
  });
  box.querySelector('.name-cancel').addEventListener('click', () => close());
  box.querySelector('.name-ok').addEventListener('click', () => close(input.value));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  // On a computer the cursor goes straight into the box. (Phones open the
  // keyboard only when the box itself is tapped.)
  if (window.matchMedia('(pointer: fine)').matches) input.focus();
}
