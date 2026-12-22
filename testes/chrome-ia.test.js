import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXEMPLOS, responderComExemplo } from '../chrome-ia/exemplos.js';
import { abrirSessao, montarMensagem } from '../chrome-ia/sessao.js';
import { tiposProntos, verificar } from '../chrome-ia/situacao.js';

// Imita a API do Chrome e conta as chamadas a create(), que é o que dispara download.
function criarApiFalsa(estado, propriedadesDaSessao = {}) {
  return class {
    static criadas = [];
    static async availability(opcoes) {
      return typeof estado === 'function' ? estado(opcoes) : estado;
    }
    static async create(opcoes) {
      this.criadas.push(opcoes);
      return Object.assign(new this(), propriedadesDaSessao);
    }
  };
}

const pede = ({ expectedInputs }, tipo) => expectedInputs.some(({ type }) => type === tipo);

test('verificar informa o estado sem criar sessão', async () => {
  const LanguageModel = criarApiFalsa((opcoes) => (pede(opcoes, 'audio') ? 'unavailable' : 'downloadable'));
  const Translator = criarApiFalsa('downloadable');
  const situacao = await verificar({ LanguageModel, Translator }, 20);
  assert.deepEqual(situacao, {
    texto: 'downloadable', imagem: 'downloadable', audio: 'unavailable', traducao: 'downloadable', ajuste: 'nenhum',
  });
  assert.equal(LanguageModel.criadas.length + Translator.criadas.length, 0);
});

test('navegador sem a API ou que não responde tem estado próprio', async () => {
  const LanguageModel = criarApiFalsa(() => new Promise(() => {}));
  assert.equal((await verificar({}, 20)).texto, 'sem API');
  assert.equal((await verificar({ LanguageModel }, 20)).texto, 'sem resposta');
});

test('o tipo de ajuste vem do que a API expõe', async () => {
  const comNumeros = criarApiFalsa('available');
  comNumeros.params = () => {};
  const comModos = criarApiFalsa('available');
  comModos.prototype.samplingMode = 'balanced';
  assert.equal((await verificar({ LanguageModel: comNumeros }, 20)).ajuste, 'numeros');
  assert.equal((await verificar({ LanguageModel: comModos }, 20)).ajuste, 'modos');
});

test('sem permissão, a sessão não abre quando falta baixar o modelo', async () => {
  const LanguageModel = criarApiFalsa('downloadable');
  await assert.rejects(abrirSessao({ LanguageModel }, { tipos: [] }), /botão de download/);
  assert.equal(LanguageModel.criadas.length, 0);

  await abrirSessao({ LanguageModel }, { tipos: [], permitirDownload: true });
  assert.equal(LanguageModel.criadas.length, 1);
});

test('áudio por baixar fica fora da sessão quando o texto já está pronto', () => {
  assert.deepEqual(tiposProntos({ texto: 'available', imagem: 'available', audio: 'downloadable' }), ['image']);
});

test('a mensagem leva os anexos e recusa arquivo do tipo errado', () => {
  const foto = new File(['x'], 'capa.png', { type: 'image/png' });
  assert.deepEqual(montarMensagem({ texto: 'oi', imagem: foto }), [
    { role: 'user', content: [{ type: 'text', value: 'oi' }, { type: 'image', value: foto }] },
  ]);
  assert.throws(() => montarMensagem({ texto: 'oi', audio: foto }), /"capa.png" não é um arquivo de áudio/);
});

test('o exemplo chega em pedaços e para quando a pessoa interrompe', async () => {
  const [{ pergunta, resposta }] = EXEMPLOS;
  let completa = '';
  for await (const pedaco of responderComExemplo(pergunta, new AbortController().signal, 0)) completa += pedaco;
  assert.equal(completa, resposta);

  const interrupcao = new AbortController();
  const lidos = [];
  await assert.rejects(async () => {
    for await (const pedaco of responderComExemplo(pergunta, interrupcao.signal, 0)) {
      lidos.push(pedaco);
      if (lidos.length === 3) interrupcao.abort();
    }
  }, { name: 'AbortError' });
  assert.equal(lidos.length, 3);
});
