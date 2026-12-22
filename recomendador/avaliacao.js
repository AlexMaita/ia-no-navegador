export const QUANTOS_PRIMEIROS = 5;

// Esconde a última compra de cada leitor. O treino só vê o que sobra.
export function esconderUltimaCompra(leitores) {
  return {
    visiveis: leitores.map((leitor) => ({ ...leitor, compras: leitor.compras.slice(0, -1) })),
    escondidas: leitores.map((leitor) => leitor.compras.at(-1)),
  };
}

export function contarVendas(leitores, totalDeLivros) {
  const vendas = new Array(totalDeLivros).fill(0);
  for (const { compras } of leitores) for (const id of compras) vendas[id]++;
  return vendas;
}

// Regra de uma linha para desafiar a rede: primeiro o gênero que o leitor mais compra, depois as vendas.
export function notasPorGenero({ compras }, livros, vendas) {
  const comprasNoGenero = (genero) => compras.filter((id) => livros[id].genero === genero).length;
  return livros.map((livro) => comprasNoGenero(livro.genero) * 1000 + vendas[livro.id]);
}

// Ordena da maior para a menor nota, sem os livros que o leitor já comprou.
export function recomendar(notas, comprados, quantos = QUANTOS_PRIMEIROS) {
  return Array.from(notas, (nota, id) => ({ id, nota }))
    .filter(({ id }) => !comprados.includes(id))
    .sort((a, b) => b.nota - a.nota || a.id - b.id)
    .slice(0, quantos);
}

// Parte dos leitores em que a compra escondida aparece entre as primeiras recomendações.
export function taxaDeAcerto(leitores, escondidas, darNotas) {
  const acertos = leitores.filter((leitor, i) =>
    recomendar(darNotas(leitor), leitor.compras).some(({ id }) => id === escondidas[i]),
  );
  return acertos.length / leitores.length;
}

// Chance de acertar sorteando entre os livros que cada leitor ainda não tem.
export function acertoAoAcaso(leitores, totalDeLivros) {
  const soma = leitores.reduce((total, { compras }) => total + QUANTOS_PRIMEIROS / (totalDeLivros - compras.length), 0);
  return soma / leitores.length;
}
