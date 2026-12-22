// Gerador mulberry32: com a mesma semente, a mesma sequência em qualquer máquina.
// Math.random não aceita semente, e sem semente os números do README não se repetem.
export function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = Math.imul(estado ^ (estado >>> 15), estado | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inteiroEntre(minimo, maximo, sorteio) {
  return minimo + Math.floor(sorteio() * (maximo - minimo + 1));
}

export function escolher(lista, sorteio) {
  return lista[Math.floor(sorteio() * lista.length)];
}

export function escolherComPeso(lista, pesos, sorteio) {
  const total = pesos.reduce((soma, peso) => soma + peso, 0);
  let restante = sorteio() * total;
  for (let i = 0; i < lista.length; i++) {
    restante -= pesos[i];
    if (restante < 0) return lista[i];
  }
  return lista.at(-1);
}

// Fisher-Yates. Devolve uma cópia para não alterar a lista de quem chamou.
export function embaralhar(lista, sorteio) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Box-Muller: transforma dois sorteios uniformes em um valor de curva normal.
export function normal(media, desvio, sorteio) {
  const raio = Math.sqrt(-2 * Math.log(1 - sorteio()));
  return media + desvio * raio * Math.cos(2 * Math.PI * sorteio());
}
