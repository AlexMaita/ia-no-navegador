import { criarSorteio, embaralhar } from '../comum/aleatorio.js';
import { acertoAoAcaso, contarVendas, esconderUltimaCompra, notasPorGenero, taxaDeAcerto } from './avaliacao.js';
import { codificarPar, montarExemplos } from './codificacao.js';
import { pesoDaCompra } from './dados.js';

// `tf` chega por parâmetro porque o navegador e o Node carregam a biblioteca de lugares diferentes.

export const EPOCAS = 20;

function criarRede(tf, tamanhoDaEntrada, semente) {
  const inicio = (passo) => tf.initializers.glorotNormal({ seed: semente + passo });
  const rede = tf.sequential({
    layers: [
      tf.layers.dense({ inputShape: [tamanhoDaEntrada], units: 16, activation: 'relu', kernelInitializer: inicio(0) }),
      tf.layers.dense({ units: 8, activation: 'relu', kernelInitializer: inicio(1) }),
      tf.layers.dense({ units: 1, activation: 'sigmoid', kernelInitializer: inicio(2) }),
    ],
  });
  rede.compile({ optimizer: tf.train.adam(0.01), loss: 'binaryCrossentropy', metrics: ['accuracy'] });
  return rede;
}

async function treinarRede(tf, exemplos, semente, aoTerminarEpoca) {
  // Embaralhar aqui, com semente, e desligar o embaralhamento do TensorFlow.js, que usa Math.random.
  const emOrdem = embaralhar(exemplos, criarSorteio(semente));
  const entradas = tf.tensor2d(emOrdem.map(({ entrada }) => entrada));
  const respostas = tf.tensor2d(emOrdem.map(({ resposta }) => [resposta]));
  const rede = criarRede(tf, exemplos[0].entrada.length, semente);
  await rede.fit(entradas, respostas, {
    epochs: EPOCAS,
    batchSize: 256,
    shuffle: false,
    validationSplit: 0.1,
    verbose: 0,
    callbacks: {
      onEpochEnd: (epoca, { loss, acc, val_loss, val_acc }) =>
        aoTerminarEpoca?.({ epoca: epoca + 1, perda: loss, acuracia: acc, perdaValidacao: val_loss, acuraciaValidacao: val_acc }),
    },
  });
  tf.dispose([entradas, respostas]);
  return rede;
}

// Chance de compra de cada livro para um leitor, na ordem do catálogo.
export function darNotas(tf, rede, leitor, livros, vendas) {
  return tf.tidy(() => {
    const entradas = livros.map((livro) => codificarPar(leitor, livro, livros, vendas));
    return rede.predict(tf.tensor2d(entradas)).dataSync();
  });
}

// Treina sem ver a última compra de cada leitor e mede quem a coloca entre os 5 primeiros.
export async function rodarExperimento(tf, { livros, leitores }, semente, aoTerminarEpoca) {
  const { visiveis, escondidas } = esconderUltimaCompra(leitores);
  const vendas = contarVendas(visiveis, livros.length);
  const rede = await treinarRede(tf, montarExemplos(visiveis, livros, vendas), semente, aoTerminarEpoca);
  const acerto = (notas) => taxaDeAcerto(visiveis, escondidas, notas);
  return {
    rede,
    vendas,
    acertos: {
      acaso: acertoAoAcaso(visiveis, livros.length),
      maisVendidos: acerto(() => vendas),
      maisVendidosDoGenero: acerto((leitor) => notasPorGenero(leitor, livros, vendas)),
      rede: acerto((leitor) => darNotas(tf, rede, leitor, livros, vendas)),
      // Ordena pelas regras que geraram os dados: é o melhor resultado que se pode esperar, em média.
      teto: acerto((leitor) => livros.map((livro) => pesoDaCompra(leitor, livro))),
    },
  };
}
