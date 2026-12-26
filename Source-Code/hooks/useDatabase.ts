import { useContext } from 'react';

import { DatabaseContext, type DatabaseContextValue } from '../contexts/DatabaseContext';

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) {
    return {
      db: null,
      isReady: false,
      error: 'DatabaseProvider is not mounted.',
      retry: () => undefined,
    };
  }
  return ctx;
}
