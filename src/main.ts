import './index.css';
import {
  data, ui, saveState, forceSaveNow, loadLocal, seedPredefinedUsers,
  migrateLegacyData, setOnSaveStateChange, setRenderCallback,
  hasUnsavedChanges, currentUser, usersList, userById, touchUser,
  isLeader, getAllCarteiras, applyMergedRemote
} from './state';
import {
  renderDaily, renderMonth, renderPlanned, renderDashboard,
  renderTeam, refreshTopbarCarteiras, renderAlerts
} from './renderers';
import {
  $, $$, esc, normalizeName, hashPassword, showAlert, showConfirm,
  applyAvatar, todayISO
} from './utils';
import {
  fetchInitialRemote, subscribeToRemoteChanges, onSyncStatusChange,
  type SyncStatus
} from './firebase';
import { CATEGORIES, ALL_MEMBERS, THEME_KEY } from './constants';
import {
  bindModalListeners, setRenderRequester, openTaskModal,
  openDayDetail, openUserModal, openProfileModal, openEditMemberModal,
  openCarteirasModal, openImportModal, openExportModal
} from './modals';
import { bindTooltipEvents } from './tooltip';

const SIDEBAR_KEY = 'cronoplano_sidebar_collapsed';
let loginCtx = { step: 'name', userId: null as string | null };

function setSyncIndicator(status: SyncStatus) {
  const el = $('#syncIndicator');
  if (!el) return;
  el.className = 'sync-indicator ' + status;
  el.title = ({
    ok: 'Sincronizado com a nuvem',
    syncing: 'Salvando alterações...',
    offline: 'Sem conexão com a nuvem',
    error: 'Erro de sincronização'
  })[status] || 'Sincronização';
}

function updateSaveButton() {
  const btn = $('#saveBtn');
  const label = $('#saveBtnLabel');
  if (!btn || !label) return;

  if (hasUnsavedChanges) {
    btn.classList.add('dirty');
    label.textContent = 'Salvar';
  } else {
    btn.classList.remove('dirty');
    label.textContent = 'Salvo';
  }
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  const icon = $('#setThemeIcon');
  if (icon) icon.textContent = theme === 'light' ? '🌙' : '☀️';
  const label = $('#setThemeLabel');
  if (label) label.textContent = theme === 'light' ? 'Modo escuro' : 'Modo claro';
}

function toggleTheme() {
  const cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(cur === 'light' ? 'dark' : 'light');
}

function applySidebarCollapsed(collapsed: boolean) {
  const sb = $('#appSidebar');
  const toggleBtn = $('#sidebarToggle');
  if (sb) sb.classList.toggle('collapsed', collapsed);
  if (toggleBtn) {
    toggleBtn.title = collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral';
  }
  try { localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0'); } catch { /* ignore */ }
}

function closeMobileSidebar() {
  const sb = $('#appSidebar');
  const ov = $('#sidebarOverlay');
  if (sb) sb.classList.remove('mobile-open');
  if (ov) ov.hidden = true;
}

function syncCalMonthWithDate(iso: string) {
  const [y, m] = iso.split('-').map(Number);
  if (y && m) {
    ui.calMonth = { year: y, month: m - 1 };
  }
}

function render() {
  if (!ui.currentUserId || !data.users[ui.currentUserId]) return;

  const user = data.users[ui.currentUserId];
  if (user.role === 'leader') {
    if (!ui.viewUserId || (!data.users[ui.viewUserId] && ui.viewUserId !== ALL_MEMBERS)) {
      ui.viewUserId = ALL_MEMBERS;
    }
    if (!ui.tab || ui.tab === 'weekly') ui.tab = 'month';
  } else {
    ui.viewUserId = user.id;
    if (ui.tab === 'team' || ui.tab === 'weekly' || !ui.tab) ui.tab = 'daily';
  }

  // Ensure the appropriate view and sidebar nav tab have the active class
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === ui.tab));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + ui.tab));

  $$('[data-leader-only]').forEach(el => { el.hidden = user.role !== 'leader'; });
  refreshTopbarCarteiras();

  // Populate view user selects
  ['#viewUserSelectDaily', '#viewUserSelectMonth', '#viewUserSelectPlanned', '#viewUserSelectDash'].forEach(selId => {
    const sel = $(selId) as HTMLSelectElement;
    if (sel && isLeader()) {
      sel.innerHTML = `<option value="${ALL_MEMBERS}" ${ui.viewUserId === ALL_MEMBERS ? 'selected' : ''}>Todos os membros</option>` +
        usersList().map(u => `<option value="${u.id}" ${ui.viewUserId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('');
    }
  });

  // Populate carteira filter selects
  ['#carteiraFilterDaily', '#carteiraFilterMonth', '#carteiraFilterPlanned', '#carteiraFilterDash'].forEach(selId => {
    const sel = $(selId) as HTMLSelectElement;
    if (sel) {
      sel.innerHTML = `<option value="">Todas as carteiras</option>` +
        getAllCarteiras().map(c => `<option value="${c}" ${ui.carteiraFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('');
    }
  });

  // Populate categoria filter selects
  ['#categoriaFilterDaily', '#categoriaFilterMonth', '#categoriaFilterPlanned', '#categoriaFilterDash'].forEach(selId => {
    const sel = $(selId) as HTMLSelectElement;
    if (sel) {
      sel.innerHTML = `<option value="">Todas as categorias</option>` +
        Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${ui.categoriaFilter === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('');
    }
  });

  if (ui.tab === 'daily') renderDaily();
  else if (ui.tab === 'month') renderMonth();
  else if (ui.tab === 'planned') renderPlanned();
  else if (ui.tab === 'team') renderTeam();
  else renderDashboard();

  renderAlerts();

  const u = currentUser();
  if (u) {
    applyAvatar($('#userChipAvatar'), u);
    const nameEl = $('#userChipName');
    if (nameEl) nameEl.textContent = u.name;
    const roleEl = $('#userChipRole');
    if (roleEl) {
      roleEl.textContent = u.role === 'leader' ? 'Líder' : 'Membro';
      roleEl.className = 'role-badge ' + (u.role === 'leader' ? 'leader' : 'member');
    }
  }

  updateSaveButton();
}

function switchTab(tab: string) {
  if (tab === 'team' && !isLeader()) tab = 'daily';
  ui.tab = tab as any;
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + tab));
  closeMobileSidebar();
  saveState(false);
  render();
}

function showLogin() {
  const loginEl = $('#loginScreen');
  const shellEl = $('#appShell');
  const topbarEl = $('#appTopbar');
  const mainEl = $('#appMain');
  if (loginEl) loginEl.hidden = false;
  if (shellEl) shellEl.hidden = true;
  if (topbarEl) topbarEl.hidden = true;
  if (mainEl) mainEl.hidden = true;

  const countEl = $('#loginUserCount');
  if (countEl) countEl.textContent = `${usersList().length} colaboradores`;
  setLoginStep('name');
}

function hideLogin() {
  const loginEl = $('#loginScreen');
  const shellEl = $('#appShell');
  const topbarEl = $('#appTopbar');
  const mainEl = $('#appMain');
  if (loginEl) loginEl.hidden = true;
  if (shellEl) shellEl.hidden = false;
  if (topbarEl) topbarEl.hidden = false;
  if (mainEl) mainEl.hidden = false;
}

function setLoginStep(step: string) {
  loginCtx.step = step;
  $('#loginStepName').hidden = step !== 'name';
  $('#loginStepPwd').hidden = step !== 'password';
  $('#loginStepSetup').hidden = step !== 'setup';
  ['#loginError', '#loginError2', '#loginError3'].forEach(id => {
    const el = $(id);
    if (el) el.hidden = true;
  });

  const u = loginCtx.userId ? data.users[loginCtx.userId] : null;
  if (step === 'password' && u) {
    $('#loginSubtitle').textContent = 'Digite sua senha para acessar o portal';
    applyAvatar($('#loginPwdAvatar'), u);
    $('#loginPwdName').textContent = u.name;
    $('#loginPwdRole').textContent = u.cargo || (u.role === 'leader' ? 'Líder' : 'Membro');
    setTimeout(() => ($('#loginPwd') as HTMLInputElement)?.focus(), 60);
  } else if (step === 'setup' && u) {
    $('#loginSubtitle').textContent = 'Configuração de primeiro acesso';
    applyAvatar($('#loginSetupAvatar'), u);
    $('#loginSetupName').textContent = u.name;
    $('#loginSetupRole').textContent = u.cargo || (u.role === 'leader' ? 'Líder' : 'Membro');
    setTimeout(() => ($('#loginPwdNew') as HTMLInputElement)?.focus(), 60);
  } else {
    $('#loginSubtitle').textContent = 'Acesse com seu nome e sobrenome';
    setTimeout(() => ($('#loginName') as HTMLInputElement)?.focus(), 60);
  }
}

function completeLogin(user: any) {
  ui.currentUserId = user.id;
  ui.date = todayISO();
  syncCalMonthWithDate(ui.date);
  if (user.role === 'leader') {
    ui.viewUserId = ALL_MEMBERS;
    ui.tab = 'month';
  } else {
    ui.viewUserId = user.id;
    ui.tab = 'daily';
  }
  saveState(true);
  hideLogin();
  render();
}

async function handleTaskCardAction(cardEl: HTMLElement, target: HTMLElement) {
  const taskId = cardEl.dataset.id;
  const date = cardEl.dataset.date || ui.date;
  const act = target.closest('[data-act]')?.getAttribute('data-act');
  if (!act || !taskId) return;

  const tasks = data.daily[date] || [];
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  if (act === 'toggle') {
    task.done = !task.done;
    task.updatedAt = Date.now();
    touchUser(task.ownerId);
    saveState(true);
    render();
  } else if (act === 'edit') {
    openTaskModal({ mode: 'edit', date, item: task });
  } else if (act === 'del') {
    const ok = await showConfirm('Excluir esta atividade?', 'Excluir', { icon: '🗑', danger: true });
    if (!ok) return;

    const idx = tasks.findIndex(t => t.id === taskId);
    if (idx >= 0) {
      tasks.splice(idx, 1);
      data.deletedTaskIds[taskId] = Date.now();
      touchUser(task.ownerId);
      saveState(true);
      render();
    }
  }
}

async function handlePlannedCardAction(cardEl: HTMLElement, target: HTMLElement) {
  const taskId = cardEl.dataset.id;
  const act = target.closest('[data-act]')?.getAttribute('data-act');
  if (!act || !taskId) return;

  if (!Array.isArray(data.planned)) data.planned = [];
  const task = data.planned.find(t => t.id === taskId);
  if (!task) return;

  if (act === 'toggle') {
    task.done = !task.done;
    task.updatedAt = Date.now();
    touchUser(task.ownerId);
    saveState(true);
    render();
  } else if (act === 'edit') {
    openTaskModal({ mode: 'edit', scope: 'planned', date: task.date, item: task });
  } else if (act === 'del') {
    const ok = await showConfirm('Excluir esta tarefa planejada?', 'Excluir', { icon: '🗑', danger: true });
    if (!ok) return;

    const idx = data.planned.findIndex(t => t.id === taskId);
    if (idx >= 0) {
      data.planned.splice(idx, 1);
      data.deletedTaskIds[taskId] = Date.now();
      touchUser(task.ownerId);
      saveState(true);
      render();
    }
  }
}

function bindEvents() {
  // Login
  $('#loginForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (loginCtx.step === 'name') {
      const name = ($('#loginName') as HTMLInputElement).value;
      const user = usersList().find(u => normalizeName(u.name) === normalizeName(name));
      if (!user) {
        const err = $('#loginError');
        if (err) { err.textContent = 'Usuário não encontrado. Confira o nome e sobrenome.'; err.hidden = false; }
        return;
      }
      loginCtx.userId = user.id;
      setLoginStep(user.passwordHash ? 'password' : 'setup');
    } else if (loginCtx.step === 'password') {
      const u = loginCtx.userId ? data.users[loginCtx.userId] : null;
      if (!u) return setLoginStep('name');
      const pwd = ($('#loginPwd') as HTMLInputElement).value;
      if (hashPassword(pwd) !== u.passwordHash) {
        const err = $('#loginError2');
        if (err) { err.textContent = 'Senha incorreta.'; err.hidden = false; }
        return;
      }
      completeLogin(u);
    } else if (loginCtx.step === 'setup') {
      const u = loginCtx.userId ? data.users[loginCtx.userId] : null;
      if (!u) return setLoginStep('name');
      const p1 = ($('#loginPwdNew') as HTMLInputElement).value;
      const p2 = ($('#loginPwdNew2') as HTMLInputElement).value;
      if (!p1 || p1.length < 4 || p1 !== p2) {
        const err = $('#loginError3');
        if (err) { err.textContent = p1.length < 4 ? 'Mínimo 4 caracteres' : 'As senhas não conferem'; err.hidden = false; }
        return;
      }
      u.passwordHash = hashPassword(p1);
      u.updatedAt = Date.now();
      completeLogin(u);
    }
  });

  $('#loginBack2')?.addEventListener('click', () => { loginCtx.userId = null; setLoginStep('name'); });
  $('#loginBack3')?.addEventListener('click', () => { loginCtx.userId = null; setLoginStep('name'); });
  $('#loginForgot')?.addEventListener('click', () => {
    showAlert('Entre em contato com o líder da equipe para redefinir sua senha.', 'Esqueci minha senha', { icon: '🔑' });
  });
  $('#loginThemeBtn')?.addEventListener('click', toggleTheme);

  // Sidebar collapse & mobile drawer
  $('#sidebarToggle')?.addEventListener('click', () => {
    const sb = $('#appSidebar');
    if (!sb) return;
    applySidebarCollapsed(!sb.classList.contains('collapsed'));
  });

  $('#mobileMenuBtn')?.addEventListener('click', () => {
    const sb = $('#appSidebar');
    const ov = $('#sidebarOverlay');
    if (sb) sb.classList.add('mobile-open');
    if (ov) ov.hidden = false;
  });

  $('#sidebarOverlay')?.addEventListener('click', closeMobileSidebar);

  // Navigation
  $$('.tab').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab || 'daily')));

  // Save Button
  $('#saveBtn')?.addEventListener('click', async () => {
    const btn = $('#saveBtn') as HTMLButtonElement;
    const label = $('#saveBtnLabel');
    if (!btn || !label) return;

    btn.disabled = true;
    label.textContent = 'Salvando...';

    const ok = await forceSaveNow();
    btn.disabled = false;

    if (ok) {
      label.textContent = 'Salvo ✓';
      setTimeout(() => updateSaveButton(), 2000);
      await showAlert('Cronograma salvo e sincronizado com sucesso no Firebase!', 'Salvo com sucesso', { icon: '✅' });
    } else {
      label.textContent = 'Salvar';
      await showAlert('Não foi possível salvar na nuvem agora. Suas alterações foram salvas localmente e serão sincronizadas assim que a conexão restabelecer.', 'Aviso', { icon: '⚠️', iconVariant: 'warn' });
    }
  });

  // Alert Popover
  $('#alertBtn')?.addEventListener('click', () => {
    const alertMenu = $('#alertMenu');
    const settingsMenu = $('#settingsMenu');
    if (settingsMenu) settingsMenu.hidden = true;
    if (alertMenu) {
      alertMenu.hidden = !alertMenu.hidden;
      if (!alertMenu.hidden) renderAlerts();
    }
  });

  $('#alertMarkReadBtn')?.addEventListener('click', () => {
    const u = currentUser();
    if (!u) return;
    let changed = false;
    (data.notifications || []).forEach(n => {
      if (n.userId === u.id && !n.seen) {
        n.seen = true;
        changed = true;
      }
    });
    if (changed) saveState(true);
    renderAlerts();
  });

  // Visão Geral: On-screen 7-day strip & + Tarefa button
  $('#weekStripDays')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-strip-date]') as HTMLElement;
    if (btn?.dataset.stripDate) {
      ui.date = btn.dataset.stripDate;
      syncCalMonthWithDate(ui.date);
      render();
    }
  });

  $('#weekStripPrev')?.addEventListener('click', () => {
    const [y, m, d] = ui.date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 7);
    ui.date = dt.toLocaleDateString('sv-SE');
    syncCalMonthWithDate(ui.date);
    render();
  });

  $('#weekStripNext')?.addEventListener('click', () => {
    const [y, m, d] = ui.date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + 7);
    ui.date = dt.toLocaleDateString('sv-SE');
    syncCalMonthWithDate(ui.date);
    render();
  });

  $('#btnAddDailyTask')?.addEventListener('click', () => {
    openTaskModal({ mode: 'new', date: ui.date });
  });

  // Daily task actions
  $('#dailyList')?.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    const taskEl = target.closest('.task') as HTMLElement;
    if (!taskEl) return;
    await handleTaskCardAction(taskEl, target);
  });

  // Right-side Monthly Calendar click
  $('#calGrid')?.addEventListener('click', (e) => {
    const cell = (e.target as HTMLElement).closest('.cal-cell') as HTMLElement;
    if (cell?.dataset.date) {
      ui.date = cell.dataset.date;
      syncCalMonthWithDate(ui.date);
      render();
    }
  });
  $('#calPrev')?.addEventListener('click', () => {
    const { year, month } = ui.calMonth;
    const d = new Date(year, month - 1, 1);
    ui.calMonth = { year: d.getFullYear(), month: d.getMonth() };
    render();
  });
  $('#calNext')?.addEventListener('click', () => {
    const { year, month } = ui.calMonth;
    const d = new Date(year, month + 1, 1);
    ui.calMonth = { year: d.getFullYear(), month: d.getMonth() };
    render();
  });
  $('#calToday')?.addEventListener('click', () => {
    const now = new Date();
    ui.calMonth = { year: now.getFullYear(), month: now.getMonth() };
    ui.date = todayISO();
    render();
  });

  // Visão Mensal Grid
  $('#monthGrid')?.addEventListener('click', (e) => {
    const compactGo = (e.target as HTMLElement).closest('[data-goto-daily]') as HTMLElement;
    if (compactGo?.dataset.gotoDaily) {
      ui.date = compactGo.dataset.gotoDaily;
      syncCalMonthWithDate(ui.date);
      switchTab('daily');
      return;
    }
    const memberBtn = (e.target as HTMLElement).closest('[data-mo-member]') as HTMLElement;
    if (memberBtn?.dataset.moMember && memberBtn.dataset.moMemberDate) {
      ui.viewUserId = memberBtn.dataset.moMember;
      ui.date = memberBtn.dataset.moMemberDate;
      syncCalMonthWithDate(ui.date);
      switchTab('daily');
      return;
    }
    const addBtn = (e.target as HTMLElement).closest('[data-mo-add]') as HTMLElement;
    if (addBtn?.dataset.moAdd) {
      openTaskModal({ mode: 'new', date: addBtn.dataset.moAdd });
      return;
    }
    const dayEl = (e.target as HTMLElement).closest('[data-mo-day]') as HTMLElement;
    if (dayEl?.dataset.moDay) {
      openDayDetail(dayEl.dataset.moDay);
    }
  });
  $('#moPrev')?.addEventListener('click', () => {
    const { year, month } = ui.calMonth;
    const d = new Date(year, month - 1, 1);
    ui.calMonth = { year: d.getFullYear(), month: d.getMonth() };
    render();
  });
  $('#moNext')?.addEventListener('click', () => {
    const { year, month } = ui.calMonth;
    const d = new Date(year, month + 1, 1);
    ui.calMonth = { year: d.getFullYear(), month: d.getMonth() };
    render();
  });
  $('#moToday')?.addEventListener('click', () => {
    const now = new Date();
    ui.calMonth = { year: now.getFullYear(), month: now.getMonth() };
    render();
  });

  // Tarefas Planejadas (independente de Visão Geral e Painel)
  $('#btnAddPlannedTask')?.addEventListener('click', () => {
    openTaskModal({ mode: 'new', scope: 'planned', date: todayISO() });
  });

  $('#plannedFilters')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-planned-filter]') as HTMLElement;
    if (!btn?.dataset.plannedFilter) return;
    ui.plannedFilter = btn.dataset.plannedFilter as any;
    saveState(false);
    renderPlanned();
  });

  $('#plannedList')?.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    const cardEl = target.closest('.planned-card') as HTMLElement;
    if (!cardEl) return;
    await handlePlannedCardAction(cardEl, target);
  });

  // Team Grid Member Actions
  $('#view-team')?.addEventListener('click', async (e) => {
    const editBtn = (e.target as HTMLElement).closest('[data-act="edit-member"]') as HTMLElement;
    if (editBtn?.dataset.userId) {
      openEditMemberModal(editBtn.dataset.userId);
      return;
    }
    const delBtn = (e.target as HTMLElement).closest('[data-act="delete-member"]') as HTMLElement;
    if (delBtn?.dataset.userId) {
      const u = userById(delBtn.dataset.userId);
      const ok = await showConfirm(`Remover o membro "${esc(u.name)}" e todas as suas tarefas?`, 'Remover membro', { icon: '⚠️', danger: true });
      if (!ok) return;

      delete data.users[delBtn.dataset.userId];
      data.deletedUserIds.push(delBtn.dataset.userId);
      Object.keys(data.daily).forEach(iso => {
        data.daily[iso] = data.daily[iso].filter(t => t.ownerId !== delBtn.dataset.userId);
      });
      if (Array.isArray(data.planned)) {
        data.planned = data.planned.filter(t => t.ownerId !== delBtn.dataset.userId);
      }
      saveState(true);
      render();
    }
  });

  // Settings & Theme
  $('#settingsBtn')?.addEventListener('click', () => {
    const menu = $('#settingsMenu');
    const alertMenu = $('#alertMenu');
    if (alertMenu) alertMenu.hidden = true;
    if (menu) menu.hidden = !menu.hidden;
  });

  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (!t.closest('.settings-wrap')) {
      const menu = $('#settingsMenu');
      if (menu) menu.hidden = true;
    }
    if (!t.closest('.alert-wrap')) {
      const alertMenu = $('#alertMenu');
      if (alertMenu) alertMenu.hidden = true;
    }
  });

  $('#userChip')?.addEventListener('click', openProfileModal);
  $('#setImport')?.addEventListener('click', () => { $('#settingsMenu').hidden = true; openImportModal(); });
  $('#setExport')?.addEventListener('click', () => { $('#settingsMenu').hidden = true; openExportModal(); });
  $('#setAddMember')?.addEventListener('click', () => { $('#settingsMenu').hidden = true; openUserModal(); });
  $('#setManageCarteiras')?.addEventListener('click', () => { $('#settingsMenu').hidden = true; openCarteirasModal(); });
  $('#setChangePwd')?.addEventListener('click', () => { $('#settingsMenu').hidden = true; $('#passwordModal').hidden = false; });
  $('#setTheme')?.addEventListener('click', toggleTheme);

  $('#setLogout')?.addEventListener('click', async () => {
    $('#settingsMenu').hidden = true;
    const ok = await showConfirm('Deseja realmente sair?', 'Sair');
    if (!ok) return;
    ui.currentUserId = null;
    saveState(false);
    showLogin();
  });

  // Filter Change Handlers
  const onUserFilter = (e: Event) => {
    ui.viewUserId = (e.target as HTMLSelectElement).value;
    render();
  };
  ['#viewUserSelectDaily', '#viewUserSelectMonth', '#viewUserSelectPlanned', '#viewUserSelectDash'].forEach(id => {
    $(id)?.addEventListener('change', onUserFilter);
  });

  const onCarFilter = (e: Event) => {
    ui.carteiraFilter = (e.target as HTMLSelectElement).value;
    render();
  };
  ['#carteiraFilterDaily', '#carteiraFilterMonth', '#carteiraFilterPlanned', '#carteiraFilterDash'].forEach(id => {
    $(id)?.addEventListener('change', onCarFilter);
  });

  const onCatFilter = (e: Event) => {
    ui.categoriaFilter = (e.target as HTMLSelectElement).value;
    render();
  };
  ['#categoriaFilterDaily', '#categoriaFilterMonth', '#categoriaFilterPlanned', '#categoriaFilterDash'].forEach(id => {
    $(id)?.addEventListener('change', onCatFilter);
  });

  // Bind modals from modals.ts
  bindModalListeners();

  // Bind hover tooltips for month member blocks
  bindTooltipEvents();
}

async function init() {
  // Restore persisted theme & sidebar state before rendering
  let savedTheme: 'light' | 'dark' = 'light';
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'dark' || t === 'light') savedTheme = t;
  } catch { /* ignore */ }
  applyTheme(savedTheme);

  try {
    const collapsed = localStorage.getItem(SIDEBAR_KEY) === '1';
    applySidebarCollapsed(collapsed);
  } catch { /* ignore */ }

  loadLocal();
  seedPredefinedUsers();
  migrateLegacyData();

  setSyncIndicator('offline');
  setOnSaveStateChange(() => updateSaveButton());
  setRenderCallback(() => render());
  setRenderRequester(() => render());
  onSyncStatusChange(status => setSyncIndicator(status));

  bindEvents();

  // Background Firebase connection and initial merge
  try {
    const remoteMerged = await fetchInitialRemote(data);
    applyMergedRemote(remoteMerged);

    subscribeToRemoteChanges((updated) => {
      applyMergedRemote(updated);
    }, () => data);
  } catch (err) {
    console.warn('[Firebase] init error:', err);
  }

  // Periodic safety check: ONLY syncs if there are pending unsaved changes
  setInterval(() => {
    if (hasUnsavedChanges) {
      forceSaveNow();
    }
  }, 10000);

  if (ui.currentUserId && data.users[ui.currentUserId]) {
    const user = data.users[ui.currentUserId];
    if (user.role === 'leader') {
      if (!ui.viewUserId || ui.viewUserId === user.id) ui.viewUserId = ALL_MEMBERS;
      if (!ui.tab || ui.tab === 'team' || ui.tab === 'weekly') ui.tab = 'month';
    } else {
      ui.viewUserId = user.id;
      if (!ui.tab || ui.tab === 'team' || ui.tab === 'weekly') ui.tab = 'daily';
    }
    syncCalMonthWithDate(ui.date);
    hideLogin();
    render();
  } else {
    showLogin();
  }
}

init();
