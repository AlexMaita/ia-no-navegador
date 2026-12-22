import { FORMATOS, GENEROS } from './dados.js';

const umDeN = (valor, opcoes) => opcoes.map((opcao) => (opcao === valor ? 1 : 0));
const media = (valores) => valores.reduce((soma, valor) => soma + valor, 0) / Math.max(valores.length, 1);

/*
 * Transforma o par leitor + livro nos números que entram na rede, todos perto de 0 a 1.
 *
 * O próprio livro sai do histórico e da contagem de vendas antes da conta. Sem isso a resposta
 * vazaria para a entrada: no treino, todo livro comprado já estaria dentro do histórico.
 */
export function codificarPar({ idade, compras }, livro, livros, vendas) {
  const historico = compras.filter((id) => id !== livro.id).map((id) => livros[id]);
  const vendasParaOutros = vendas[livro.id] - (compras.includes(livro.id) ? 1 : 0);
  return [
    idade / 100,
    media(historico.map(({ genero }) => (genero === livro.genero ? 1 : 0))),
    media(historico.map(({ formato }) => (formato === livro.formato ? 1 : 0))),
    media(historico.map(({ preco }) => preco)) / 100,
    ...umDeN(livro.genero, GENEROS),
    ...umDeN(livro.formato, FORMATOS),
    livro.preco / 100,
    vendasParaOutros / 100,
  ];
}

// Um exemplo para cada par possível. Resposta 1: comprou. Resposta 0: ainda não comprou.
export function montarExemplos(leitores, livros, vendas) {
  const pares = leitores.flatMap((leitor) => livros.map((livro) => ({ leitor, livro })));
  return pares.map(({ leitor, livro }) => ({
    entrada: codificarPar(leitor, livro, livros, vendas),
    resposta: leitor.compras.includes(livro.id) ? 1 : 0,
  }));
}
