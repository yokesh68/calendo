import { useCallback, useEffect, useState } from 'react';

import {
  createPersonalEvent,
  type CreateEventInput,
} from '../database/repositories/eventRepository';
import {
  createTask,
  toggleTaskCompleted,
  type CreateTaskInput,
} from '../database/repositories/taskRepository';
import { loadDashboardSnapshot } from '../services/dashboard/dashboardService';
import type { DashboardSnapshot } from '../types/calendar';
import { useAuth } from './useAuth';
import { useDatabase } from './useDatabase';

export function useDashboardData(referenceDate?: Date) {
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile } = useAuth();

  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const next = await loadDashboardSnapshot(db, profile, referenceDate ?? new Date());
      setSnapshot(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, profile, referenceDate]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void refresh();
    }
  }, [db, isReady, dbError, refresh]);

  const addQuickEvent = useCallback(
    async (input: Omit<CreateEventInput, 'userId'>) => {
      if (!db) throw new Error('Database not ready');
      await createPersonalEvent(db, { ...input, userId: profile.id });
      await refresh();
    },
    [db, profile.id, refresh],
  );

  const addQuickTask = useCallback(
    async (input: Omit<CreateTaskInput, 'userId'>) => {
      if (!db) throw new Error('Database not ready');
      await createTask(db, { ...input, userId: profile.id });
      await refresh();
    },
    [db, profile.id, refresh],
  );

  const toggleTask = useCallback(
    async (taskId: string, nextCompleted: boolean) => {
      if (!db) throw new Error('Database not ready');
      await toggleTaskCompleted(db, taskId, nextCompleted);
      await refresh();
    },
    [db, refresh],
  );

  return {
    snapshot,
    loading,
    error,
    refresh,
    retry: () => {
      if (dbError) retryDb();
      else void refresh();
    },
    addQuickEvent,
    addQuickTask,
    toggleTask,
  };
}
