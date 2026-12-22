// Repete o experimento com várias sementes: um resultado isolado pode ser sorte.
import * as tf from '@tensorflow/tfjs';
import { gerarDados, SEMENTE } from './dados.js';
import { rodarExperimento } from './rede.js';

tf.enableProdMode();
await tf.setBackend('cpu');

const linhas = {};
for (const semente of [SEMENTE, 1, 2, 3, 4]) {
  const { acertos } = await rodarExperimento(tf, gerarDados(semente), semente);
  linhas[`semente ${semente}`] = acertos;
  tf.disposeVariables();
}

const todos = Object.values(linhas);
const media = (metodo) => todos.reduce((soma, acertos) => soma + acertos[metodo], 0) / todos.length;
linhas['média'] = Object.fromEntries(Object.keys(todos[0]).map((metodo) => [metodo, media(metodo)]));

const emPorcentagem = (acertos) =>
  Object.fromEntries(Object.entries(acertos).map(([metodo, valor]) => [metodo, `${(valor * 100).toFixed(1)}%`]));
console.log('Leitores cuja compra escondida apareceu entre as 5 primeiras recomendações:');
console.table(Object.fromEntries(Object.entries(linhas).map(([nome, acertos]) => [nome, emPorcentagem(acertos)])));
