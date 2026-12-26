import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { initializeDatabase, type DatabaseAdapter } from '../database/sqliteClient';

export interface DatabaseContextValue {
  db: DatabaseAdapter | null;
  isReady: boolean;
  error: string | null;
  retry: () => void;
}

export const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export interface DatabaseProviderProps {
  children: React.ReactNode;
  adapter?: DatabaseAdapter;
}

export function DatabaseProvider({ children, adapter }: DatabaseProviderProps) {
  const [db, setDb] = useState<DatabaseAdapter | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setIsReady(false);
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const initialized = await initializeDatabase(adapter);
        if (!mounted) return;
        setDb(initialized);
        setIsReady(true);
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to initialize offline database.');
        setIsReady(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [adapter, attempt]);

  const value = useMemo<DatabaseContextValue>(
    () => ({ db, isReady, error, retry }),
    [db, isReady, error, retry],
  );

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>;
}
