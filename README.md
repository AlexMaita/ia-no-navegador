# IA no navegador

Três demonstrações de IA que rodam no computador de quem usa, sem servidor de IA e sem chave: um classificador no terminal, um recomendador de livros que treina no navegador e uma conversa com o modelo embutido do Chrome. O cenário é uma livraria fictícia.

![Treino da rede no navegador e comparação com regras simples](docs/recomendador.png)

![Loja com a estante de um leitor e duas listas de recomendação](docs/loja.png)

A leitora da segunda captura foi escolhida porque a rede acertou a compra escondida dela. Em 64% dos leitores ela erra.

<img src="docs/loja-celular-escuro.png" alt="A mesma loja no celular, com tema escuro" width="260">

## O que tem dentro

| Pasta | O que faz | Onde roda |
|---|---|---|
| `classificador/` | Diz se um leitor é ocasional, regular ou assíduo, com a probabilidade de cada resposta | Node |
| `recomendador/` | Treina uma rede num Web Worker, mostra os gráficos ao vivo e compara o resultado com regras simples | Navegador |
| `chrome-ia/` | Conversa com o Gemini Nano do Chrome, com imagem, áudio e tradução. Sem o modelo, mostra exemplos escritos à mão | Chrome no computador |
| `comum/` | Sorteio com semente fixa e criação de elementos da página | Os três |
| `testes/` | Testes da lógica, no `node --test` | Node |

## Como rodar

Precisa do Node 22 ou mais novo. Os comandos são os mesmos no Windows, no Linux e no macOS.

```bash
npm install
npm run classificador   # demonstração 1, no terminal
npm start               # demonstrações 2 e 3, em http://localhost:4180
npm run avaliar         # repete a avaliação do recomendador com cinco sementes
```

Depois da instalação, as duas primeiras rodam sem internet: o TensorFlow.js vem do `node_modules`, não de CDN.

### Saída do classificador

```text
Motor: tfjs (JavaScript puro) (tfjs-node não está instalado)
Leitores: 420 para treinar, 180 para avaliar

Época  1 de 60   perda 1.088   acurácia no treino 43.6%
Época 15 de 60   perda 0.426   acurácia no treino 81.4%
Época 30 de 60   perda 0.407   acurácia no treino 82.6%
Época 45 de 60   perda 0.400   acurácia no treino 83.1%
Época 60 de 60   perda 0.396   acurácia no treino 83.6%
Treino em 2.3 s

Nos leitores que ficaram fora do treino:
  a rede acerta                          82.2%
  responder sempre o perfil mais comum   52.2%

Linha: perfil verdadeiro. Coluna: resposta da rede.
┌───────────┬───────────┬─────────┬─────────┐
│ (index)   │ ocasional │ regular │ assíduo │
├───────────┼───────────┼─────────┼─────────┤
│ ocasional │ 80        │ 14      │ 0       │
│ regular   │ 8         │ 44      │ 4       │
│ assíduo   │ 0         │ 6       │ 24      │
└───────────┴───────────┴─────────┴─────────┘

Três leitores novos:

Joel, 24 anos, 3 livros por ano, quadrinhos, áudio
  ocasional   98.0%  █████████████████████████████
  regular      2.0%  █
  assíduo      0.0%

Márcia, 45 anos, 15 livros por ano, ficção, digital
  ocasional    0.2%
  regular     51.5%  ███████████████
  assíduo     48.4%  ███████████████

Otília, 63 anos, 28 livros por ano, poesia, impresso
  ocasional    0.0%
  regular      0.2%
  assíduo     99.8%  ██████████████████████████████
```

O binário nativo `@tensorflow/tfjs-node` é opcional. Para usar, no Linux com Node 22: `npm install --no-save @tensorflow/tfjs-node@4.22.0`. Se ele faltar ou falhar, o programa continua com a versão em JavaScript e diz isso na primeira linha.

## Como funciona

```mermaid
flowchart LR
    subgraph Navegador
        P[Página da loja] -->|treinar| W[Web Worker<br/>TensorFlow.js na CPU]
        W -->|perda e acurácia por época| G[Gráficos tfjs-vis]
        P -->|leitor e compras| W
        W -->|chance de cada livro| P
        C[Página da conversa] --> V{Modelo<br/>instalado?}
        V -->|sim| N[Gemini Nano<br/>dentro do Chrome]
        V -->|não| E[Exemplos<br/>escritos à mão]
        C -.->|português e inglês| T[Translator API]
    end
    subgraph Node
        K[classificador] --> M{tfjs-node<br/>funciona?}
        M -->|sim| B[Binário nativo]
        M -->|não| J[tfjs em JavaScript]
    end
```

**Recomendador.** `dados.js` gera 200 leitores e 60 livros a partir de cinco regras de gosto escritas no próprio arquivo. A rede não vê as regras: recebe idade, resumo do histórico e dados do livro, e devolve a chance de compra. A última compra de cada leitor fica fora do treino, e a pergunta é se ela aparece entre as 5 primeiras recomendações.

| Quem recomenda | Semente da página (2026) | Média de 5 sementes |
|---|---|---|
| Sorteio | 10,2% | 10,2% |
| Mais vendidos da loja | 22,5% | 19,8% |
| Mais vendidos do gênero que o leitor mais compra | 34,0% | 29,7% |
| **Rede neural** | **36,0%** | **34,3%** |
| Teto: ordenar pelas próprias regras que geraram os dados | 45,0% | 43,9% |

A rede supera a lista de mais vendidos. Contra uma regra de uma linha, que olha só o gênero mais comprado, ela ganha nas cinco sementes, mas por pouco: 4,6 pontos na média. Numa loja real, a regra simples seria o primeiro passo.

**IA do Chrome.** A página pergunta ao navegador o que existe, sem criar sessão. O download do modelo, de alguns GB, só começa depois de clicar no botão e confirmar. Situação das APIs em dezembro de 2026, conferida na [documentação do Chrome](https://developer.chrome.com/docs/ai/built-in-apis) e no Chrome 159:

| Recurso | Situação em página comum |
|---|---|
| Conversa, imagem e áudio (Prompt API, `LanguageModel`) | Estável desde o Chrome 148, só no computador. Áudio exige placa de vídeo |
| Idiomas da conversa | Inglês, espanhol, francês, alemão e japonês. Português é recusado |
| Temperatura e topK | Só em extensões |
| `samplingMode`, o substituto em níveis | Em teste, com [inscrição no origin trial](https://chromestatus.com/feature/6325545693478912). Lançamento proposto para o Chrome 160 |
| Tradução (`Translator`) | Estável desde o Chrome 138 no computador. Aceita português |
| Requisitos do modelo | 22 GB livres no disco e placa de vídeo com mais de 4 GB, ou 16 GB de RAM e 4 núcleos |

![Página da IA do Chrome em modo de demonstração](docs/chrome-ia.png)

## Decisões técnicas

1. **CPU no worker, em vez de WebGL.** Com uma rede de 16 e 8 neurônios, mandar os dados para a placa de vídeo custa mais que a conta. Numa RTX 4060 Ti, o treino levou de 6 a 7 s na CPU e de 13 a 21 s com WebGL.
2. **O livro avaliado sai do histórico antes de virar entrada.** A alternativa óbvia, usar o histórico inteiro, vaza a resposta: no treino, todo livro comprado já estaria lá. Um teste garante que a entrada é igual com e sem a compra.
3. **Acerto entre os 5 primeiros, em vez de acurácia.** Responder "não compra" para tudo já acerta 81,6% dos pares. A acurácia da rede é 82%, e esse número sozinho não diz nada sobre a recomendação.
4. **Semente fixa em tudo, em vez de `Math.random`.** Dados, pesos iniciais e ordem do treino se repetem, então os números da página, do terminal e deste README são os mesmos.
5. **Conversa em inglês com tradução ao lado, em vez de pedir português ao modelo.** O Chrome recusa português na Prompt API. A Translator API traduz a pergunta e a resposta, e o texto original continua visível.
6. **tfjs-node fora da instalação padrão.** Como dependência comum, ele quebra o `npm install` no Windows com Node 24 e ocupa 685 MB no Linux. Nesta rede pequena ele também foi mais lento: 8 a 10 s contra 3 s, no mesmo contêiner.

## Testes

```bash
npm test
```

São 23 testes, cerca de 12 segundos, sem acesso à rede. Cobrem o sorteio com semente, normalização e one-hot, as regras que geram as compras, o vazamento descrito acima, a métrica e as linhas de base. Dois deles treinam as redes de verdade e falham se elas perderem para a regra mais simples. Na parte do Chrome, uma API falsa confirma que verificar a disponibilidade não cria sessão e que nada é baixado sem permissão.

## Limitações

- **A conversa com o modelo real não foi testada.** No Chrome 159 conferi a detecção, o modo de demonstração e a janela de confirmação. Resposta em fluxo, botão de parar, imagem, áudio e tradução rodaram contra uma API falsa com o mesmo formato, porque o teste real exige baixar o modelo.
- Os leitores são inventados. O resultado mostra que a rede encontra o padrão que as regras puseram nos dados, não que funcionaria numa loja real.
- Com 200 leitores, cada taxa de acerto tem margem de uns 6 pontos para mais ou para menos.
- A "chance estimada" serve para ordenar livros. Ela não foi calibrada como probabilidade.
- `npm audit` aponta 11 alertas altos, todos do `tfjs-vis`, que traz uma versão antiga do Vega e não tem versão corrigida publicada. O risco é abrir gráfico vindo de fora, e aqui só entram números do próprio treino. Para um produto, eu trocaria a biblioteca.
- O tfjs-node foi testado no Linux com Node 22. No Windows com Node 24 ele não instala. Ele também usa uma função que o Node 23 removeu; simulei a falta dela no Node 22, e o programa trocou de motor sozinho.
- Os testes e o servidor rodaram no Windows e no Linux. Não testei no macOS, no Firefox nem no Safari.

## Origem

Projeto de estudo inspirado no material público da UniPDS (Engenharia de Software com IA Aplicada), com tema e código próprios. Feito com ajuda de IA (Claude).

## English summary

Three AI demos that run on the user's own machine, with no AI server and no API key.
The first is a small neural network in Node that classifies readers by habit.
The second is a book recommender that trains in a Web Worker with TensorFlow.js. It is compared with best sellers on held-out purchases: 34.3% hit rate at 5 against 19.8%, averaged over five seeds.
The third is a chat with Chrome's built-in model (Prompt API and Translator API). It checks what the browser supports and never downloads the model without a click.
Without the model, the page shows hand-written examples that are clearly labelled.

## Licença

[MIT](LICENSE)
