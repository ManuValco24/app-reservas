export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const ENTRE_SEMANA = [0, 1, 2, 3, 4];
export const FIN_DE_SEMANA = [5, 6];

/** 0 = lunes … 6 = domingo, de una fecha AAAA-MM-DD. */
export function diaSemana(fecha: string) {
  return (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function parseDias(s: string) {
  return s.split(',').filter((x) => x !== '').map(Number).filter((n) => n >= 0 && n <= 6);
}

export function fechaBonita(fecha: string) {
  return fecha.split('-').reverse().join('/');
}
