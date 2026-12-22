// Respostas escritas à mão para mostrar a página sem o modelo. A tela rotula todas elas assim.
export const EXEMPLOS = [
  {
    pergunta: 'Indique um livro para quem gosta de mistério e lê pouco.',
    resposta:
      'Comece por um policial curto, de até 200 páginas, com um caso só e poucos personagens. "Morte no Bonde" serve: a investigação se passa em uma única noite.',
  },
  {
    pergunta: 'Escreva um cartaz para a feira de livros usados.',
    resposta: 'Feira de livros usados\nSábado, das 9h às 17h, na calçada da livraria\nTraga três livros e leve um. Romances a partir de R$ 10.',
  },
  {
    pergunta: 'Traduza para o inglês: "Seu pedido chega na sexta-feira."',
    resposta: 'Your order arrives on Friday.',
  },
];

const SEM_EXEMPLO =
  'Não há exemplo pronto para esta pergunta, e sem o modelo a página não consegue responder. Use uma das perguntas sugeridas ou veja acima o que falta no seu navegador.';

const INTERVALO = 45;

// Entrega palavra por palavra, no mesmo formato da resposta em fluxo do modelo.
export async function* responderComExemplo(pergunta, sinal, intervalo = INTERVALO) {
  const { resposta } = EXEMPLOS.find((exemplo) => exemplo.pergunta === pergunta) ?? { resposta: SEM_EXEMPLO };
  for (const palavra of resposta.split(/(?<=\s)/)) {
    await new Promise((resolver) => setTimeout(resolver, intervalo));
    sinal.throwIfAborted();
    yield palavra;
  }
}
