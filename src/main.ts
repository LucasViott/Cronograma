import '@fontsource-variable/montserrat/wght.css';
import './index.css';
import { TESTE } from './config';
import { THEME_KEY } from './constants';
import { $, $$, addDays, dateOf, firstName, fmtDM, fmtLong, hashPassword, isoOf, normalizeName, plural, todayISO } from './utils';
import { addPlanned, addTask, commit, connect, data, enter, findPlanned, findTask, flush, goTo, isLeader, lateTasks, load, me, removePlanned, removeTask, removeUser, resetTo, saveUI, seedPredefined, setOnChange, sync, ui, updatePlanned, updateTask } from './store';
import { dayDetail, isWorkday, login, loginView, quickChips, quickParse, shell, tip } from './views';
import { confirmar, modal, toast } from './ui';
import { carteirasForm, passwordForm, taskForm, userForm } from './forms';
import { exportForm, importForm } from './excel';
import { demoData } from './demo';
import type { Tab } from './types';

const app = $('#app')!;
let detail: { iso: string; el: HTMLElement } | null = null;

/** Redesenha a tela preservando foco, cursor e o que está digitado. */
function render() {
  const a = document.activeElement as HTMLInputElement | null, id = a && app.contains(a) ? a.id : '';
  let sel: [number | null, number | null] | null = null;
  try { if (id && 'selectionStart' in a!) sel = [a!.selectionStart, a!.selectionEnd]; } catch { /* campo sem cursor */ }
  const typed = $$<HTMLInputElement>('.login input', app).map(i => [i.id, i.value]);
  if (!me()) {
    if (ui.userId && !sync.ready && sync.status !== 'offline') login.step = 'wait'; else if (login.step === 'wait') login.step = 'name';
    app.innerHTML = loginView();
    typed.forEach(([i, v]) => { const f = document.getElementById(i) as HTMLInputElement | null; if (f && v) f.value = v; });
  } else {
    if (ui.tab === 'team' && !isLeader()) ui.tab = 'daily';
    const strip = $('.days', app)?.scrollLeft;
    app.innerHTML = shell();
    if (strip) $('.days', app)?.scrollTo(strip, 0); else { const d = $('.days', app), c = $('.wd[aria-current]', app); if (d && c) d.scrollLeft = c.offsetLeft - d.offsetLeft - d.clientWidth / 2 + c.clientWidth / 2; }
    if (detail) detail.el.innerHTML = dayDetail(detail.iso);
  }
  const f = id && document.getElementById(id) as HTMLInputElement | null;
  if (f) { f.focus({ preventScroll: true }); try { if (sel) f.setSelectionRange(sel[0], sel[1]); } catch { /* idem */ } }
}
setOnChange(render);

function go(tab: Tab) {
  ui.tab = tab; ui.bell = false;
  saveUI(); render();
  window.scrollTo(0, 0);
}
function theme(t: string) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(THEME_KEY, t); } catch { /* sem armazenamento */ }
}
function openDetail(iso: string) {
  const old = $('dialog[open]') as HTMLDialogElement | null;
  if (old) old.close();
  modal({
    title: fmtLong(iso), wide: true, body: `<div id="dd">${dayDetail(iso)}</div>`,
    extra: `<button type="button" class="btn red" data-a="new-on" data-v="${iso}">Nova tarefa</button><button type="button" class="btn" data-a="open-day" data-v="${iso}">Abrir o dia</button>`,
    onOpen: d => { detail = { iso, el: $('#dd', d)! }; }, onClose: () => { detail = null; }
  });
}
const nextWork = (iso: string) => { let d = addDays(iso < todayISO() ? todayISO() : iso, iso < todayISO() ? 0 : 1); while (!isWorkday(d)) d = addDays(d, 1); return d; };
const seeLate = () => { ui.carteira = ui.cat = ''; ui.allLate = true; goTo(todayISO()); go('daily'); $('.atraso')?.scrollIntoView({ block: 'center' }); };
function moveCal(n: number) { const d = new Date(ui.cal.year, ui.cal.month + n, 1); ui.cal = { year: d.getFullYear(), month: d.getMonth() }; render(); }
function movePeriod(n: number) {
  if (!n) ui.periodRef = todayISO();
  else if (ui.period === 'week') ui.periodRef = addDays(ui.periodRef, 7 * n);
  else { const d = dateOf(ui.periodRef); ui.periodRef = isoOf(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
  render();
}

/** Toda ação da tela passa por aqui: data-a="nome". */
const A: Record<string, (el: HTMLElement, v: string) => void | Promise<void>> = {
  tab: (_, v) => go(v as Tab), 'go-team': () => go('team'),
  fold: () => { ui.collapsed = !ui.collapsed; saveUI(); render(); },
  save: async () => {
    if (await flush()) toast(TESTE ? 'Versão de teste: tudo está gravado neste navegador.' : 'Tudo salvo na nuvem.');
    else if (sync.status === 'offline') toast('Sem conexão. As alterações estão neste navegador e serão enviadas assim que a rede voltar.');
  },
  bell: () => { ui.bell = !ui.bell; render(); },
  'read-all': () => { data.notifications.forEach(n => { if (n.userId === ui.userId) n.seen = true; }); commit(); },
  clear: () => { ui.carteira = ui.cat = ''; saveUI(); render(); },
  day: (_, v) => { goTo(v); render(); }, today: () => { goTo(todayISO()); go('daily'); },
  'week-1': () => { goTo(addDays(ui.date, -7)); render(); }, week1: () => { goTo(addDays(ui.date, 7)); render(); },
  'cal-1': () => moveCal(-1), cal1: () => moveCal(1), 'cal-today': () => { goTo(todayISO()); render(); },
  period: (_, v) => { ui.period = v as 'week' | 'month'; saveUI(); render(); }, 'per-1': () => movePeriod(-1), per0: () => movePeriod(0), per1: () => movePeriod(1),
  pf: (_, v) => { ui.plannedFilter = v as typeof ui.plannedFilter; saveUI(); render(); },
  'all-late': () => { ui.allLate = !ui.allLate; render(); }, 'see-late': seeLate, 'team-late': () => { ui.viewId = null; seeLate(); },
  person: (_, v) => { ui.viewId = v; go('daily'); },
  'person-day': (el, v) => { ui.viewId = v; goTo(el.dataset.d!); go('daily'); },
  'open-detail': (_, v) => openDetail(v),
  'open-day': (_, v) => { ($('dialog[open]') as HTMLDialogElement | null)?.close(); goTo(v); go('daily'); },
  new: () => taskForm({ date: ui.date }), 'new-plan': () => taskForm({ plan: true, date: todayISO() }),
  'new-on': (_, v) => { const d = $('dialog[open]') as HTMLDialogElement | null; d?.close(); taskForm({ date: v, onDone: d ? () => openDetail(v) : undefined }); },
  'edit-plan': (_, v) => taskForm({ id: v, plan: true }),
  edit: el => { const li = el.closest<HTMLElement>('[data-id]')!; taskForm({ id: li.dataset.id, plan: 'plan' in li.dataset }); },
  toggle: el => {
    const li = el.closest<HTMLElement>('[data-id]')!, id = li.dataset.id!, plan = 'plan' in li.dataset, t = plan ? findPlanned(id) : findTask(id)?.t;
    if (!t) return;
    const flip = (done: boolean) => { plan ? updatePlanned(id, { done }) : updateTask(id, { done }); commit(); };
    const done = !t.done;
    flip(done);
    if (done) toast(`Concluída: ${t.title}`, () => flip(false));
  },
  postpone: el => {
    const f = findTask(el.closest<HTMLElement>('[data-id]')!.dataset.id!);
    if (!f) return;
    const from = f.iso, to = nextWork(from);
    updateTask(f.t.id, {}, to); commit();
    toast(`Adiada para ${fmtDM(to)}.`, () => { updateTask(f.t.id, {}, from); commit(); });
  },
  'to-today': el => {
    const f = findTask(el.closest<HTMLElement>('[data-id]')!.dataset.id!);
    if (!f) return;
    const from = f.iso;
    updateTask(f.t.id, {}, todayISO()); commit();
    toast('Tarefa trazida para hoje.', () => { updateTask(f.t.id, {}, from); commit(); });
  },
  'all-today': () => {
    const l = lateTasks();
    l.forEach(({ t }) => updateTask(t.id, {}, todayISO())); commit();
    toast(`${plural(l.length, 'tarefa trazida', 'tarefas trazidas')} para hoje.`, () => { l.forEach(({ iso, t }) => updateTask(t.id, {}, iso)); commit(); });
  },
  // Excluir é imediato e reversível: troca a pergunta de confirmação por um "Desfazer".
  del: el => {
    const li = el.closest<HTMLElement>('[data-id]')!, id = li.dataset.id!;
    if ('plan' in li.dataset) { const t = removePlanned(id); commit(); if (t) toast(`Excluído: ${t.title}`, () => { addPlanned(t, false); commit(); }); }
    else { const f = removeTask(id); commit(); if (f) toast(`Excluída: ${f.t.title}`, () => { addTask(f.iso, f.t, false); commit(); }); }
  },
  profile: () => userForm(ui.userId!), password: passwordForm, carteiras: carteirasForm, import: importForm, export: exportForm,
  'new-user': () => userForm(), 'edit-user': (_, v) => userForm(v),
  'del-user': async (_, v) => {
    const u = data.users[v], n = Object.values(data.daily).flat().filter(t => t.ownerId === v).length + data.planned.filter(t => t.ownerId === v).length;
    if (!await confirmar(`Remover ${u.name}?`, `O acesso é encerrado e ${n ? `${plural(n, 'tarefa é apagada', 'tarefas são apagadas')}` : 'nenhuma tarefa é afetada'}. Isso não pode ser desfeito. Se precisar do histórico, exporte antes.`, `Remover ${firstName(u.name)}`)) return;
    removeUser(v); commit(); toast(`${u.name} não tem mais acesso.`);
  },
  theme: () => { theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); render(); },
  logout: async () => {
    if (sync.dirty && !await confirmar('Sair agora?', 'Há alterações ainda não enviadas. Elas ficam neste navegador e seguem para a nuvem quando você voltar.', 'Sair mesmo assim')) return;
    ui.userId = null; Object.assign(login, { step: 'name', userId: '', error: '', name: '' });
    saveUI(); render(); $('#l-name')?.focus();
  },
  'login-back': () => { Object.assign(login, { step: 'name', error: '' }); render(); $('#l-name')?.focus(); },
  forgot: () => { login.error = 'Peça a um líder para definir uma nova senha em Equipe, Editar.'; render(); },
  demo: (_, v) => { enter(data.users[v] || Object.values(data.users)[0]); saveUI(); render(); },
  reset: async () => { if (await confirmar('Recomeçar os dados de teste?', 'Tudo o que você criou neste teste será trocado pelos dados iniciais.', 'Recomeçar')) { resetTo(demoData()); if (!me()) ui.userId = null; render(); toast('Dados de teste recomeçados.'); } }
};

document.addEventListener('click', e => {
  const t = e.target as HTMLElement, el = t.closest<HTMLElement>('[data-a]');
  if (ui.bell && !t.closest('.pop,.bell')) { ui.bell = false; if (!el) render(); }
  hideTip();
  if (el) { if (ui.bell && el.closest('.pop') && el.dataset.a !== 'read-all') ui.bell = false; void A[el.dataset.a!]?.(el, el.dataset.v || ''); }
});
document.addEventListener('change', e => {
  const s = e.target as HTMLSelectElement;
  if (!s.dataset.c) return;
  if (s.dataset.c === 'user') ui.viewId = s.value || null; else ui[s.dataset.c as 'carteira' | 'cat'] = s.value;
  saveUI(); render();
});
document.addEventListener('input', e => {
  const i = e.target as HTMLInputElement;
  if (i.id === 'quick') { ui.quick = i.value; $('#chips')!.innerHTML = quickChips(); }
});
document.addEventListener('submit', e => {
  const f = e.target as HTMLElement;
  if (f.id === 'quick-form') {
    e.preventDefault();
    const q = quickParse();
    if (!q.title) return $('#quick')?.focus();
    const { date, ...rest } = q;
    ui.quick = '';
    const t = addTask(date, { ...rest, notes: '' });
    commit();
    $('#quick')?.focus();
    toast(date === ui.date ? 'Tarefa adicionada.' : `Tarefa adicionada em ${fmtDM(date)}.`, () => { removeTask(t.id); commit(); });
  }
  if (f.id === 'login-form') { e.preventDefault(); doLogin(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.bell) { ui.bell = false; render(); $('#bell')?.focus(); }
  const t = e.target as HTMLElement;
  if (e.ctrlKey || e.metaKey || e.altKey || !me() || $('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if (e.key.toLowerCase() === 'n') { e.preventDefault(); ui.tab === 'planned' ? A['new-plan'](t, '') : A.new(t, ''); }
});

/* Resumo da pessoa ao passar o mouse ou focar, na visão do mês */
const tipEl = $('#tip')!;
const hideTip = () => { tipEl.hidden = true; };
const showTip = (e: Event) => {
  const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-tip]');
  if (!b) return hideTip();
  tipEl.innerHTML = tip(b.dataset.v!, b.dataset.d!); tipEl.hidden = false;
  const r = b.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = `${Math.max(8, r.right + 8 + w < innerWidth ? r.right + 8 : r.left - w - 8)}px`;
  tipEl.style.top = `${Math.max(8, Math.min(r.top, innerHeight - h - 8))}px`;
};
document.addEventListener('mouseover', showTip);
document.addEventListener('focusin', showTip);
window.addEventListener('scroll', hideTip, { passive: true });

function doLogin() {
  const v = (s: string) => $<HTMLInputElement>(s)?.value || '';
  const err = (m: string, f: string) => { login.error = m; render(); $(f)?.focus(); };
  const u = data.users[login.userId];
  login.error = '';
  if (login.step === 'name') {
    login.name = v('#l-name').trim();
    const n = normalizeName(login.name), all = Object.values(data.users);
    const near = all.filter(x => normalizeName(x.name).startsWith(n));
    const hit = all.find(x => normalizeName(x.name) === n) || (near.length === 1 && n.length > 2 ? near[0] : null);
    if (!hit) return err(near.length > 1 && n ? 'Há mais de uma pessoa com este nome. Inclua o sobrenome.' : 'Nome não encontrado. Confira a grafia ou peça o cadastro a um líder.', '#l-name');
    // Sem ter lido a nuvem não dá para saber se a pessoa já tem senha; criar uma agora apagaria a verdadeira.
    if (!hit.passwordHash && !sync.ready) return err(sync.status === 'offline' ? 'Sem conexão com o banco de dados. Verifique a rede e tente de novo.' : 'Ainda conectando ao banco de dados. Tente de novo em alguns segundos.', '#l-name');
    login.userId = hit.id; login.step = hit.passwordHash ? 'pwd' : 'setup';
    render(); $('.login input')?.focus();
  } else if (login.step === 'pwd') {
    if (hashPassword(v('#l-pwd')) !== u.passwordHash) return err('Senha incorreta. Tente de novo.', '#l-pwd');
    done();
  } else if (login.step === 'setup') {
    if (v('#l-new').length < 4) return err('A senha precisa de pelo menos 4 caracteres.', '#l-new');
    if (v('#l-new') !== v('#l-new2')) return err('As duas senhas estão diferentes.', '#l-new2');
    data.users[u.id] = { ...u, passwordHash: hashPassword(v('#l-new')), updatedAt: Date.now() };
    done(true);
  }
  function done(changed = false) {
    enter(data.users[u.id]);
    Object.assign(login, { step: 'name', userId: '', name: '' });
    if (changed) commit(); else { saveUI(); render(); }
  }
}

/* Virada do dia com a aba aberta: quem estava em "hoje" continua em hoje. */
let day = todayISO();
const newDay = () => { const h = todayISO(); if (h !== day) { if (ui.date === day) goTo(h); if (ui.periodRef === day) ui.periodRef = h; day = h; render(); } };
setInterval(newDay, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
window.addEventListener('beforeunload', e => { if (sync.dirty) e.preventDefault(); });

let t0: string | null = null;
try { t0 = localStorage.getItem(THEME_KEY); } catch { /* sem armazenamento */ }
theme(t0 === 'dark' || t0 === 'light' ? t0 : 'light');
if (!load() && TESTE) resetTo(demoData());
if (!TESTE) seedPredefined();
render();
void connect();
