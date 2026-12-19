import type { NoteCategoryValue } from "@/actions/notes";
import type { FlowIntensityValue } from "@/lib/cycle-math";

export type OfflineMutation =
  | {
      id: string;
      type: "CREATE_LOG";
      createdAt: string;
      payload: {
        startDate: string;
        endDate?: string | null;
        flowIntensity: FlowIntensityValue;
        symptoms: string[];
        notes?: string | null;
      };
    }
  | {
      id: string;
      type: "UPDATE_LOG";
      createdAt: string;
      targetId: string;
      payload: {
        startDate: string;
        endDate?: string | null;
        flowIntensity: FlowIntensityValue;
        symptoms: string[];
        notes?: string | null;
      };
    }
  | {
      id: string;
      type: "DELETE_LOG";
      createdAt: string;
      targetId: string;
    }
  | {
      id: string;
      type: "QUICK_LOG";
      createdAt: string;
    }
  | {
      id: string;
      type: "UPSERT_NOTE";
      createdAt: string;
      payload: {
        date: string;
        category: NoteCategoryValue;
        content: string;
      };
    }
  | {
      id: string;
      type: "DELETE_NOTE";
      createdAt: string;
      date: string;
    };

const QUEUE_KEY = "cyclerkount_offline_queue";

export function readOfflineQueue(): OfflineMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeOfflineQueue(items: OfflineMutation[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

export function appendOfflineQueue(
  mutation: OfflineMutation
): OfflineMutation[] {
  const next = [...readOfflineQueue(), mutation];
  writeOfflineQueue(next);
  return next;
}
