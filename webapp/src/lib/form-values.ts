export function textValue(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
}

export function textValues(data: FormData, key: string): string[] {
  return data.getAll(key).filter((value): value is string => typeof value === 'string');
}

export function moodValue(data: FormData, key: string): number | null {
  const value = data.get(key);
  return value === null || value === '' ? null : Number(value);
}
