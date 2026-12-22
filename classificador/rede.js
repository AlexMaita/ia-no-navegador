import { codificarLeitor, codificarPerfil } from './codificacao.js';
import { PERFIS } from './dados.js';

export const EPOCAS = 60;

export async function treinar(tf, leitores, limites, semente, aoTerminarEpoca) {
  const entradas = tf.tensor2d(leitores.map((leitor) => codificarLeitor(leitor, limites)));
  const respostas = tf.tensor2d(leitores.map(codificarPerfil));
  const inicio = (passo) => tf.initializers.glorotNormal({ seed: semente + passo });
  const rede = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [entradas.shape[1]], units: 12, activation: 'relu', kernelInitializer: inicio(0) }),
      // Softmax: transforma as três saídas em probabilidades que somam 1.
      tf.layers.dense({ units: PERFIS.length, activation: 'softmax', kernelInitializer: inicio(1) }),
    ],
  });
  rede.compile({ optimizer: tf.train.adam(0.02), loss: 'categoricalCrossentropy', metrics: ['accuracy'] });
  await rede.fit(entradas, respostas, {
    epochs: EPOCAS,
    batchSize: 32,
    shuffle: false, // a lista já vem embaralhada com semente
    verbose: 0,
    callbacks: { onEpochEnd: (epoca, { loss, acc }) => aoTerminarEpoca?.({ epoca: epoca + 1, perda: loss, acuracia: acc }) },
  });
  tf.dispose([entradas, respostas]);
  return rede;
}

// Devolve, para cada leitor, uma lista de { perfil, chance } na ordem de PERFIS.
export function classificar(tf, rede, leitores, limites) {
  const chances = tf.tidy(() =>
    rede.predict(tf.tensor2d(leitores.map((leitor) => codificarLeitor(leitor, limites)))).arraySync(),
  );
  return chances.map((linha) => linha.map((chance, i) => ({ perfil: PERFIS[i], chance })));
}

export const maisProvavel = (chances) => chances.reduce((maior, atual) => (atual.chance > maior.chance ? atual : maior)).perfil;
