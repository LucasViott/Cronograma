import { TESTE } from './config';
import { CATEGORIES, LEGACY_CAT_MAP, PREDEFINED_USERS, STORAGE_KEY } from './constants';
import { emptyData, mergeAppData } from './merge';
import { normalizeName, pad, timeToMin, todayISO, uid } from './utils';
import type { AppData, PlannedTaskItem, SyncStatus, TaskItem, UIState, UserProfile } from './types';

export const data: AppData = emptyData();

const hoje = new Date();
export const ui: UIState = {
  tab: 'daily', date: todayISO(), cal: { year: hoje.getFullYear(), month: hoje.getMonth() },
  userId: null, viewId: null, plannedFilter: 'all', carteira: '', cat: '',
  period: 'week', periodRef: todayISO(), quick: '', filt: false, showDone: false, bell: false, collapsed: false
};

export const sync = { status: (TESTE ? 'local' : 'saving') as SyncStatus, dirty: false, ready: TESTE, bytes: 0 };

let onChange = () => {};
export const setOnChange = (f: () => void) => { onChange = f; };

/* ---------- Leitura ---------- */
export const users = () => Object.values(data.users).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
export const me = (): UserProfile | null => (ui.userId && data.users[ui.userId]) || null;
export const isLeader = () => me()?.role === 'leader';
/** null = equipe inteira (só líder). */
export const viewed = (): UserProfile | null => isLeader() ? (ui.viewId && data.users[ui.viewId]) || null : me();
export const isTeamView = () => isLeader() && !viewed();
export const userName = (id: string) => data.users[id]?.name || 'Pessoa removida';
export const visible = (t: TaskItem) => {
  const v = viewed();
  return (v ? t.ownerId === v.id : isLeader()) && (!ui.carteira || t.carteira === ui.carteira) && (!ui.cat || t.cat === ui.cat);
};
export const tasksOn = (iso: string) => (data.daily[iso] || []).filter(visible);
export const allTasks = () => Object.entries(data.daily).flatMap(([iso, a]) => a.map(t => ({ iso, t })));
export const lateTasks = () => {
  const h = todayISO();
  return allTasks().filter(({ iso, t }) => iso < h && !t.done && visible(t)).sort((a, b) => a.iso.localeCompare(b.iso));
};
export function findTask(id: string): { iso: string; t: TaskItem } | null {
  for (const [iso, a] of Object.entries(data.daily)) {
    const t = a.find(x => x.id === id);
    if (t) return { iso, t };
  }
  return null;
}
export const findPlanned = (id: string) => data.planned.find(t => t.id === id) || null;

/* ---------- Persistência ---------- */
function persist() {
  try {
    const { quick, bell, filt, showDone, ...keep } = ui;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, ui: keep, dirty: sync.dirty }));
  } catch (e) { console.warn('Não foi possível gravar neste navegador:', e); }
}
export const saveUI = persist;

function replaceData(d: AppData) { Object.assign(data, d); }

const isISO = (v: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(v));
function tidy() {
  // O banco vem de versões anteriores: campos ausentes ou fora do formato não podem quebrar a tela.
  const hour = (v: unknown) => { const m = timeToMin(String(v ?? '')); return m === null ? '' : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  const fix = (t: TaskItem) => {
    t.title = String(t.title || 'Sem título'); t.notes = String(t.notes || ''); t.done = !!t.done;
    t.start = hour(t.start); t.end = hour(t.end);
    if (!['alta', 'media', 'baixa'].includes(t.prio)) t.prio = 'media';
    if (LEGACY_CAT_MAP[t.cat]) t.cat = LEGACY_CAT_MAP[t.cat];
    if (t.cat && !CATEGORIES[t.cat]) t.cat = 'capacitacao-inicial';
    if (typeof t.carteira !== 'string') t.carteira = '';
    t.updatedAt ||= 0;
  };
  Object.values(data.daily).forEach(a => a.forEach(fix));
  if (!Array.isArray(data.planned)) data.planned = [];
  data.planned.forEach(fix);
  for (const t of data.planned) {
    if (!isISO(t.date)) t.date = isISO(t.endDate) ? t.endDate! : todayISO();
    if (t.endDate && !isISO(t.endDate)) t.endDate = t.date;
  }
  data.notifications = (data.notifications || []).filter(n => n?.id && isISO(n.taskDate)).map(n => ({ ...n, at: String(n.at || '') }));
  data.carteiraLog ||= {};
  for (const u of Object.values(data.users)) { u.name = String(u.name || 'Sem nome'); u.carteiras = Array.isArray(u.carteiras) ? u.carteiras : []; }
}

export function load(): boolean {
  let found = false;
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (p?.users) {
      found = true;
      const { ui: old, dirty, ...rest } = p;
      // Fechou o navegador antes de enviar: a pendência é retomada assim que o banco responder.
      if (!TESTE) sync.dirty = dirty !== false;
      replaceData({ ...emptyData(), ...rest });
      if (old) {
        // Chaves antigas (currentUserId) continuam valendo, para ninguém precisar entrar de novo.
        ui.userId = old.userId || old.currentUserId || null;
        const v = old.viewId || old.viewUserId;
        ui.viewId = v && data.users[v] ? v : null;
        if (['daily', 'month', 'planned', 'dashboard', 'team', 'settings'].includes(old.tab)) ui.tab = old.tab;
        ui.carteira = old.carteira || ''; ui.cat = old.cat || '';
        ui.plannedFilter = old.plannedFilter || 'all';
        ui.period = old.period || 'week'; ui.collapsed = !!old.collapsed;
      }
    }
  } catch (e) { console.warn('Cópia local ilegível:', e); }
  tidy();
  return found;
}

/** Carimbo 0: o cadastro padrão nunca vence um perfil real vindo da nuvem. */
export function seedPredefined() {
  const gone = new Set(data.deletedUserIds);
  for (const p of PREDEFINED_USERS)
    if (!gone.has(p.id) && !data.users[p.id])
      data.users[p.id] = { ...p, passwordHash: '', photo: '', lastActivityAt: '', updatedAt: 0 };
}

export function resetTo(d: AppData) { replaceData(d); persist(); }

/* ---------- Sincronização ---------- */
let remote: typeof import('./firebase') | null = null;
let rev = 0, timer = 0, saving = false;

function setSync(s: SyncStatus) { if (sync.status !== s) { sync.status = s; onChange(); } }

function absorb(remoteData: Partial<AppData> | null) {
  replaceData(mergeAppData(data, remoteData));
  tidy();
  persist();
  sync.bytes = new Blob([JSON.stringify(data)]).size;
}

export async function connect() {
  if (TESTE) return;
  window.addEventListener('online', retry);
  window.setInterval(retry, 10000);
  await open();
}
const retry = () => { if (!remote) void open(); else if (sync.dirty) void flush(); };

let opening = false;
async function open() {
  if (opening) return;
  opening = true;
  try {
    // A condição precisa estar aqui dentro para o empacotador descartar o Firebase na versão de teste.
    remote = TESTE ? null : await import('./firebase');
    remote!.listen(d => {
      const first = !sync.ready;
      absorb(d);
      sync.ready = true;
      if (!sync.dirty) sync.status = 'ok';
      if (!d) commit(); // banco ainda vazio: grava o cadastro inicial
      else if (first && sync.dirty) void flush();
      onChange();
    }, () => setSync('offline'));
  } catch { remote = null; setSync('offline'); } finally { opening = false; }
}

export async function flush(): Promise<boolean> {
  if (TESTE) return true;
  clearTimeout(timer);
  if (saving) return false;
  if (!remote || !sync.ready) { setSync('offline'); return false; }
  saving = true;
  setSync('saving');
  const sent = rev;
  try {
    const timeout = new Promise<never>((_, no) => setTimeout(() => no(new Error('tempo esgotado')), 15000));
    // absorb() une de novo com a memória: o que foi digitado durante o envio não se perde.
    absorb(await Promise.race([remote.save(() => data), timeout]));
    sync.dirty = rev !== sent;
    sync.status = sync.dirty ? 'saving' : 'ok';
    persist();
    onChange();
    return true;
  } catch (e) {
    console.warn('[sincronização]', e);
    setSync('offline');
    return false;
  } finally {
    saving = false;
    if (rev !== sent && sync.status !== 'offline') timer = window.setTimeout(flush, 300);
  }
}

export function commit() {
  rev++;
  if (!TESTE) sync.dirty = true;
  persist();
  if (!TESTE) {
    sync.status = 'saving';
    clearTimeout(timer);
    timer = window.setTimeout(flush, 800);
  }
  onChange();
}

/* ---------- Ações ---------- */
const now = () => Date.now();
export function touch(id: string) {
  const u = data.users[id];
  // Não mexe em updatedAt: registrar atividade não pode vencer uma edição de perfil feita em outro aparelho.
  if (u) u.lastActivityAt = new Date().toISOString();
}
function notify(userId: string, action: 'created' | 'updated', title: string, date: string) {
  if (!userId || userId === ui.userId) return;
  data.notifications.push({ id: uid(), userId, action, taskTitle: title, taskDate: date, byUserId: ui.userId || '', at: new Date().toISOString(), seen: false });
}
export const notifyUser = notify;

export type Draft = Omit<TaskItem, 'id' | 'done' | 'updatedAt'>;

export function addTask(iso: string, d: Draft & { done?: boolean }, tell = true): TaskItem {
  const t: TaskItem = { done: false, ...d, id: uid(), updatedAt: now() };
  (data.daily[iso] ||= []).push(t);
  touch(t.ownerId);
  if (tell) notify(t.ownerId, 'created', t.title, iso);
  return t;
}
export function updateTask(id: string, patch: Partial<TaskItem>, newIso?: string) {
  const f = findTask(id);
  if (!f) return;
  const iso = newIso || f.iso;
  const t = { ...f.t, ...patch, id, updatedAt: now() };
  data.daily[f.iso] = data.daily[f.iso].filter(x => x.id !== id);
  if (!data.daily[f.iso].length) delete data.daily[f.iso];
  (data.daily[iso] ||= []).push(t);
  touch(t.ownerId);
  if (!('done' in patch)) notify(t.ownerId, 'updated', t.title, iso);
}
export function removeTask(id: string) {
  const f = findTask(id);
  if (!f) return null;
  data.daily[f.iso] = data.daily[f.iso].filter(x => x.id !== id);
  data.deletedTaskIds[id] = now();
  return f;
}
export function addPlanned(d: Draft & { date: string; endDate?: string; done?: boolean }, tell = true) {
  const t: PlannedTaskItem = { done: false, ...d, id: uid(), updatedAt: now() };
  data.planned.push(t);
  touch(t.ownerId);
  if (tell) notify(t.ownerId, 'created', t.title, t.date);
  return t;
}
export function updatePlanned(id: string, patch: Partial<PlannedTaskItem>) {
  const i = data.planned.findIndex(t => t.id === id);
  if (i < 0) return;
  const t = data.planned[i] = { ...data.planned[i], ...patch, id, updatedAt: now() };
  touch(t.ownerId);
  if (!('done' in patch)) notify(t.ownerId, 'updated', t.title, t.date);
}
export function removePlanned(id: string) {
  const t = findPlanned(id);
  if (!t) return null;
  data.planned = data.planned.filter(x => x.id !== id);
  data.deletedTaskIds[id] = now();
  return t;
}

export function setCarteira(name: string, on: boolean) {
  (data.carteiraLog ||= {})[name] = { on, at: now() };
  data.carteiras = data.carteiras.filter(c => c !== name);
  if (on) data.carteiras = [...data.carteiras, name].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
export const findCarteira = (name: string) => data.carteiras.find(c => normalizeName(c) === normalizeName(name));

export function nameTaken(name: string, exceptId = '') {
  return Object.values(data.users).some(u => u.id !== exceptId && normalizeName(u.name) === normalizeName(name));
}
export function addUser(d: Pick<UserProfile, 'name' | 'cargo' | 'email' | 'role' | 'carteiras'>) {
  const base = normalizeName(d.name).replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'pessoa';
  // Quem foi removido deixa o id bloqueado; recadastrar exige um id novo.
  const id = data.users[base] || data.deletedUserIds.includes(base) ? `${base}-${uid()}` : base;
  data.users[id] = { ...d, id, color: '#202328', photo: '', passwordHash: '', lastActivityAt: '', updatedAt: now() };
  return data.users[id];
}
export function removeUser(id: string) {
  delete data.users[id];
  if (!data.deletedUserIds.includes(id)) data.deletedUserIds.push(id);
  for (const iso of Object.keys(data.daily)) data.daily[iso] = data.daily[iso].filter(t => t.ownerId !== id);
  data.planned = data.planned.filter(t => t.ownerId !== id);
  if (ui.viewId === id) ui.viewId = null;
}

export function goTo(iso: string) {
  ui.date = iso;
  ui.cal = { year: +iso.slice(0, 4), month: +iso.slice(5, 7) - 1 };
}
export function enter(u: UserProfile) {
  Object.assign(ui, { userId: u.id, viewId: null, tab: 'daily', carteira: '', cat: '', plannedFilter: 'all', quick: '', filt: false, showDone: false, bell: false, period: 'week', periodRef: todayISO() });
  goTo(todayISO());
}
/** Meta de 2h: Hora operacional + Acompanhamento. */
export function horaOp(ownerId: string, iso: string, dur: (t: TaskItem) => number) {
  const sum = (cat: string) => (data.daily[iso] || []).filter(t => t.ownerId === ownerId && t.cat === cat).reduce((a, t) => a + dur(t), 0);
  const ho = sum('hora-operacional'), ac = sum('acompanhamento');
  return { ho, ac, total: ho + ac };
}
