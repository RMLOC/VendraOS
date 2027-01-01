import type { MouseEvent } from 'react';
export function closeOnBackdrop(close: () => void) {
  return (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) close();
  };
}
