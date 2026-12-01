// Background music: user-chosen file stored in IndexedDB, one shared <audio>.
const DB = "race-music", STORE = "files", KEY = "bg";
let audio: HTMLAudioElement | null = null;

function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function saveMusic(file: File) {
  const d = await db();
  await new Promise((res, rej) => { const t = d.transaction(STORE, "readwrite"); t.objectStore(STORE).put(file, KEY); t.oncomplete = res; t.onerror = rej; });
  localStorage.setItem("music-name", file.name);
  await loadAndPlay();
}
async function getMusic(): Promise<Blob | null> {
  const d = await db();
  return new Promise((res) => { const r = d.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => res((r.result as Blob) ?? null); r.onerror = () => res(null); });
}
export const musicName = () => localStorage.getItem("music-name");
export const musicEnabled = () => localStorage.getItem("music-on") !== "0";
export function setVolume(v: number) { localStorage.setItem("music-vol", String(v)); if (audio) audio.volume = v; }
export const getVolume = () => Number(localStorage.getItem("music-vol") ?? "0.5");

export async function loadAndPlay() {
  if (!musicEnabled()) return;
  const blob = await getMusic();
  if (!blob) return;
  if (!audio) { audio = new Audio(); audio.loop = true; }
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.src = URL.createObjectURL(blob);
  audio.volume = getVolume();
  await audio.play().catch(() => {});
}
export async function ensurePlaying() {
  if (!musicEnabled()) return;
  if (audio?.src) { if (audio.paused) await audio.play().catch(() => {}); return; }
  await loadAndPlay();
}
export function toggleMusic(on: boolean) {
  localStorage.setItem("music-on", on ? "1" : "0");
  if (on) void ensurePlaying(); else audio?.pause();
}
