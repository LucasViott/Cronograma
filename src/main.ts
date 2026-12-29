import '@fontsource-variable/montserrat/wght.css';
import './index.css';
import { TESTE } from './config';
import { THEME_KEY } from './constants';
import { $, $$, addDays, dateOf, esc, firstName, fmtDM, fmtLong, hashPassword, isoOf, normalizeName, plural, todayISO } from './utils';
import { addPlanned, addTask, commit, connect, data, enter, findPlanned, findTask, flush, goTo, isLeader, lateTasks, load, me, removePlanned, removeTask, removeUser, resetTo, saveUI, seedPredefined, setOnChange, sync, ui, updatePlanned, updateTask, visible } from './store';
import { dayDetail, greet, isWorkday, login, loginView, miniCal, popLate, popMeta, popPerson, popPlans, popTable, quickChips, quickParse, shell, taskCard, tip } from './views';
import { crono } from './icons';
import { leave, play, shut, snap, welcome, type Mode } from './motion';
import { confirmar, modal, toast } from './ui';
import { carteirasForm, passwordForm, taskForm, userForm } from './forms';
import { exportForm, importForm } from './excel';
import { demoData } from './demo';
import type { Tab } from './types';

const app = $('#app')!;
/** Popup vivo: o conteúdo acompanha os dados enquanto está aberto. */
let live: { el: HTMLElement; html: () => string } | null = null;
let seen = { tab: '', ref: '', view: '' };
const skeleton = app.innerHTML;

/** Redesenha a tela preservando foco, cursor e o que está digitado. */
function render() {
  const a = document.activeElement as HTMLInputElement | null, id = a && app.contains(a) ? a.id : '';
  let sel: [number | null, number | null] | null = null;
  try { if (id && 'selectionStart' in a!) sel = [a!.selectionStart, a!.selectionEnd]; } catch { /* campo sem cursor */ }
  const typed = $$<HTMLInputElement>('.login input', app).map(i => [i.id, i.value]);
  const before = snap(app);
  if (!me()) {
    seen.tab = '';
    // Pessoa já identificada, banco ainda respondendo: mostra o esqueleto da tela, não a entrada.
    if (ui.userId && !sync.ready && sync.status !== 'offline') { app.innerHTML = skeleton; document.documentElement.classList.add('on'); return; }

    const again = !!$('.login', app);
    app.innerHTML = loginView();
    if (again) $('.login', app)!.classList.add('still'); // a entrada só anima na primeira vez
    typed.forEach(([i, v]) => { const f = document.getElementById(i) as HTMLInputElement | null; if (f && v) f.value = v; });
  } else {
    if (ui.tab === 'team' && !isLeader()) ui.tab = 'daily';
    app.innerHTML = shell();
    const ref = ui.tab === 'dashboard' ? ui.period + ui.periodRef : ui.tab === 'month' ? ui.cal.year * 100 + ui.cal.month + '' : ui.tab === 'daily' ? ui.date : '', view = `${ui.viewId}`;
    const mode: Mode = seen.tab !== ui.tab ? 'enter' : seen.ref !== ref || seen.view !== view ? 'slide' : 'same';
    play(app, before, mode, ref < seen.ref ? -1 : 1);
    seen = { tab: ui.tab, ref, view };
    if (live) { const b = snap(live.el); live.el.innerHTML = live.html(); play(live.el, b, 'same'); }
  }
  const f = id && document.getElementById(id) as HTMLInputElement | null;
  if (f) { f.focus({ preventScroll: true }); try { if (sel) f.setSelectionRange(sel[0], sel[1]); } catch { /* idem */ } }
}
/* Redesenhar entre o apertar e o soltar do mouse trocaria o botão sob o cursor e o clique se perderia. */
let pressed = false, waiting = false;
const redraw = () => { if (pressed) waiting = true; else render(); };
const release = () => { pressed = false; setTimeout(() => { if (waiting && !pressed) { waiting = false; render(); } }); };
addEventListener('pointerdown', e => { pressed = !e.button; }, true);
// Lista de opções e calendário do navegador engolem o soltar do mouse: a escolha ou a próxima tecla liberam.
for (const ev of ['pointerup', 'pointercancel', 'change', 'keydown']) addEventListener(ev, release, true);
addEventListener('blur', release); // só a janela: o clique também tira o foco dos campos
setOnChange(redraw);

function go(tab: Tab) {
  ui.tab = tab; ui.bell = ui.filt = false;
  saveUI(); render();
  window.scrollTo(0, 0);
}
function theme(t: string) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(THEME_KEY, t); } catch { /* sem armazenamento */ }
}
const openDlg = () => $$<HTMLDialogElement>('dialog[open]').pop() || null;
function popup(title: string, html: () => string, extra = '', wide = true) {
  openDlg()?.close();
  let mine: typeof live = null;
  modal({ title, wide, body: `<div class="live">${html()}</div>`, extra, onOpen: d => { live = mine = { el: $('.live', d)!, html }; }, onClose: () => { if (live === mine) live = null; } });
}
const openDetail = (iso: string) => popup(fmtLong(iso), () => dayDetail(iso), `<button type="button" class="btn red" data-a="new-on" data-v="${iso}">Nova tarefa</button><button type="button" class="btn" data-a="open-day" data-v="${iso}">Abrir o dia</button>`);
/** Alvo de uma ação: a linha da lista ou o popup da tarefa. */
const target = (el: HTMLElement) => { const li = el.closest<HTMLElement>('[data-id]')!; return { li, id: li.dataset.id!, plan: 'plan' in li.dataset, dlg: li instanceof HTMLDialogElement ? li : null }; };
const nextWork = (iso: string) => { let d = addDays(iso < todayISO() ? todayISO() : iso, iso < todayISO() ? 0 : 1); while (!isWorkday(d)) d = addDays(d, 1); return d; };
const seeLate = () => { if (isLeader()) ui.viewId = null; ui.carteira = ui.cat = ''; saveUI(); render(); A['pop-late'](app, ''); };
function moveCal(n: number) { const d = new Date(ui.cal.year, ui.cal.month + n, 1); ui.cal = { year: d.getFullYear(), month: d.getMonth() }; render(); }
function movePeriod(n: number) {
  if (!n) ui.periodRef = todayISO();
  else if (ui.period === 'week') ui.periodRef = addDays(ui.periodRef, 7 * n);
  else { const d = dateOf(ui.periodRef); ui.periodRef = isoOf(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
  render();
}

/** Entrada bem-sucedida: a saudação cobre a troca de tela e a agenda aparece por baixo. */
function arrive(u: typeof data.users[string], changed = false) {
  (document.activeElement as HTMLElement | null)?.blur();
  welcome(`${crono(112)}<p>${greet()}, ${esc(firstName(u.name))}</p>`, () => {
    enter(u); Object.assign(login, { step: 'name', userId: '', name: '' });
    if (changed) commit(); else { saveUI(); render(); }
  });
}

/** Toda ação da tela passa por aqui: data-a="nome". */
const A: Record<string, (el: HTMLElement, v: string) => void | Promise<void>> = {
  tab: (_, v) => go(v as Tab),
  fold: () => { ui.collapsed = !ui.collapsed; saveUI(); render(); },
  save: async () => {
    if (await flush()) toast(TESTE ? 'Versão de teste: tudo está gravado neste navegador.' : 'Tudo salvo na nuvem.');
    else if (sync.status === 'offline') toast('Sem conexão. As alterações estão neste navegador e serão enviadas assim que a rede voltar.');
  },
  bell: () => { ui.bell = !ui.bell; ui.filt = false; render(); },
  filt: () => { ui.filt = !ui.filt; ui.bell = false; render(); if (ui.filt) $('#f-car')?.focus(); },
  'show-done': () => { ui.showDone = !ui.showDone; render(); },
  'read-all': () => { data.notifications.forEach(n => { if (n.userId === ui.userId) n.seen = true; }); commit(); },
  clear: () => { ui.carteira = ui.cat = ''; saveUI(); render(); },
  day: (_, v) => { goTo(v); if (openDlg()) shut(openDlg()!); render(); }, today: () => { goTo(todayISO()); go('daily'); },
  'week-1': () => { goTo(addDays(ui.date, -7)); render(); }, week1: () => { goTo(addDays(ui.date, 7)); render(); },
  'cal-1': () => moveCal(-1), cal1: () => moveCal(1), 'cal-today': () => { goTo(todayISO()); render(); },
  period: (_, v) => { ui.period = v as 'week' | 'month'; saveUI(); render(); }, 'per-1': () => movePeriod(-1), per0: () => movePeriod(0), per1: () => movePeriod(1),
  pf: (_, v) => { ui.plannedFilter = v as typeof ui.plannedFilter; saveUI(); render(); },
  'see-late': seeLate,
  'pop-day': () => popup(fmtLong(ui.date), () => dayDetail(ui.date)),
  'pop-late': () => popup('Tarefas atrasadas', popLate, lateTasks().length > 1 ? '<button type="button" class="btn dark" data-a="all-today">Trazer todas para hoje</button>' : ''),
  'pop-plans': () => popup('Prazos em andamento', popPlans, '<button type="button" class="btn" data-a="go-plans">Ver todos os prazos</button>'),
  'pop-meta': () => popup('Meta operacional', popMeta, '', false), 'pop-cal': () => popup('Ir para uma data', miniCal, '', false), 'pop-table': () => popup('Números do período', popTable),
  'pop-person': (_, v) => popup(data.users[v]?.name || '', () => popPerson(v), `<button type="button" class="btn red" data-a="new-for" data-v="${esc(v)}">Nova tarefa</button><button type="button" class="btn" data-a="person" data-v="${esc(v)}">Abrir agenda</button>`),
  'go-plans': () => { openDlg()?.close(); go('planned'); }, 'dash-person': (_, v) => { ui.viewId = v; saveUI(); render(); scrollTo({ top: 0, behavior: 'smooth' }); },
  'new-for': (_, v) => { openDlg()?.close(); taskForm({ date: ui.date, owner: v }); },
  'open-task': el => {
    const { id, plan } = target(el), c = taskCard(id, plan);
    if (c) modal({ title: c.title, body: c.body, foot: c.foot, id, plan });
  },
  person: (_, v) => { openDlg()?.close(); ui.viewId = v; go('daily'); },
  'person-day': (el, v) => { ui.viewId = v; goTo(el.dataset.d!); go('daily'); },
  'open-detail': (_, v) => openDetail(v),
  'open-day': (el, v) => {
    ($('dialog[open]') as HTMLDialogElement | null)?.close(); goTo(v); go('daily');
    const n = data.notifications.find(x => x.id === el.dataset.n && !x.seen);
    if (n) { n.seen = true; commit(); }
  },
  // O que já foi escrito no campo rápido segue preenchido para o formulário.
  new: () => { const q = ui.tab === 'daily' && ui.quick.trim() ? quickParse() : null; taskForm({ date: q?.date || ui.date, draft: q || undefined }); }, 'new-plan': () => taskForm({ plan: true, date: todayISO() }),
  'new-on': (_, v) => { const d = $('dialog[open]') as HTMLDialogElement | null; d?.close(); taskForm({ date: v, onDone: d ? () => openDetail(v) : undefined }); },
  'edit-plan': (_, v) => taskForm({ id: v, plan: true }),
  edit: el => { const { id, plan, dlg } = target(el); dlg?.close(); taskForm({ id, plan }); },
  toggle: el => {
    const { li, id, plan, dlg } = target(el), t = plan ? findPlanned(id) : findTask(id)?.t;
    if (!t) return;
    const flip = (done: boolean) => { plan ? updatePlanned(id, { done }) : updateTask(id, { done }); commit(); };
    const done = !t.done, act = () => { flip(done); if (done) toast(`Concluída: ${t.title}`, () => flip(false)); };
    if (dlg) shut(dlg);
    done ? leave(dlg ? null : li, act) : act();
  },
  postpone: el => {
    const { id, dlg } = target(el), f = findTask(id);
    if (!f) return;
    if (dlg) shut(dlg);
    const from = f.iso, to = nextWork(from);
    updateTask(f.t.id, {}, to); commit();
    toast(`Adiada para ${fmtDM(to)}.`, () => { updateTask(f.t.id, {}, from); commit(); });
  },
  'to-today': el => {
    const { id, dlg } = target(el), f = findTask(id);
    if (!f) return;
    if (dlg) shut(dlg);
    const from = f.iso;
    updateTask(f.t.id, {}, todayISO()); commit();
    toast('Tarefa trazida para hoje.', () => { updateTask(f.t.id, {}, from); commit(); });
  },
  'all-today': () => {
    const l = lateTasks(), d = openDlg();
    if (d) shut(d as HTMLDialogElement);
    if (!l.length) return;
    l.forEach(({ t }) => updateTask(t.id, {}, todayISO())); commit();
    toast(`${plural(l.length, 'tarefa trazida', 'tarefas trazidas')} para hoje.`, () => { l.forEach(({ iso, t }) => updateTask(t.id, {}, iso)); commit(); });
  },
  // Excluir é imediato e reversível: troca a pergunta de confirmação por um "Desfazer".
  del: el => {
    const { id, plan, dlg } = target(el);
    if (dlg) shut(dlg);
    if (plan) { const t = removePlanned(id); commit(); if (t) toast(`Excluído: ${t.title}`, () => { addPlanned(t, false); commit(); }); }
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
  demo: (_, v) => arrive(data.users[v] || Object.values(data.users)[0]),
  reset: async () => { if (await confirmar('Recomeçar os dados de teste?', 'Tudo o que você criou neste teste será trocado pelos dados iniciais.', 'Recomeçar')) { resetTo(demoData()); if (!me()) ui.userId = null; render(); toast('Dados de teste recomeçados.'); } }
};

/** Fecha avisos ou filtros na hora, sem depender de a ação clicada redesenhar a tela. */
const fold = (k: 'bell' | 'filt') => { ui[k] = false; $('.pop', app)?.remove(); $('#' + k)?.setAttribute('aria-expanded', 'false'); };

document.addEventListener('click', e => {
  const t = e.target as HTMLElement, el = t.closest<HTMLElement>('[data-a]');
  if (ui.bell && !t.closest('.pop,.bell')) fold('bell');
  if (ui.filt && !t.closest('.fw')) fold('filt');
  hideTip();
  if (el) { if (ui.bell && el.closest('.pop') && el.dataset.a !== 'read-all') fold('bell'); void A[el.dataset.a!]?.(el, el.dataset.v || ''); }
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
    toast(`Tarefa adicionada${date === ui.date ? '' : ` em ${fmtDM(date)}`}.${visible(t) ? '' : ' Ela não aparece com o filtro atual.'}`, () => { removeTask(t.id); commit(); });
  }
  if (f.id === 'login-form') { e.preventDefault(); doLogin(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.filt) { ui.filt = false; render(); $('#filt')?.focus(); }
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
  slice(e.target as HTMLElement);
  if (!b) return hideTip();
  tipEl.innerHTML = b.dataset.h || tip(b.dataset.v!, b.dataset.d!); tipEl.hidden = false;
  const r = b.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = `${Math.max(8, r.right + 8 + w < innerWidth ? r.right + 8 : r.left - w - 8)}px`;
  tipEl.style.top = `${Math.max(8, Math.min(r.top, innerHeight - h - 8))}px`;
};
/** Rosca: apontar uma fatia ou um nome destaca o par e leva o valor para o centro. */
function slice(t: HTMLElement) {
  const box = $('.dn2'), i = t.closest?.<HTMLElement>('.dn2 [data-seg]')?.dataset.seg;
  if (!box || box.dataset.on === (i || '')) return;
  box.dataset.on = i || '';
  $$('[data-seg]', box).forEach(e => e.classList.toggle('dim', !!i && e.dataset.seg !== i));
  const l = i ? $(`li[data-seg="${i}"]`, box) : null;
  $('.dw b', box)!.textContent = l ? l.dataset.t! : box.dataset.total!; $('.dw small', box)!.textContent = l ? l.dataset.l! : box.dataset.sub!;
}
document.addEventListener('mouseover', showTip);
document.addEventListener('focusin', showTip);
window.addEventListener('scroll', hideTip, { passive: true });

function doLogin() {
  const v = (s: string) => $<HTMLInputElement>(s)?.value || '';
  const err = (m: string, f: string) => { login.error = m; render(); $(f)?.focus(); };
  const wait = () => sync.status === 'offline' ? 'Sem conexão com o banco de dados. Verifique a rede e tente de novo.' : 'Ainda conectando ao banco de dados. Tente de novo em alguns segundos.';
  const u = data.users[login.userId];
  login.error = '';
  if (login.step !== 'name' && !u) { login.step = 'name'; return err('Este acesso foi encerrado. Fale com um líder.', '#l-name'); }
  if (login.step === 'name') {
    login.name = v('#l-name').trim();
    const n = normalizeName(login.name), all = Object.values(data.users);
    const near = all.filter(x => normalizeName(x.name).startsWith(n));
    const hit = all.find(x => normalizeName(x.name) === n) || (near.length === 1 && n.length > 2 ? near[0] : null);
    if (!hit && !sync.ready) return err(wait(), '#l-name');
    if (!hit) return err(near.length > 1 && n ? 'Há mais de uma pessoa com este nome. Inclua o sobrenome.' : 'Nome não encontrado. Confira a grafia ou peça o cadastro a um líder.', '#l-name');
    // Sem ter lido a nuvem não dá para saber se a pessoa já tem senha; criar uma agora apagaria a verdadeira.
    if (!hit.passwordHash && !sync.ready) return err(wait(), '#l-name');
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
    arrive(data.users[u.id], changed);
  }
}

/* Virada do dia com a aba aberta: quem estava em "hoje" continua em hoje. */
let day = todayISO();
const newDay = () => { const h = todayISO(); if (h !== day) { if (ui.date === day) goTo(h); if (ui.periodRef === day) ui.periodRef = h; day = h; render(); } };
// A cada minuto a tela Dia reavalia a tarefa atual de cada pessoa.
setInterval(() => { newDay(); if (me() && ui.tab === 'daily' && ui.date === day && !openDlg() && !document.hidden) redraw(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { newDay(); if (me() && ui.tab === 'daily' && !openDlg()) render(); } });
window.addEventListener('beforeunload', e => { if (sync.dirty) e.preventDefault(); });

let t0: string | null = null;
try { t0 = localStorage.getItem(THEME_KEY); } catch { /* sem armazenamento */ }
theme(t0 === 'dark' || t0 === 'light' ? t0 : 'light');
if (!load() && TESTE) resetTo(demoData());
if (!TESTE) seedPredefined();
// Na versão de teste não há rede para esperar: o esqueleto fica o bastante para ser avaliado. Em produção dura só a carga real.
setTimeout(() => { render(); void connect(); }, TESTE ? Math.max(0, 900 - performance.now()) : 0);
