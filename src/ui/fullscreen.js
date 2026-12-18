// fullscreen.js: the full-screen button in the top-right corner (design doc, section 2).
//
// It is a plain web-page button on top of the game, so it shows on every screen
// and the browser counts a tap on it as the player's choice (browsers only
// allow full screen right after a tap or click).
//   - Tap it: the game goes full screen. On phones it also tries to stay sideways.
//   - In full screen, the same corner shows an "exit" picture. Tap it to go back.
//     (Esc on a computer, or the phone's back gesture, also leaves full screen.)
//   - iPhones: Safari doesn't let web pages go full screen, so the button hides.
//     Adding the game to the Home Screen opens it without the browser bars instead.

import { sfx } from '../systems/sounds.js';

const ENTER_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/></svg>';
const EXIT_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6"/></svg>';

const root = document.documentElement;

function canFullscreen() {
  return Boolean(
    (document.fullscreenEnabled && root.requestFullscreen) ||
    (document.webkitFullscreenEnabled && root.webkitRequestFullscreen)
  );
}

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

async function enter() {
  try {
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
    // On phones, try to keep it sideways while in full screen. Not every
    // browser allows this; if it says no, the game still works.
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (err) {
    // The browser said no. Nothing breaks; the game keeps running as it was.
  }
}

function exit() {
  if (screen.orientation && screen.orientation.unlock) {
    try { screen.orientation.unlock(); } catch (err) { /* fine */ }
  }
  if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
}

export function setupFullscreen() {
  const button = document.getElementById('fullscreen');
  if (!button) return;

  // Already opened from the Home Screen without browser bars, or full screen
  // isn't allowed here (iPhone Safari): no button.
  const standalone = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (!canFullscreen() || standalone) {
    button.hidden = true;
    return;
  }

  const show = () => {
    const on = isFullscreen();
    button.innerHTML = on ? EXIT_ICON : ENTER_ICON;
    button.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    button.classList.toggle('on', on);
  };

  // Keep the tap from reaching the game underneath.
  const stop = (e) => e.stopPropagation();
  button.addEventListener('pointerdown', stop);
  button.addEventListener('touchstart', stop, { passive: true });
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.tap();
    if (isFullscreen()) exit(); else enter();
  });

  document.addEventListener('fullscreenchange', show);
  document.addEventListener('webkitfullscreenchange', show);
  show();
  button.hidden = false;
}
