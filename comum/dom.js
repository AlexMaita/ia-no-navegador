// Atalho para criar elementos. Texto entra sempre como texto, nunca como HTML.
export function criar(tag, propriedades = {}, ...filhos) {
  const elemento = Object.assign(document.createElement(tag), propriedades);
  elemento.append(...filhos);
  return elemento;
}
