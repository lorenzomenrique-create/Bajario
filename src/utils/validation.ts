export function decimal(value: string, label: string): number | null {
  const input = value.trim().replace(',', '.');
  if (!input) return null;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) throw new Error(`${label}: introduce un número válido.`);
  const number = Number(input);
  if (!Number.isFinite(number)) throw new Error(`${label}: número fuera de rango.`);
  return number;
}
export function coordinate(value: string, axis: 'latitude' | 'longitude'): number {
  const label = axis === 'latitude' ? 'Latitud' : 'Longitud';
  const limit = axis === 'latitude' ? 90 : 180;
  const number = decimal(value, label);
  if (number === null || Math.abs(number) > limit) throw new Error(`${label}: introduce un valor entre −${limit} y ${limit}.`);
  return number;
}
export function magnitude(value: string, label: string, positive = false): number | null {
  const number = decimal(value, label);
  if (number !== null && (positive ? number <= 0 : number < 0)) throw new Error(`${label}: debe ser ${positive ? 'mayor que' : 'igual o mayor que'} cero.`);
  return number;
}
export function direction(value: string): number | null {
  const number = decimal(value, 'Dirección');
  if (number === null) return null;
  if (number < 0 || number > 360) throw new Error('Dirección: introduce grados entre 0 y 360.');
  return number === 360 ? 0 : number;
}
export function angularDistance(a: number, b: number) {
  const delta = ((a - b) % 360 + 360) % 360;
  return Math.min(delta, 360 - delta);
}
export function inDirectionRange(value: number, start: number, end: number) {
  return start <= end ? value >= start && value <= end : value >= start || value <= end;
}
