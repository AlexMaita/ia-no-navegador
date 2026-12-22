module.exports = {
  server: '.',
  port: 4180,
  files: ['index.html', 'estilo.css', 'comum', 'recomendador', 'chrome-ia'],
  // O padrão do browser-sync é aceitar a rede local inteira. Aqui só este computador acessa.
  listen: 'localhost',
  // O padrão também repete cliques e digitação em todas as abas abertas. Na página da IA do
  // Chrome isso copiaria a conversa de uma aba para a outra.
  ghostMode: false,
  ui: false,
  open: false,
  notify: false,
};
