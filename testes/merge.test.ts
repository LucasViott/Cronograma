import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, mergeAppData as M } from '../src/merge';
import type { AppData, TaskItem, UserProfile } from '../src/types';

const base = (o: Partial<AppData> = {}): AppData => ({ ...emptyData(), ...o });
const T = (id: string, o: Partial<TaskItem> = {}): TaskItem => ({ id, ownerId: 'a', title: id, start: '', end: '', cat: 'reuniao', carteira: '', prio: 'media', notes: '', done: false, updatedAt: 1, ...o });
const U = (o: Partial<UserProfile> = {}): UserProfile => ({ id: 'a', name: 'Ana', role: 'member', color: '', cargo: '', email: '', carteiras: [], photo: '', passwordHash: '', lastActivityAt: '', updatedAt: 1, ...o });

test('mover de data não duplica', () => {
  const novo = base({ daily: { '2026-12-02': [T('x', { updatedAt: 9 })] } }), velho = base({ daily: { '2026-12-01': [T('x')] } });
  for (const m of [M(novo, velho), M(velho, novo)]) assert.deepEqual(Object.keys(m.daily), ['2026-12-02']);
});
test('edições em tarefas diferentes sobrevivem', () => {
  const m = M(base({ daily: { d: [T('x', { title: 'novo', updatedAt: 5 }), T('y')] } }), base({ daily: { d: [T('x'), T('y', { done: true, updatedAt: 7 })] } }));
  assert.equal(m.daily.d.find(t => t.id === 'x')!.title, 'novo');
  assert.equal(m.daily.d.find(t => t.id === 'y')!.done, true);
});
test('tarefa excluída não volta', () => {
  const m = M(base({ deletedTaskIds: { x: Date.now(), p: Date.now() } }), base({ daily: { d: [T('x')] }, planned: [{ ...T('p'), date: 'd' }] }));
  assert.deepEqual([m.daily, m.planned], [{}, []]);
});
test('carteira excluída fica excluída e pode ser recriada', () => {
  const m = M(base({ carteiras: [], carteiraLog: { GM: { on: false, at: 2 } } }), base({ carteiras: ['GM'] }));
  assert.ok(!m.carteiras.includes('GM'));
  assert.ok(M(base({ carteiraLog: { GM: { on: true, at: 3 } } }), m).carteiras.includes('GM'));
});
test('perfil mais recente vale por inteiro', () => {
  const m = M(base({ users: { a: U({ carteiras: ['GM'], updatedAt: 9 }) } }), base({ users: { a: U({ carteiras: ['GM', 'BMW'], photo: 'f', passwordHash: 'h' }) } }));
  assert.deepEqual([m.users.a.carteiras, m.users.a.photo, m.users.a.passwordHash], [['GM'], '', 'h']);
});
test('cadastro padrão (carimbo 0) não sobrescreve o real', () => {
  assert.equal(M(base({ users: { a: U({ updatedAt: 0 }) } }), base({ users: { a: U({ role: 'leader', updatedAt: 5 }) } })).users.a.role, 'leader');
});
test('remover membro leva as tarefas dele', () => {
  const m = M(base({ deletedUserIds: ['a'] }), base({ users: { a: U() }, daily: { d: [T('x')] } }));
  assert.deepEqual([m.users, m.daily], [{}, {}]);
});
test('aviso lido continua lido', () => {
  const n = { id: 'n', userId: 'a', action: 'created' as const, taskTitle: '', taskDate: '', byUserId: 'b', at: '1', seen: false };
  assert.equal(M(base({ notifications: [n] }), base({ notifications: [{ ...n, seen: true }] })).notifications[0].seen, true);
});
test('duplicatas já gravadas no banco se resolvem sozinhas', () => {
  const m = M(base(), base({ daily: { '2026-12-01': [T('x')], '2026-12-02': [T('x', { updatedAt: 9 })] } }));
  assert.deepEqual(Object.keys(m.daily), ['2026-12-02']);
});
