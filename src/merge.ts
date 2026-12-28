import type { AppData, NotificationItem, PlannedTaskItem, TaskItem, UserProfile } from './types';
import { DEFAULT_CARTEIRAS } from './constants';

const TOMBSTONE_MS = 120 * 86400000;
const NOTIFS_POR_PESSOA = 40;

export const emptyData = (): AppData => ({
  users: {}, daily: {}, planned: [], deletedUserIds: [], deletedTaskIds: {},
  notifications: [], carteiras: [...DEFAULT_CARTEIRAS], carteiraLog: {}
});

const stamp = (x?: { updatedAt?: number }) => x?.updatedAt || 0;

/**
 * Une a cópia local e a remota. Regra única: por item, vale a edição mais recente; no empate, vale a nuvem.
 * Função pura, coberta por testes/merge.test.ts.
 */
export function mergeAppData(local: AppData, remote: Partial<AppData> | null | undefined, now = Date.now()): AppData {
  const r = remote || {};
  const goneUsers = new Set([...(local.deletedUserIds || []), ...(r.deletedUserIds || [])]);

  const goneTasks: Record<string, number> = {};
  for (const src of [r.deletedTaskIds || {}, local.deletedTaskIds || {}])
    for (const [id, at] of Object.entries(src))
      if (now - at < TOMBSTONE_MS) goneTasks[id] = Math.max(at, goneTasks[id] || 0);

  // Pessoas: o perfil mais recente vale por inteiro, para que limpar um campo seja respeitado.
  const users: Record<string, UserProfile> = {};
  for (const id of new Set([...Object.keys(r.users || {}), ...Object.keys(local.users || {})])) {
    if (goneUsers.has(id)) continue;
    const l = local.users?.[id], m = r.users?.[id];
    const [win, lose] = !m || (l && stamp(l) > stamp(m)) ? [l!, m] : [m, l];
    users[id] = { ...win, passwordHash: win.passwordHash || lose?.passwordHash || '' };
  }

  // Atividades: unidas pelo id em todas as datas, e não dia a dia. Mover de data não duplica mais.
  const daily = new Map<string, { iso: string; t: TaskItem }>();
  for (const src of [r.daily || {}, local.daily || {}])
    for (const [iso, arr] of Object.entries(src))
      for (const t of arr || []) {
        if (!t?.id || goneTasks[t.id] || goneUsers.has(t.ownerId)) continue;
        const cur = daily.get(t.id);
        if (!cur || stamp(t) > stamp(cur.t)) daily.set(t.id, { iso, t: { ...t } });
      }
  const days: Record<string, TaskItem[]> = {};
  for (const { iso, t } of daily.values()) (days[iso] ||= []).push(t);

  const planned = new Map<string, PlannedTaskItem>();
  for (const t of [...(r.planned || []), ...(local.planned || [])]) {
    if (!t?.id || goneTasks[t.id] || goneUsers.has(t.ownerId)) continue;
    const cur = planned.get(t.id);
    if (!cur || stamp(t) > stamp(cur)) planned.set(t.id, { ...t });
  }

  // Avisos: lido em um aparelho é lido em todos. O limite é por pessoa, não da equipe inteira.
  const notifs = new Map<string, NotificationItem>();
  for (const n of [...(r.notifications || []), ...(local.notifications || [])]) {
    if (!n?.id || goneUsers.has(n.userId)) continue;
    notifs.set(n.id, { ...n, seen: n.seen || !!notifs.get(n.id)?.seen });
  }
  const perUser: Record<string, number> = {};
  const notifications = [...notifs.values()]
    .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
    .filter(n => (perUser[n.userId] = (perUser[n.userId] || 0) + 1) <= NOTIFS_POR_PESSOA);

  const carteiraLog = { ...(r.carteiraLog || {}) };
  for (const [c, v] of Object.entries(local.carteiraLog || {}))
    if (!carteiraLog[c] || v.at >= carteiraLog[c].at) carteiraLog[c] = v;
  const names = new Set([...DEFAULT_CARTEIRAS, ...(r.carteiras || []), ...(local.carteiras || [])]);
  for (const [c, v] of Object.entries(carteiraLog)) v.on ? names.add(c) : names.delete(c);

  return {
    users, daily: days, planned: [...planned.values()],
    deletedUserIds: [...goneUsers], deletedTaskIds: goneTasks,
    notifications, carteiraLog,
    carteiras: [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  };
}
