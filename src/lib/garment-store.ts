// Garment models are synced with the public.garment_models table in Supabase.
// Every read and write goes through this file so screens stay simple.
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { GarmentModel } from "./garment-models";


interface GarmentModelRow {
  id: string;
  code: string;
  category: string;
  status: string;
  name: string;
  data: GarmentModel;
  published_version: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

type StoreSnapshot = { models: GarmentModel[]; loaded: boolean };

const EMPTY_SNAPSHOT: StoreSnapshot = { models: [], loaded: false };

function table() {
  return (supabase as unknown as {
    from: (name: "garment_models") => ReturnType<typeof supabase.from>;
  }).from("garment_models");
}

let snapshot: StoreSnapshot = EMPTY_SNAPSHOT;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: StoreSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function toRow(model: GarmentModel, ownerId?: string | null) {
  const row: {
    id: string;
    code: string;
    category: string;
    status: string;
    name: string;
    data: NonNullable<Json>;
    published_version: number;
    created_by?: string;
  } = {
    id: model.id,
    code: model.code,
    category: model.category,
    status: model.status,
    name: model.name,
    data: model as unknown as NonNullable<Json>,
    published_version: model.publishedVersion,
  };
  const createdBy = model.createdBy ?? ownerId;
  if (createdBy) row.created_by = createdBy;
  return row;
}



export function refreshGarmentModels(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (loading) return loading;

  loading = (async () => {
    const { data, error } = await table()
      .select("id, code, category, status, name, data, published_version, created_by, created_at, updated_at")
      .order("updated_at", { ascending: false });

    loading = null;
    if (error) {
      toast.error("മോഡലുകൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല (Could not load garment models)");
      emit({ ...snapshot, loaded: true });
      return;
    }
       const rows = (data ?? []) as unknown as GarmentModelRow[];
      emit({
      models: rows.map((row) => ({
        ...row.data,
        createdBy: row.created_by ?? row.data.createdBy ?? null,
      })),
      loaded: true,
    });
  })();

  return loading;
}


export function resetGarmentModels(): void {
  loading = null;
  emit(EMPTY_SNAPSHOT);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readSnapshot(): StoreSnapshot {
  return snapshot;
}

export function useGarmentModelsState(): StoreSnapshot {
  useEffect(() => {
    if (!snapshot.loaded) void refreshGarmentModels();
  }, []);
  return useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_SNAPSHOT);
}

export function useGarmentModels(): GarmentModel[] {
  return useGarmentModelsState().models;
}

export function getGarmentModels(): GarmentModel[] {
  return snapshot.models;
}

export async function upsertGarmentModel(model: GarmentModel): Promise<boolean> {
  let ownerId = model.createdBy ?? null;
  if (!ownerId) {
    const { data: userData } = await supabase.auth.getUser();
    ownerId = userData.user?.id ?? null;
  }
  const modelWithOwner: GarmentModel = ownerId ? { ...model, createdBy: ownerId } : model;

  const { error } = await table().upsert(toRow(modelWithOwner, ownerId) as never, {
    onConflict: "id",
  });
  if (error) {
    console.error("[upsertGarmentModel]", error.message);
    return false;
  }
  const exists = snapshot.models.some((item) => item.id === modelWithOwner.id);
  const nextModels = exists
    ? snapshot.models.map((item) => (item.id === modelWithOwner.id ? modelWithOwner : item))
    : [modelWithOwner, ...snapshot.models];

  emit({ models: nextModels, loaded: true });
  return true;
}

export async function deleteGarmentModel(id: string): Promise<boolean> {
  const { error } = await table().delete().eq("id", id);
  if (error) {
    console.error("[deleteGarmentModel]", error.message);
    return false;
  }
  emit({
    models: snapshot.models.filter((item) => item.id !== id),
    loaded: snapshot.loaded,
  });
  return true;
}
