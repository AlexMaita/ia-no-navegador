import { FORMATOS, GENEROS, PERFIS } from './dados.js';

// One-hot: cada opção ganha a sua posição. Um número único (0, 1, 2) sugeriria uma ordem que não existe.
export function umDeN(valor, opcoes) {
  if (!opcoes.includes(valor)) throw new Error(`Valor desconhecido: "${valor}". Use um destes: ${opcoes.join(', ')}.`);
  return opcoes.map((opcao) => (opcao === valor ? 1 : 0));
}

// Os limites saem só do treino. Medir também no teste daria à rede informação que ela não deveria ter.
export function medirLimites(leitores) {
  const limites = (campo) => {
    const valores = leitores.map((leitor) => leitor[campo]);
    return { minimo: Math.min(...valores), maximo: Math.max(...valores) };
  };
  return { idade: limites('idade'), livrosPorAno: limites('livrosPorAno') };
}

export const normalizar = (valor, { minimo, maximo }) => (valor - minimo) / (maximo - minimo);

export function codificarLeitor({ idade, livrosPorAno, genero, formato }, limites) {
  if (!Number.isFinite(idade) || !Number.isFinite(livrosPorAno)) {
    throw new Error('Informe idade e livrosPorAno como números.');
  }
  return [
    normalizar(idade, limites.idade),
    normalizar(livrosPorAno, limites.livrosPorAno),
    ...umDeN(genero, GENEROS),
    ...umDeN(formato, FORMATOS),
  ];
}

export const codificarPerfil = ({ perfil }) => umDeN(perfil, PERFIS);
