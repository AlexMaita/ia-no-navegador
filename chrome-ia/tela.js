import { criar } from '../comum/dom.js';
import { EXEMPLOS, responderComExemplo } from './exemplos.js';
import { abrirSessao, abrirTradutores, explicarErro, montarMensagem } from './sessao.js';
import { tiposProntos, verificar } from './situacao.js';

const $ = (seletor) => document.querySelector(seletor);

const REQUISITOS =
  'Chrome 148 ou mais novo em Windows 10 ou 11, macOS 13 ou mais novo, Linux ou Chromebook Plus; 22 GB livres no disco; placa de vídeo com mais de 4 GB de memória ou, sem ela, 16 GB de RAM e 4 núcleos.';

const ESTADOS = {
  available: ['Pronto', ''],
  downloadable: ['Falta baixar', 'Nada é baixado sem o seu clique.'],
  downloading: ['Baixando', 'O Chrome já está baixando. Recarregue a página mais tarde.'],
  unavailable: ['Indisponível neste computador', 'Veja o motivo em chrome://on-device-internals.'],
  'sem API': ['Este navegador não tem', 'Existe no Chrome para computador, em página https ou localhost.'],
  'sem resposta': ['O Chrome não respondeu', 'Costuma ser a atualização de componentes desligada. Veja chrome://components.'],
};

const AJUSTES = {
  numeros: ['Temperatura e topK', 'Os campos aparecem junto da pergunta.'],
  modos: ['Variação em níveis', 'O Chrome trocou os números por níveis, do previsível ao criativo.'],
  nenhum: ['Desligado', 'Em página comum o Chrome não aceita temperatura nem topK. O substituto, samplingMode, exige inscrição no origin trial.'],
};

let situacao;
let sessao;
let tradutores;
let interrupcao;

const temModelo = () => situacao.texto === 'available';

// ---- Situação do navegador ----

function criarLinha(nome, estado, ...detalhes) {
  return criar('div', {}, criar('dt', {}, nome), criar('dd', {}, criar('strong', {}, estado), detalhes.join(' ')));
}

async function atualizarSituacao() {
  situacao = await verificar();
  const { texto, imagem, audio, traducao, ajuste } = situacao;
  $('#situacao').replaceChildren(
    criarLinha('Conversa', ...ESTADOS[texto], temModelo() ? '' : `Requisitos: ${REQUISITOS}`),
    criarLinha('Imagem', ESTADOS[imagem][0]),
    criarLinha('Áudio', ESTADOS[audio][0], 'Só funciona com placa de vídeo.'),
    criarLinha('Tradução', ...ESTADOS[traducao], temModelo() ? '' : 'O botão aparece quando a conversa estiver pronta.'),
    criarLinha('Ajuste das respostas', ...AJUSTES[ajuste]),
  );

  $('#baixar').hidden = texto !== 'downloadable';
  $('#traduzir').hidden = !temModelo() || !['available', 'downloadable'].includes(traducao) || Boolean(tradutores);
  $('#modo').hidden = $('#sugestoes').hidden = temModelo();
  $('#imagem').disabled = !temModelo() || !tiposProntos(situacao).includes('image');
  $('#audio').disabled = !temModelo() || !tiposProntos(situacao).includes('audio');
  $('#ajuste-numeros').hidden = !temModelo() || ajuste !== 'numeros';
  $('#ajuste-modos').hidden = !temModelo() || ajuste !== 'modos';
  $('#enviar').disabled = false;
  mostrarIdioma();
}

function mostrarIdioma() {
  let texto = 'Escreva em inglês, ou ative a tradução para escrever em português.';
  if (tradutores) texto = 'Escreva em português. A pergunta vai traduzida para o modelo e a resposta volta traduzida.';
  if (!temModelo()) texto = 'Escolha uma pergunta sugerida ou escreva a sua para ver como a página se comporta.';
  $('#idioma').textContent = texto;
}

function mostrarProgresso(parte) {
  $('#progresso').hidden = false;
  $('#progresso').value = parte;
}

// Roda uma ação que pode baixar algo, com o botão travado e o erro explicado na página.
async function comProgresso(botao, inicio, acao) {
  botao.disabled = true;
  $('#recado').textContent = inicio;
  try {
    await acao();
    $('#recado').textContent = 'Pronto.';
  } catch (erro) {
    $('#recado').textContent = explicarErro(erro);
  }
  botao.disabled = false;
  $('#progresso').hidden = true;
}

$('#baixar').addEventListener('click', () => $('#confirmacao').showModal());

$('#confirmar').addEventListener('click', () =>
  comProgresso($('#baixar'), 'Baixando o modelo. Pode levar vários minutos.', async () => {
    sessao = await abrirSessao(window, { tipos: tiposProntos(situacao), permitirDownload: true, aoBaixar: mostrarProgresso });
    await atualizarSituacao();
  }),
);

$('#traduzir').addEventListener('click', () =>
  comProgresso($('#traduzir'), 'Preparando a tradução. O Chrome pode baixar um pacote de idioma.', async () => {
    tradutores = await abrirTradutores(window, mostrarProgresso);
    $('#traduzir').hidden = true;
    mostrarIdioma();
  }),
);

// ---- Conversa ----

function lerAjuste() {
  if (situacao.ajuste === 'modos') return { samplingMode: $('#modo-de-amostragem').value };
  const [temperature, topK] = [$('#temperatura').valueAsNumber, $('#top-k').valueAsNumber];
  // A API exige os dois juntos ou nenhum.
  return situacao.ajuste === 'numeros' && temperature >= 0 && topK >= 1 ? { temperature, topK } : {};
}

function recomecar() {
  interrupcao?.abort();
  sessao?.destroy();
  sessao = undefined;
  $('#conversa').replaceChildren();
}

function criarMensagem(autor, classe, texto = '') {
  const corpo = criar('p', { className: 'texto' }, texto);
  const item = criar('li', { className: classe }, criar('span', { className: 'detalhe' }, autor), corpo);
  $('#conversa').append(item);
  return { item, corpo };
}

async function escreverEmFluxo(fluxo, corpo) {
  for await (const pedaco of fluxo) corpo.append(pedaco);
}

async function responderComModelo({ texto, imagem, audio }, { item, corpo }, signal) {
  sessao ??= await abrirSessao(window, { tipos: tiposProntos(situacao), ajuste: lerAjuste() });
  const pergunta = tradutores ? await tradutores.ida.translate(texto, { signal }) : texto;
  await escreverEmFluxo(sessao.promptStreaming(montarMensagem({ texto: pergunta, imagem, audio }), { signal }), corpo);
  if (!tradutores) return;
  const traducao = criar('p', { className: 'texto traducao' }, 'Tradução: ');
  item.append(traducao);
  await escreverEmFluxo(tradutores.volta.translateStreaming(corpo.textContent, { signal }), traducao);
}

async function perguntar(entrada) {
  interrupcao = new AbortController();
  const { signal } = interrupcao;
  $('#enviar').disabled = true;
  $('#parar').disabled = false;

  const anexos = [entrada.imagem, entrada.audio].filter(Boolean).map(({ name }) => ` [${name}]`).join('');
  criarMensagem('Você', 'pergunta', entrada.texto + anexos);
  const resposta = criarMensagem(temModelo() ? 'Modelo do Chrome' : 'Exemplo escrito à mão', 'resposta');
  // O leitor de tela espera a resposta terminar, em vez de ler cada pedaço.
  resposta.item.setAttribute('aria-busy', 'true');
  try {
    if (temModelo()) await responderComModelo(entrada, resposta, signal);
    else await escreverEmFluxo(responderComExemplo(entrada.texto, signal), resposta.corpo);
  } catch (erro) {
    const motivo = signal.aborted ? 'Resposta interrompida.' : `Não deu certo: ${explicarErro(erro)}`;
    resposta.item.append(criar('span', { className: 'detalhe' }, motivo));
  }
  resposta.item.removeAttribute('aria-busy');
  $('#enviar').disabled = false;
  $('#parar').disabled = true;
}

$('#formulario').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const texto = $('#pergunta').value.trim();
  if (!texto || $('#enviar').disabled) return;
  perguntar({ texto, imagem: $('#imagem').files[0], audio: $('#audio').files[0] });
  for (const campo of ['#pergunta', '#imagem', '#audio']) $(campo).value = '';
});

$('#pergunta').addEventListener('keydown', (evento) => {
  if (evento.key !== 'Enter' || evento.shiftKey || evento.isComposing) return;
  evento.preventDefault();
  $('#formulario').requestSubmit();
});

$('#parar').addEventListener('click', () => interrupcao.abort());
$('#recomecar').addEventListener('click', recomecar);
// O ajuste vale para a sessão inteira, então mudar exige uma sessão nova.
for (const campo of ['#temperatura', '#top-k', '#modo-de-amostragem']) $(campo).addEventListener('change', recomecar);

$('#sugestoes').append(
  ...EXEMPLOS.map(({ pergunta }) => {
    const botao = criar('button', { type: 'button', className: 'discreto' }, pergunta);
    botao.addEventListener('click', () => $('#enviar').disabled || perguntar({ texto: pergunta }));
    return botao;
  }),
);

atualizarSituacao();
