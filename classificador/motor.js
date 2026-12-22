// O tfjs-node usa o binário nativo do TensorFlow. Costuma compensar em rede grande, mas não instala em todo
// lugar. O tfjs é JavaScript puro, roda em qualquer Node e basta para a rede pequena daqui.
export async function carregarMotor() {
  try {
    const { default: tf } = await import('@tensorflow/tfjs-node');
    // Instalar não basta: no Node 23 em diante o pacote carrega e só quebra na primeira conta.
    tf.tensor([1, 2]).add(1).dataSync();
    return { tf, nome: 'tfjs-node (binário nativo)' };
  } catch (erro) {
    const tf = await import('@tensorflow/tfjs');
    tf.enableProdMode();
    // Se o tfjs-node chegou a carregar, ele se registrou como padrão. É preciso trocar à mão.
    await tf.setBackend('cpu');
    const motivo = erro.code === 'ERR_MODULE_NOT_FOUND' ? 'tfjs-node não está instalado' : `tfjs-node falhou: ${erro.message}`;
    return { tf, nome: 'tfjs (JavaScript puro)', motivo };
  }
}
