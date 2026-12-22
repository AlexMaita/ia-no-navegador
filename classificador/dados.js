import { criarSorteio, embaralhar, escolherComPeso, normal } from '../comum/aleatorio.js';

export const PERFIS = ['ocasional', 'regular', 'assíduo'];
export const GENEROS = ['ficção', 'não ficção', 'quadrinhos', 'poesia'];
export const FORMATOS = ['impresso', 'digital', 'áudio'];

// Leitores fictícios. As faixas se cruzam de propósito: se cada perfil tivesse a sua faixa de
// livros por ano, um "if" resolveria e não haveria o que aprender.
const MOLDES = {
  ocasional: { quantos: 300, idade: [35, 14], livrosPorAno: [4, 3], generos: [3, 2, 4, 1], formatos: [5, 2, 3] },
  regular: { quantos: 180, idade: [41, 13], livrosPorAno: [11, 4], generos: [4, 4, 2, 1], formatos: [4, 4, 2] },
  assíduo: { quantos: 120, idade: [48, 13], livrosPorAno: [22, 7], generos: [5, 3, 1, 3], formatos: [3, 6, 1] },
};

const limitar = (valor, minimo, maximo) => Math.min(Math.max(Math.round(valor), minimo), maximo);

export function gerarLeitores(semente) {
  const sorteio = criarSorteio(semente);
  const leitores = PERFIS.flatMap((perfil) => {
    const { quantos, idade, livrosPorAno, generos, formatos } = MOLDES[perfil];
    return Array.from({ length: quantos }, () => ({
      idade: limitar(normal(...idade, sorteio), 12, 90),
      livrosPorAno: limitar(normal(...livrosPorAno, sorteio), 0, 60),
      genero: escolherComPeso(GENEROS, generos, sorteio),
      formato: escolherComPeso(FORMATOS, formatos, sorteio),
      perfil,
    }));
  });
  return embaralhar(leitores, sorteio);
}

// 70% para treinar, 30% para avaliar. A lista já vem embaralhada.
export function separar(leitores) {
  const corte = Math.round(leitores.length * 0.7);
  return { treino: leitores.slice(0, corte), teste: leitores.slice(corte) };
}
