// Descobre o que o navegador oferece. Só pergunta: nada aqui cria sessão nem baixa modelo.

const LIMITE_DE_ESPERA = 10_000;

// Idiomas que o modelo aceita no Chrome 159: en, es, de, fr e ja. Português é recusado, por isso
// a conversa com ele é em inglês e a tradução fica com a Translator API.
export function opcoesDoModelo(tiposExtras = []) {
  return {
    expectedInputs: [{ type: 'text', languages: ['en'] }, ...tiposExtras.map((type) => ({ type }))],
    expectedOutputs: [{ type: 'text', languages: ['en'] }],
  };
}

export const PARES_DE_TRADUCAO = {
  ida: { sourceLanguage: 'pt', targetLanguage: 'en' },
  volta: { sourceLanguage: 'en', targetLanguage: 'pt' },
};

// Com a atualização de componentes do Chrome desligada, availability() nunca responde. Daí o limite.
async function consultar(api, opcoes, limite) {
  if (!api) return 'sem API';
  const espera = new Promise((resolver) => setTimeout(resolver, limite, 'sem resposta'));
  return Promise.race([api.availability(opcoes).catch(() => 'unavailable'), espera]);
}

/*
 * Temperatura e topK numéricos só existem em extensões e em versões antigas. Em página comum o
 * substituto é samplingMode, que ainda pede inscrição no origin trial. Fora dele o Chrome ignora
 * a opção sem avisar, por isso a checagem é pela propriedade da sessão.
 */
function tipoDeAjuste(LanguageModel) {
  if (!LanguageModel) return 'nenhum';
  if ('params' in LanguageModel) return 'numeros';
  return 'samplingMode' in LanguageModel.prototype ? 'modos' : 'nenhum';
}

export async function verificar({ LanguageModel, Translator } = globalThis, limite = LIMITE_DE_ESPERA) {
  const [texto, imagem, audio, traducao] = await Promise.all([
    consultar(LanguageModel, opcoesDoModelo(), limite),
    consultar(LanguageModel, opcoesDoModelo(['image']), limite),
    consultar(LanguageModel, opcoesDoModelo(['audio']), limite),
    consultar(Translator, PARES_DE_TRADUCAO.ida, limite),
  ]);
  return { texto, imagem, audio, traducao, ajuste: tipoDeAjuste(LanguageModel) };
}

// Imagem e áudio entram na sessão só se estiverem no mesmo ponto do texto. Pedir áudio com o texto
// já pronto e o áudio por baixar dispararia um download que ninguém pediu.
export function tiposProntos(situacao) {
  const tipos = { imagem: 'image', audio: 'audio' };
  return Object.keys(tipos).filter((nome) => situacao[nome] === situacao.texto).map((nome) => tipos[nome]);
}
