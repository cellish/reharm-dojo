// リハモ道場 — service worker (the shared template, dojo-shared ui 0.3.0; ui/docs/DESIGN.md 2.4; D55, QUEUE T70)
// Raise `version` whenever the app is published: that changes this file, so browsers install the new worker.
// Pages and JS/CSS: network first (cache: 'no-cache'); the cache is only for offline. The SoundFont and the wasm
// (vendor/dojo-shared/audio/assets/) are cache first in reharm-audio, stored when first used.
// Only this app's own caches are ever deleted (every dojo app shares the cellish.github.io origin).
self.DOJO_SW = {
  app: 'reharm',
  version: 8,
  shell: [
    './',
    './index.html',
    './manifest.webmanifest',
    './vendor/dojo-shared/ui/src/menu.css',
    './css/style.css',
    './vendor/dojo-shared/ui/src/theme.js',
    './vendor/dojo-shared/core/src/pitch.js',
    './vendor/dojo-shared/core/src/time.js',
    './vendor/dojo-shared/core/src/key.js',
    './vendor/dojo-shared/core/src/chord.js',
    './vendor/dojo-shared/core/data/chord-qualities.js',
    './vendor/dojo-shared/core/src/playback.js',
    './vendor/dojo-shared/core/src/score.js',
    './vendor/dojo-shared/engrave/vendor/vexflow-bravura.js',
    './vendor/dojo-shared/engrave/src/geo.js',
    './vendor/dojo-shared/engrave/src/engrave.js',
    './vendor/dojo-shared/ui/src/i18n.js',
    './vendor/dojo-shared/ui/src/bind.js',
    './vendor/dojo-shared/ui/src/store.js',
    './vendor/dojo-shared/ui/src/pwa.js',
    './vendor/dojo-shared/ui/src/menu.js',
    './js/songs.js',
    './js/music.js',
    './js/theory.js',
    './js/state.js',
    './js/score.js',
    './js/guide.js',
    './vendor/dojo-shared/audio/src/schedule.js',
    './vendor/dojo-shared/audio/src/osc.js',
    './vendor/dojo-shared/audio/src/clock.js',
    './vendor/dojo-shared/audio/src/audio.js',
    './js/playback.js',
    './js/audio.js',
    './js/app.js',
    './vendor/dojo-shared/audio/src/worklet.js',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
  ]
};
importScripts('vendor/dojo-shared/ui/src/sw-template.js');
