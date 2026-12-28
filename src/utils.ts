import { CATEGORIES } from './constants';
import type { Status, TaskItem, UserProfile } from './types';

export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
export const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export const plural = (n: number, um: string, varios = um + 's') => `${n} ${n === 1 ? um : varios}`;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const firstName = (n: string) => (n || '').trim().split(/\s+/)[0] || '';
export const pad = (n: number) => String(n).padStart(2, '0');

export function normalizeName(s: string): string {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ');
}

/** Mesmo formato da versão atual, para que as senhas já cadastradas continuem valendo. */
export function hashPassword(pwd: string): string {
  const s = 'cronoplano:' + String(pwd || '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/* ---------- Datas (sempre locais, sempre AAAA-MM-DD por dentro) ---------- */
export const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => isoOf(new Date());
export function dateOf(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(iso: string, n: number): string {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}
/** A semana começa no domingo em todas as telas. */
export const weekStart = (iso: string) => addDays(iso, -dateOf(iso).getDay());
export const isWeekend = (iso: string) => dateOf(iso).getDay() % 6 === 0;
export const daysBetween = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86400000);
/** Rejeita datas que não existem, como 31/02. */
export function makeISO(y: number, m: number, d: number): string | null {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? isoOf(dt) : null;
}
const loc = (iso: string, o: Intl.DateTimeFormatOptions) => dateOf(iso).toLocaleDateString('pt-BR', o);
export const fmtLong = (iso: string) => cap(loc(iso, { weekday: 'long', day: 'numeric', month: 'long' }));
export const fmtShort = (iso: string) => loc(iso, { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
export const fmtDM = (iso: string) => iso ? iso.slice(8) + '/' + iso.slice(5, 7) : '';
export const fmtBR = (iso: string) => iso ? `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
export const fmtMonth = (y: number, m: number) => cap(new Date(y, m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
export function fmtStamp(ts: string): string {
  const d = new Date(ts);
  return isNaN(d.getTime()) ? '' : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ---------- Horas ---------- */
export function timeToMin(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
}
/** Fim antes do início conta zero. A versão atual somava 24 h e inflava os indicadores. */
export function durationMin(t: { start?: string; end?: string }): number {
  const a = timeToMin(t.start || ''), b = timeToMin(t.end || '');
  return a === null || b === null || b <= a ? 0 : b - a;
}
export function fmtDur(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h}h${pad(m)}` : h ? `${h}h` : m ? `${m} min` : '0h';
}

/* ---------- Tarefas e pessoas ---------- */
export const catOf = (k: string) => CATEGORIES[k] || { label: 'Sem categoria', short: 'Sem categoria' };
export const taskStatus = (t: TaskItem, iso: string): Status => t.done ? 'done' : iso < todayISO() ? 'late' : 'pending';
export const byTime = (a: TaskItem, b: TaskItem) => (a.start || '99').localeCompare(b.start || '99') || a.title.localeCompare(b.title);

export function initials(name: string): string {
  const p = (name || '?').trim().split(/\s+/);
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
export function avatar(u: Pick<UserProfile, 'name' | 'photo' | 'id'>, cls = ''): string {
  const ok = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u.photo || '');
  let h = 0;
  for (const c of u.id || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ok
    ? `<span class="av ${cls}" aria-hidden="true"><img src="${u.photo}" alt=""></span>`
    : `<span class="av av${h % 4} ${cls}" aria-hidden="true">${esc(initials(u.name))}</span>`;
}

export function resizeImageFile(file: File, max = 120): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) return reject(new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      // Corte quadrado central: a foto aparece em círculo e não pode distorcer.
      const side = Math.min(img.width, img.height), out = Math.min(max, side);
      const c = document.createElement('canvas');
      c.width = c.height = out;
      c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível abrir esta imagem. Tente outra.')); };
    img.src = url;
  });
}
