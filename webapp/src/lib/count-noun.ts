export function nounFor(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

export function countNoun(count: number, singular: string, plural: string): string {
  return `${count} ${nounFor(count, singular, plural)}`;
}
