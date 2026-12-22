import { opcoesDoModelo, PARES_DE_TRADUCAO } from './situacao.js';

const INSTRUCAO =
  'You are a helpful bookshop assistant. Answer briefly, in plain text without Markdown. If you are not sure, say so.';

const acompanhar = (aoBaixar) => (monitor) =>
  monitor.addEventListener('downloadprogress', ({ loaded }) => aoBaixar?.(loaded));

// create() baixa o que faltar. Esta é a única porta para ele, e só passa com o modelo já instalado
// ou com permitirDownload, que a tela liga apenas depois do clique de confirmação.
async function criarComPermissao(api, opcoes, { permitirDownload = false, aoBaixar, extras } = {}) {
  if (!permitirDownload && (await api.availability(opcoes)) !== 'available') {
    throw new Error('O modelo não está neste computador. Use o botão de download da página.');
  }
  return api.create({ ...opcoes, ...extras, monitor: acompanhar(aoBaixar) });
}

export function abrirSessao({ LanguageModel }, { tipos, ajuste, permitirDownload, aoBaixar }) {
  const extras = { ...ajuste, initialPrompts: [{ role: 'system', content: INSTRUCAO }] };
  return criarComPermissao(LanguageModel, opcoesDoModelo(tipos), { permitirDownload, aoBaixar, extras });
}

// Só é chamada pelo botão de ativar a tradução. O Chrome responde "downloadable" para todo par de
// idiomas até o site criar o primeiro tradutor, então não há como saber antes se vai baixar algo.
export async function abrirTradutores({ Translator }, aoBaixar) {
  const permissao = { permitirDownload: true, aoBaixar };
  return {
    ida: await criarComPermissao(Translator, PARES_DE_TRADUCAO.ida, permissao),
    volta: await criarComPermissao(Translator, PARES_DE_TRADUCAO.volta, permissao),
  };
}

export function montarMensagem({ texto, imagem, audio }) {
  const conteudo = [{ type: 'text', value: texto }];
  for (const [type, arquivo] of Object.entries({ image: imagem, audio })) {
    if (!arquivo) continue;
    if (!arquivo.type.startsWith(`${type}/`)) throw new Error(`"${arquivo.name}" não é um arquivo de ${type === 'image' ? 'imagem' : 'áudio'}.`);
    conteudo.push({ type, value: arquivo });
  }
  return [{ role: 'user', content: conteudo }];
}

const EXPLICACOES = {
  NotAllowedError: 'O Chrome só baixa depois de um clique. Clique no botão de novo.',
  NotSupportedError: 'O modelo não aceita este idioma ou tipo de arquivo.',
  QuotaExceededError: 'O texto não cabe no contexto do modelo. Encurte a pergunta ou comece uma nova conversa.',
};

export const explicarErro = (erro) => EXPLICACOES[erro.name] ?? erro.message;
