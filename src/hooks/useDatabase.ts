import { useEffect, useState } from 'react';
import { db } from '../lib/db';

export const useDatabase = () => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initDB = async () => {
      try {
        // Ping the database
        await db.productCount();
        setReady(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      }
    };

    initDB();
  }, []);

  return { ready, error, db };
};

// Add a helper method to the database if needed
declare module 'dexie' {
  export interface Dexie {
    productCount(): Promise<number>;
  }
}

export default useDatabase;