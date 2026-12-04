/** Arredonda para evitar resíduos de ponto flutuante (ex.: 10 - 2.3 = 7.699999...). */
export function arredondar(valor: number, casas = 3): number {
  const fator = 10 ** casas;
  return Math.round((valor + Number.EPSILON) * fator) / fator;
}
