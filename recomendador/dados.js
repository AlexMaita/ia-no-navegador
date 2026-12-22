import { criarSorteio, embaralhar, escolher, escolherComPeso, inteiroEntre } from '../comum/aleatorio.js';
import { AUTORES, NOMES, SOBRENOMES, TITULOS } from './catalogo.js';

export const GENEROS = Object.keys(TITULOS);
export const FORMATOS = ['impresso', 'digital', 'áudio'];
export const SEMENTE = 2026;

/*
 * Regras de gosto que geram as compras. A rede nunca vê estas regras nem o gosto
 * de cada leitor: ela recebe só idade, histórico e dados do livro.
 *
 * 1. Todo leitor tem um gênero favorito (peso 6) e um segundo gênero (peso 3). Os outros pesam 1.
 * 2. Com menos de 30 anos, ficção científica e fantasia têm o dobro de chance de ser o favorito.
 *    A partir dos 50, o dobro vale para história e biografia.
 * 3. O formato preferido pesa 3. Os outros pesam 1.
 * 4. Metade dos leitores é econômica: para eles, livro acima de R$ 50 pesa 0,4.
 * 5. Todo livro tem uma fama entre 1 e 4, que multiplica o peso para todo mundo.
 */
export function pesoDaCompra({ gosto }, livro) {
  let peso = livro.fama;
  if (livro.genero === gosto.genero) peso *= 6;
  if (livro.genero === gosto.segundoGenero) peso *= 3;
  if (livro.formato === gosto.formato) peso *= 3;
  if (gosto.economico && livro.preco > 50) peso *= 0.4;
  return peso;
}

function criarLivros(sorteio) {
  return GENEROS.flatMap((genero) => TITULOS[genero].map((titulo) => ({ titulo, genero }))).map((livro, id) => ({
    id,
    ...livro,
    autor: escolher(AUTORES, sorteio),
    formato: escolher(FORMATOS, sorteio),
    preco: inteiroEntre(20, 90, sorteio),
    fama: 1 + 3 * sorteio() ** 2,
  }));
}

function criarGosto(idade, sorteio) {
  const emAlta = idade < 30 ? ['ficção científica', 'fantasia'] : idade >= 50 ? ['história', 'biografia'] : [];
  const genero = escolherComPeso(GENEROS, GENEROS.map((g) => (emAlta.includes(g) ? 2 : 1)), sorteio);
  return {
    genero,
    segundoGenero: escolher(GENEROS.filter((g) => g !== genero), sorteio),
    formato: escolher(FORMATOS, sorteio),
    economico: sorteio() < 0.5,
  };
}

function sortearCompras(leitor, livros, sorteio) {
  const quantidade = inteiroEntre(8, 16, sorteio);
  let disponiveis = livros;
  const compras = [];
  while (compras.length < quantidade) {
    const livro = escolherComPeso(disponiveis, disponiveis.map((l) => pesoDaCompra(leitor, l)), sorteio);
    compras.push(livro.id);
    disponiveis = disponiveis.filter((l) => l !== livro);
  }
  return embaralhar(compras, sorteio);
}

export function gerarDados(semente = SEMENTE) {
  const sorteio = criarSorteio(semente);
  const livros = criarLivros(sorteio);
  const nomes = embaralhar(NOMES.flatMap((nome) => SOBRENOMES.map((s) => `${nome} ${s}`)), sorteio);
  const leitores = nomes.map((nome, id) => {
    const idade = inteiroEntre(16, 75, sorteio);
    const leitor = { id, nome, idade, gosto: criarGosto(idade, sorteio) };
    return { ...leitor, compras: sortearCompras(leitor, livros, sorteio) };
  });
  return { livros, leitores };
}
