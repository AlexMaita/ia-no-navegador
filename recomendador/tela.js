import { criar } from '../comum/dom.js';
import { contarVendas, esconderUltimaCompra, recomendar } from './avaliacao.js';
import { GENEROS, gerarDados } from './dados.js';
import { desenharGraficos } from './graficos.js';
import { EPOCAS } from './rede.js';

const $ = (seletor) => document.querySelector(seletor);
const porcento = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// A semente é fixa, então a página e o worker geram os mesmos dados sem precisar trocá-los.
const { livros, leitores } = gerarDados();
const { visiveis, escondidas } = esconderUltimaCompra(leitores);
const vendas = contarVendas(visiveis, livros.length);

const trabalhador = new Worker('worker.js', { type: 'module' });
const historico = [];
let treinada = false;

const leitorAtual = () => visiveis[$('#leitor').value];

// ---- Treino ----

$('#treinar').addEventListener('click', () => {
  $('#treinar').disabled = true;
  $('#andamento').textContent = 'Treinando. A página continua livre: troque de leitor ou compre um livro.';
  trabalhador.postMessage({ tipo: 'treinar' });
});

const respostas = {
  epoca({ medidas }) {
    historico.push(medidas);
    $('#epocas').value = medidas.epoca;
    desenharGraficos(historico);
  },
  pronto({ acertos, segundos }) {
    treinada = true;
    $('#treinar').textContent = 'Rede treinada';
    $('#andamento').textContent = `${EPOCAS} épocas em ${segundos.toFixed(1).replace('.', ',')} s, fora da linha principal da página.`;
    mostrarAcertos(acertos);
    pedirNotas();
  },
  notas({ leitorId, notas }) {
    // A pessoa pode ter trocado de leitor enquanto o worker calculava.
    if (leitorId !== leitorAtual().id) return;
    mostrarLista($('#lista-rede'), notas, (nota) => `chance estimada ${porcento.format(nota)}`);
  },
  erro({ mensagem }) {
    avisarErro(mensagem);
  },
};

trabalhador.onmessage = ({ data }) => respostas[data.tipo](data);
trabalhador.onerror = () => avisarErro('o worker não carregou. Rode "npm install" e recarregue a página.');

function avisarErro(mensagem) {
  $('#andamento').textContent = `O treino parou: ${mensagem}`;
  $('#treinar').disabled = false;
}

function mostrarAcertos(acertos) {
  for (const linha of document.querySelectorAll('#acertos tbody tr')) {
    const valor = acertos[linha.dataset.metodo];
    linha.querySelector('.valor').textContent = porcento.format(valor);
    linha.querySelector('.barra').style.setProperty('--valor', valor);
  }
}

// ---- Loja ----

function comprar(id) {
  leitorAtual().compras.push(id);
  mostrarLeitor();
}

function mostrarLeitor() {
  const { idade, compras, id } = leitorAtual();
  $('#idade').textContent = `${idade} anos, ${compras.length} livros comprados`;
  $('#escondida').textContent = livros[escondidas[id]].titulo;
  $('#estante').replaceChildren(...compras.map((livroId) => criarLombada(livros[livroId])));
  mostrarLista($('#lista-vendas'), vendas, (nota) => `${nota} vendas`);
  mostrarCatalogo();
  if (treinada) pedirNotas();
}

function pedirNotas() {
  const { id, idade, compras } = leitorAtual();
  trabalhador.postMessage({ tipo: 'recomendar', leitor: { id, idade, compras } });
}

// O CSS dá a cor pelo número do gênero.
function criarItemDeGenero(genero, propriedades, texto) {
  const item = criar('li', propriedades, texto);
  item.dataset.genero = GENEROS.indexOf(genero);
  return item;
}

const criarLombada = ({ titulo, genero }) =>
  criarItemDeGenero(genero, { className: 'lombada', title: `${titulo} (${genero})` }, titulo);

function criarBotaoComprar({ id, titulo }) {
  const comprado = leitorAtual().compras.includes(id);
  const botao = criar('button', { type: 'button', className: 'discreto', disabled: comprado }, comprado ? 'Comprado' : 'Comprar');
  botao.setAttribute('aria-label', `${comprado ? 'Comprado' : 'Comprar'}: ${titulo}`);
  botao.addEventListener('click', () => comprar(id));
  return botao;
}

function mostrarLista(lista, notas, descrever) {
  const { id: leitorId, compras } = leitorAtual();
  lista.replaceChildren(
    ...recomendar(notas, compras).map(({ id, nota }) => {
      const { titulo, genero, formato, preco } = livros[id];
      const texto = criar('div', {}, criar('strong', {}, titulo));
      if (id === escondidas[leitorId]) texto.append(' ', criar('span', { className: 'carimbo' }, 'compra escondida'));
      texto.append(
        criar('span', { className: 'detalhe' }, `${genero}, ${formato}, ${reais.format(preco)}`),
        criar('span', { className: 'detalhe' }, descrever(nota)),
      );
      return criar('li', {}, texto, criarBotaoComprar(livros[id]));
    }),
  );
}

function mostrarCatalogo() {
  $('#catalogo tbody').replaceChildren(
    ...livros.map((livro) =>
      criar(
        'tr',
        {},
        criar('th', { scope: 'row' }, livro.titulo, criar('span', { className: 'detalhe' }, livro.autor)),
        criar('td', {}, livro.genero),
        criar('td', {}, livro.formato),
        criar('td', { className: 'numero' }, reais.format(livro.preco)),
        criar('td', { className: 'numero' }, String(vendas[livro.id])),
        criar('td', {}, criarBotaoComprar(livro)),
      ),
    ),
  );
}

// ---- Início ----

const paresComprados = visiveis.reduce((total, { compras }) => total + compras.length, 0);
$('#sempre-nao').textContent = porcento.format(1 - paresComprados / (visiveis.length * livros.length));
$('#epocas').max = EPOCAS;
$('#legenda').append(...GENEROS.map((genero) => criarItemDeGenero(genero, {}, genero)));
$('#leitor').append(...visiveis.map(({ id, nome }) => new Option(nome, id)));
$('#leitor').addEventListener('change', mostrarLeitor);
mostrarLeitor();
