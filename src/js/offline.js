// Offline mode: saves the whole game on the device so it opens without internet.
import { SET_IDS } from './data.js';

const CACHE = 'cssQuiz.offline.v1'; // keep in sync with sw.js

// Everything the game needs. Add new files here (question sets are added automatically).
export const FILES = [
  './',
  'dist/output.css',
  'src/js/main.js',
  'src/js/data.js',
  'src/js/quiz.js',
  'src/js/storage.js',
  'src/js/ui.js',
  'src/js/offline.js',
  ...SET_IDS.map((id) => `data/${id}.json`),
  'assets/fonts/jetbrains-mono.woff2',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
  'manifest.webmanifest',
];

// name: 'unsupported' | 'idle' | 'downloading' | 'ready' | 'error'
let status = { name: 'idle', done: 0, total: FILES.length };
let onChange = () => {};
let syncing = null; // background update in progress

function setStatus(name, done = 0) {
  status = { name, done, total: FILES.length };
  onChange(status);
}

export function getStatus() {
  return status;
}

function isSupported() {
  return 'serviceWorker' in navigator && 'caches' in window;
}

// Fetch everything first, then save, so a failed download never leaves a half-updated copy.
async function saveAll(onProgress = () => {}) {
  let done = 0;
  const responses = await Promise.all(
    FILES.map(async (file) => {
      const res = await fetch(file, { cache: 'no-cache', headers: { 'x-offline-sync': '1' } });
      if (!res.ok) throw new Error(`${file}: ${res.status}`);
      const body = await res.blob();
      onProgress(++done);
      return [file, new Response(body, { headers: { 'content-type': res.headers.get('content-type') ?? '' } })];
    })
  );
  const cache = await caches.open(CACHE);
  await Promise.all(responses.map(([file, res]) => cache.put(file, res)));
}

async function isSaved() {
  if (!(await caches.has(CACHE)) || !(await navigator.serviceWorker.getRegistration())) return false;
  const cache = await caches.open(CACHE);
  return Boolean(await cache.match('./'));
}

// Call once on startup. Updates the saved copy in the background when online.
export async function init(listener) {
  onChange = listener;
  if (!isSupported()) return setStatus('unsupported');
  try {
    if (!(await isSaved())) return setStatus('idle');
    setStatus('ready');
    if (navigator.onLine) syncing = saveAll().catch(() => {}); // keep the old copy on failure
  } catch {
    setStatus('unsupported'); // storage blocked, e.g. some private windows
  }
}

export async function download() {
  if (status.name !== 'idle' && status.name !== 'error') return;
  setStatus('downloading');
  try {
    await saveAll((done) => setStatus('downloading', done));
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear it
    setStatus('ready');
  } catch {
    await caches.delete(CACHE).catch(() => {});
    setStatus('error');
  }
}

export async function remove() {
  await syncing;
  const registration = await navigator.serviceWorker.getRegistration();
  await registration?.unregister();
  await caches.delete(CACHE);
  setStatus('idle');
}
