// Worker não enxerga importmap, por isso o caminho completo até a cópia local do TensorFlow.js.
import * as tf from '../node_modules/@tensorflow/tfjs/dist/tf.fesm.min.js';
import { gerarDados, SEMENTE } from './dados.js';
import { darNotas, rodarExperimento } from './rede.js';

const dados = gerarDados();
let treinada;

const acoes = {
  async treinar() {
    const inicio = performance.now();
    // Rede pequena: na GPU, a ida e volta dos dados custa mais que a conta. Na CPU o resultado
    // também se repete igual em qualquer máquina.
    await tf.setBackend('cpu');
    const { rede, vendas, acertos } = await rodarExperimento(tf, dados, SEMENTE, (medidas) =>
      postMessage({ tipo: 'epoca', medidas }),
    );
    treinada = { rede, vendas };
    postMessage({ tipo: 'pronto', acertos, segundos: (performance.now() - inicio) / 1000 });
  },

  recomendar({ leitor }) {
    const notas = darNotas(tf, treinada.rede, leitor, dados.livros, treinada.vendas);
    postMessage({ tipo: 'notas', leitorId: leitor.id, notas });
  },
};

onmessage = async ({ data }) => {
  try {
    await acoes[data.tipo](data);
  } catch (erro) {
    postMessage({ tipo: 'erro', mensagem: erro.message });
  }
};
