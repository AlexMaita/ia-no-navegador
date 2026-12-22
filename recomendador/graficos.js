// tfvis vem do <script> da página: o pacote só publica o formato UMD.
const { tfvis } = window;

const SERIES = ['treino', 'validação'];
const CORES = ['#17594a', '#b4472f'];
const tresCasas = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

function desenhar(figura, historico, campos) {
  const area = figura.querySelector('.grafico');
  const valores = campos.map((campo) => historico.map((medidas, x) => ({ x, y: medidas[campo] })));
  figura.querySelector('output').textContent = campos
    .map((campo, i) => `${SERIES[i]} ${tresCasas.format(historico.at(-1)[campo])}`)
    .join(', ');
  return tfvis.render.linechart(area, { values: valores, series: SERIES }, {
    xLabel: '',
    yLabel: '',
    width: area.clientWidth,
    height: 200,
    zoomToFit: true,
    seriesColors: CORES,
  });
}

export function desenharGraficos(historico) {
  desenhar(document.querySelector('#perda'), historico, ['perda', 'perdaValidacao']);
  desenhar(document.querySelector('#acuracia'), historico, ['acuracia', 'acuraciaValidacao']);
}
