import { cents } from './saleMath';
export function cashBalance(opening: number, entries: {type: string; amount: number}[]): number {
  return (cents(opening) + entries.reduce((sum, entry) => {
    if (entry.type === 'sale' || entry.type === 'deposit') return sum + cents(entry.amount);
    if (entry.type === 'withdrawal') return sum - cents(entry.amount);
    return sum;
  }, 0)) / 100;
}
