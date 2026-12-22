import { medirLimites } from './codificacao.js';
import { gerarLeitores, PERFIS, separar } from './dados.js';
import { carregarMotor } from './motor.js';
import { classificar, EPOCAS, maisProvavel, treinar } from './rede.js';

const SEMENTE = 2026;
const porcento = (valor) => `${(valor * 100).toFixed(1)}%`;

const { tf, nome, motivo } = await carregarMotor();
console.log(`Motor: ${nome}${motivo ? ` (${motivo})` : ''}`);

const { treino, teste } = separar(gerarLeitores(SEMENTE));
const limites = medirLimites(treino);
console.log(`Leitores: ${treino.length} para treinar, ${teste.length} para avaliar\n`);

const inicio = performance.now();
const rede = await treinar(tf, treino, limites, SEMENTE, ({ epoca, perda, acuracia }) => {
  if (epoca === 1 || epoca % 15 === 0) {
    console.log(`Época ${String(epoca).padStart(2)} de ${EPOCAS}   perda ${perda.toFixed(3)}   acurácia no treino ${porcento(acuracia)}`);
  }
});
console.log(`Treino em ${((performance.now() - inicio) / 1000).toFixed(1)} s\n`);

const previstos = classificar(tf, rede, teste, limites).map(maisProvavel);
const quantos = (condicao) => teste.filter(condicao).length;
const acertos = quantos(({ perfil }, i) => perfil === previstos[i]);
const maisComum = Math.max(...PERFIS.map((perfil) => quantos((leitor) => leitor.perfil === perfil)));

console.log('Nos leitores que ficaram fora do treino:');
console.log(`  a rede acerta                          ${porcento(acertos / teste.length)}`);
console.log(`  responder sempre o perfil mais comum   ${porcento(maisComum / teste.length)}\n`);

console.log('Linha: perfil verdadeiro. Coluna: resposta da rede.');
console.table(
  Object.fromEntries(
    PERFIS.map((real) => [
      real,
      Object.fromEntries(PERFIS.map((previsto) => [previsto, quantos(({ perfil }, i) => perfil === real && previstos[i] === previsto)])),
    ]),
  ),
);

const novos = [
  { nome: 'Joel', idade: 24, livrosPorAno: 3, genero: 'quadrinhos', formato: 'áudio' },
  { nome: 'Márcia', idade: 45, livrosPorAno: 15, genero: 'ficção', formato: 'digital' },
  { nome: 'Otília', idade: 63, livrosPorAno: 28, genero: 'poesia', formato: 'impresso' },
];
console.log('\nTrês leitores novos:');
classificar(tf, rede, novos, limites).forEach((chances, i) => {
  const { nome: leitor, idade, livrosPorAno, genero, formato } = novos[i];
  console.log(`\n${leitor}, ${idade} anos, ${livrosPorAno} livros por ano, ${genero}, ${formato}`);
  for (const { perfil, chance } of chances) {
    console.log(`  ${perfil.padEnd(10)} ${porcento(chance).padStart(6)}  ${'█'.repeat(Math.round(chance * 30))}`);
  }
});
