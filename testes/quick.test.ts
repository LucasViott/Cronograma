import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuick } from '../src/quick';
import { durationMin, makeISO, weekStart } from '../src/utils';

const users = [{ id: 'b', name: 'Bruno Lima' }, { id: 'e', name: 'Édson Reis' }] as any;
const q = (s: string) => parseQuick(s, { date: '2026-12-28', today: '2026-12-28', ownerId: 'eu', carteiras: ['GM', 'GM Fleet', 'C6 Bank', 'Safra'], users }); // segunda-feira

test('frase completa', () => {
  assert.deepEqual(q('Reunião com a GM Fleet amanhã das 14h às 15h30 !alta @bruno'), { title: 'Reunião com a GM Fleet', date: '2026-12-29', start: '14:00', end: '15:30', cat: 'reuniao', carteira: 'GM Fleet', prio: 'alta', ownerId: 'b' });
});
test('formatos de hora', () => {
  assert.deepEqual([q('Escuta 9:00-10:15').start, q('Escuta 9:00-10:15').end], ['09:00', '10:15']);
  assert.equal(q('Ligar às 9h').start, '09:00');
  assert.equal(q('Ligar às 9h').title, 'Ligar');
  assert.deepEqual([q('Turma das 9 às 11').start, q('Turma das 9 às 11').end], ['09:00', '11:00']);
  assert.equal(q('Relatório 25h').start, '');
  assert.equal(q('Revisar 3 slides').start, '');
});
test('datas', () => {
  assert.equal(q('Enviar relatório sexta').date, '2027-01-01');
  assert.equal(q('Enviar na próxima segunda').date, '2027-01-04');
  assert.equal(q('Segunda turma de integração').date, '2026-12-28');
  assert.equal(q('Segunda turma de integração').title, 'Segunda turma de integração');
  assert.equal(q('Entrega 05/01').date, '2027-01-05');
  assert.equal(q('Entrega 31/02').title, 'Entrega 31/02');
});
test('carteira só como palavra inteira', () => {
  assert.equal(q('Criar segmentos').carteira, '');
  assert.equal(q('Acompanhar C6 Bank').carteira, 'C6 Bank');
});
test('acentos no nome', () => assert.equal(q('Feedback @edson').ownerId, 'e'));
test('utilitários', () => {
  assert.equal(weekStart('2027-01-03'), '2027-01-03');
  assert.equal(durationMin({ start: '10:00', end: '09:00' }), 0);
  assert.equal(makeISO(2026, 2, 31), null);
  assert.equal(weekStart('2027-01-02'), '2026-12-27');
});

test('filtro ativo preenche carteira e categoria quando a frase não diz', () => {
  const base = { date: '2026-12-28', today: '2026-12-28', ownerId: 'x', carteiras: ['GM', 'Safra'], users: [], carteira: 'Safra', cat: 'reuniao' };
  const a = parseQuick('Coisa qualquer', base), b = parseQuick('Escuta GM', base);
  assert.deepEqual([a.carteira, a.cat], ['Safra', 'reuniao']);
  assert.deepEqual([b.carteira, b.cat], ['GM', 'acompanhamento']);
});
