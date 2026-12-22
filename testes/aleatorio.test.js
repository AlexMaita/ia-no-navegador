import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarSorteio, embaralhar, escolherComPeso } from '../comum/aleatorio.js';

const sequencia = (semente) => Array.from({ length: 5 }, criarSorteio(semente));

test('a mesma semente repete a sequência e outra semente muda', () => {
  assert.deepEqual(sequencia(7), sequencia(7));
  assert.notDeepEqual(sequencia(7), sequencia(8));
});

test('embaralhar mantém os itens e não altera a lista original', () => {
  const original = [1, 2, 3, 4, 5, 6, 7, 8];
  const embaralhada = embaralhar(original, criarSorteio(1));
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.notDeepEqual(embaralhada, original);
  assert.deepEqual([...embaralhada].sort(), original);
});

test('escolherComPeso nunca devolve item de peso zero e respeita a proporção', () => {
  const sorteio = criarSorteio(3);
  const escolhas = Array.from({ length: 4000 }, () => escolherComPeso(['a', 'b', 'c'], [3, 0, 1], sorteio));
  const parteDeA = escolhas.filter((letra) => letra === 'a').length / escolhas.length;
  assert.ok(!escolhas.includes('b'));
  assert.ok(Math.abs(parteDeA - 0.75) < 0.03, `esperava perto de 75%, veio ${parteDeA}`);
});
