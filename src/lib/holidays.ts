// Feriados nacionais fixos (mês 1-12 e dia) mais o feriado estadual de SP (9 de julho).
// Feriados móveis que caem em segunda não existem na lista nacional
// (Carnaval é ponto facultativo; Sexta Santa e Corpus Christi não caem em segunda).
const FIXED_HOLIDAYS: ReadonlyArray<readonly [number, number]> = [
  [1, 1], // Confraternização Universal
  [4, 21], // Tiradentes
  [5, 1], // Dia do Trabalho
  [7, 9], // Revolução Constitucionalista (SP)
  [9, 7], // Independência
  [10, 12], // Nossa Senhora Aparecida
  [11, 2], // Finados
  [11, 15], // Proclamação da República
  [11, 20], // Consciência Negra
  [12, 25], // Natal
];

// Recebe "AAAA-MM-DD" e devolve o dia da semana (0=domingo ... 6=sábado),
// sem depender do fuso do servidor.
export function weekdayOf(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isHoliday(isoDate: string): boolean {
  const [, m, d] = isoDate.split("-").map(Number);
  return FIXED_HOLIDAYS.some(([hm, hd]) => hm === m && hd === d);
}

// Segunda-feira só abre se for feriado. Os demais dias seguem abertos.
export function isReservableDate(isoDate: string): boolean {
  if (weekdayOf(isoDate) !== 1) return true;
  return isHoliday(isoDate);
}
