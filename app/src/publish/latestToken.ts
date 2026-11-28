/** Token de vigencia: solo el ultimo `next()` sigue siendo vigente (descarta resultados async obsoletos). */
export function createLatestToken() {
  let current = 0
  return {
    next: () => ++current,
    isCurrent: (token: number) => token === current,
  }
}
