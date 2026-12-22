import * as tf from '@tensorflow/tfjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acertoAoAcaso, contarVendas, esconderUltimaCompra, notasPorGenero, recomendar, taxaDeAcerto } from '../recomendador/avaliacao.js';
import { codificarPar } from '../recomendador/codificacao.js';
import { gerarDados } from '../recomendador/dados.js';
import { rodarExperimento } from '../recomendador/rede.js';

const { livros, leitores } = gerarDados(1);

test('a mesma semente gera os mesmos dados, com 60 livros e 200 leitores', () => {
  assert.deepEqual(gerarDados(1), { livros, leitores });
  assert.equal(livros.length, 60);
  assert.equal(leitores.length, 200);
});

test('ninguém compra o mesmo livro duas vezes', () => {
  for (const { nome, compras } of leitores) assert.equal(new Set(compras).size, compras.length, nome);
});

test('as compras seguem a regra do gênero favorito', () => {
  const partes = leitores.map(({ compras, gosto }) => compras.filter((id) => livros[id].genero === gosto.genero).length / compras.length);
  const media = partes.reduce((soma, parte) => soma + parte, 0) / partes.length;
  assert.ok(media > 0.3, `sem a regra seria perto de 17%, veio ${media}`);
});

test('a entrada da rede é a mesma com e sem a compra que ela precisa prever', () => {
  const alvo = livros[12];
  const semAlvo = { idade: 40, compras: [3, 20, 45] };
  const comAlvo = { idade: 40, compras: [3, 20, 45, alvo.id] };
  const vendas = new Array(60).fill(10);
  const vendasComAlvo = vendas.with(alvo.id, 11);
  assert.deepEqual(codificarPar(comAlvo, alvo, livros, vendasComAlvo), codificarPar(semAlvo, alvo, livros, vendas));
});

test('esconder a última compra tira o livro do treino e das vendas', () => {
  const { visiveis, escondidas } = esconderUltimaCompra([{ compras: [1, 2] }, { compras: [2, 0] }]);
  assert.deepEqual(visiveis.map(({ compras }) => compras), [[1], [2]]);
  assert.deepEqual(escondidas, [2, 0]);
  assert.deepEqual(contarVendas(visiveis, 3), [0, 1, 1]);
});

test('recomendar ordena pela nota e pula o que já foi comprado', () => {
  assert.deepEqual(recomendar([0.1, 0.9, 0.5, 0.7], [1], 2), [{ id: 3, nota: 0.7 }, { id: 2, nota: 0.5 }]);
});

test('a regra por gênero põe o gênero mais comprado na frente das vendas', () => {
  const compras = livros.filter(({ genero }) => genero === 'policial').slice(0, 2).map(({ id }) => id);
  const vendas = livros.map(({ genero }) => (genero === 'romance' ? 99 : 1));
  const [primeiro] = recomendar(notasPorGenero({ compras }, livros, vendas), compras);
  assert.equal(livros[primeiro.id].genero, 'policial');
});

test('taxa de acerto conta só quem teve a compra escondida entre os 5 primeiros', () => {
  const pessoas = [{ compras: [] }, { compras: [] }];
  const notas = () => [7, 6, 5, 4, 3, 2, 1];
  assert.equal(taxaDeAcerto(pessoas, [4, 5], notas), 0.5);
  assert.equal(acertoAoAcaso([{ compras: [0, 1] }], 12), 0.5);
});

test('a rede treinada supera os mais vendidos e não passa do teto', async () => {
  tf.enableProdMode();
  await tf.setBackend('cpu');
  const epocas = [];
  const { acertos } = await rodarExperimento(tf, { livros, leitores }, 1, (medidas) => epocas.push(medidas));
  assert.ok(epocas.at(-1).perda < epocas[0].perda);
  assert.ok(acertos.rede > acertos.maisVendidos, JSON.stringify(acertos));
  assert.ok(acertos.rede <= acertos.teto, JSON.stringify(acertos));
});
