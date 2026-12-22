import * as tf from '@tensorflow/tfjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codificarLeitor, medirLimites, normalizar, umDeN } from '../classificador/codificacao.js';
import { gerarLeitores, PERFIS, separar } from '../classificador/dados.js';
import { classificar, maisProvavel, treinar } from '../classificador/rede.js';

test('normalizar leva o mínimo a 0 e o máximo a 1', () => {
  const limites = medirLimites([{ idade: 20, livrosPorAno: 0 }, { idade: 60, livrosPorAno: 40 }]);
  assert.equal(normalizar(20, limites.idade), 0);
  assert.equal(normalizar(60, limites.idade), 1);
  assert.equal(normalizar(10, limites.livrosPorAno), 0.25);
});

test('one-hot marca uma posição e recusa valor fora da lista', () => {
  assert.deepEqual(umDeN('b', ['a', 'b', 'c']), [0, 1, 0]);
  assert.throws(() => umDeN('z', ['a', 'b']), /Valor desconhecido: "z". Use um destes: a, b/);
});

test('leitor sem idade numérica é recusado', () => {
  const limites = medirLimites([{ idade: 20, livrosPorAno: 0 }, { idade: 60, livrosPorAno: 40 }]);
  const leitor = { idade: '30', livrosPorAno: 5, genero: 'poesia', formato: 'digital' };
  assert.throws(() => codificarLeitor(leitor, limites), /como números/);
});

test('a rede supera o palpite do perfil mais comum em leitores que não viu', async () => {
  tf.enableProdMode();
  await tf.setBackend('cpu');
  const { treino, teste } = separar(gerarLeitores(11));
  assert.equal(treino.length + teste.length, 600);
  assert.ok(!teste.some((leitor) => treino.includes(leitor)));

  const limites = medirLimites(treino);
  const rede = await treinar(tf, treino, limites, 11);
  const chances = classificar(tf, rede, teste, limites);
  for (const linha of chances) {
    const soma = linha.reduce((total, { chance }) => total + chance, 0);
    assert.ok(Math.abs(soma - 1) < 1e-5, `as probabilidades somam ${soma}`);
  }

  const acerto = chances.filter((linha, i) => maisProvavel(linha) === teste[i].perfil).length / teste.length;
  const maisComum = Math.max(...PERFIS.map((p) => teste.filter(({ perfil }) => perfil === p).length)) / teste.length;
  assert.ok(acerto > maisComum + 0.15, `rede ${acerto}, perfil mais comum ${maisComum}`);
});
