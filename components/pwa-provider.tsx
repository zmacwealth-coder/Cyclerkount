"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  createCycleLogAction,
  deleteCycleLogAction,
  quickLogPeriodAction,
  updateCycleLogAction,
} from "@/actions/cycle";
import { deleteDailyNote, upsertDailyNote } from "@/actions/notes";
import {
  appendOfflineQueue,
  readOfflineQueue,
  writeOfflineQueue,
  type OfflineMutation,
} from "@/lib/offline-queue";

interface PwaContextValue {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncMessage: string | null;
  enqueueMutation: (mutation: OfflineMutation) => void;
  syncPendingNow: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue | undefined>(undefined);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    setPendingCount(readOfflineQueue().length);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const enqueueMutation = useCallback((mutation: OfflineMutation) => {
    const updated = appendOfflineQueue(mutation);
    setPendingCount(updated.length);
    setLastSyncMessage("Saved to offline queue.");
  }, []);

  const syncPendingNow = useCallback(async () => {
    if (!navigator.onLine) {
      setLastSyncMessage("Still offline. Connect to sync.");
      return;
    }

    const queue = readOfflineQueue();
    if (queue.length === 0) {
      setPendingCount(0);
      setLastSyncMessage("All data is up to date.");
      return;
    }

    setIsSyncing(true);
    const remaining: OfflineMutation[] = [];
    let syncedCount = 0;

    for (const item of queue) {
      try {
        if (item.type === "CREATE_LOG") {
          const res = await createCycleLogAction(item.payload);
          if (res.success) syncedCount++;
          else remaining.push(item);
        } else if (item.type === "UPDATE_LOG") {
          const res = await updateCycleLogAction(item.targetId, item.payload);
          if (res.success) syncedCount++;
          else remaining.push(item);
        } else if (item.type === "DELETE_LOG") {
          const res = await deleteCycleLogAction(item.targetId);
          if (res.success) syncedCount++;
          else remaining.push(item);
        } else if (item.type === "QUICK_LOG") {
          const res = await quickLogPeriodAction();
          if (res.success) syncedCount++;
          else remaining.push(item);
        } else if (item.type === "UPSERT_NOTE") {
          const res = await upsertDailyNote(
            item.payload.date,
            item.payload.category,
            item.payload.content
          );
          if (res.success) syncedCount++;
          else remaining.push(item);
        } else if (item.type === "DELETE_NOTE") {
          const res = await deleteDailyNote(item.date);
          if (res.success) syncedCount++;
          else remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }

    writeOfflineQueue(remaining);
    setPendingCount(remaining.length);
    setIsSyncing(false);
    setLastSyncMessage(
      remaining.length === 0
        ? `Synced ${syncedCount} offline ${syncedCount === 1 ? "change" : "changes"}.`
        : `Synced ${syncedCount}; ${remaining.length} still pending.`
    );
    router.refresh();
  }, [router]);

  return (
    <PwaContext.Provider
      value={{
        isOnline,
        pendingCount,
        isSyncing,
        lastSyncMessage,
        enqueueMutation,
        syncPendingNow,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwaSync() {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwaSync must be used within PwaProvider");
  }
  return ctx;
}
