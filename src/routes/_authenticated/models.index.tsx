import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Check, Copy, Eye, LayoutGrid, List, Pencil, Plus, Search, Trash2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ModelPreview } from "@/components/garments/model-preview";
import { formatDate } from "@/components/garments/preview-publish-step";
import { StatusBadge } from "@/components/garments/status-badge";
import { PageHeader } from "@/components/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { bi } from "@/lib/bilingual";
import {
  canApproveGarmentModels,
  canCreateGarmentModels,
  canEditGarmentModel,
  canManageGarmentModels,
  canViewGarmentModels,
  CATEGORIES,

  categoryOf,
  duplicateModel,
   normalizeModelPricing,
  publishModel,
  saveAsDraft,
  STATUSES,
  versionLabel,
  type GarmentModel,
} from "@/lib/garment-models";

import { deleteGarmentModel, upsertGarmentModel, useGarmentModels } from "@/lib/garment-store";
import { sampleModels } from "@/lib/garment-sample-data";
import { pageMeta } from "@/lib/head";
import { cn } from "@/lib/utils";

type LibrarySearch = { q?: string; category?: string; status?: string; view?: "list" };

export const Route = createFileRoute("/_authenticated/models/")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch => {
    const result: LibrarySearch = {};
    const q = search["q"];
    const category = search["category"];
    const status = search["status"];
    if (typeof q === "string" && q) result.q = q;
    if (typeof category === "string" && category) result.category = category;
    if (typeof status === "string" && status) result.status = status;
    if (search["view"] === "list") result.view = "list";
    return result;
  },
   beforeLoad: ({ context }) => {
    if (!canViewGarmentModels(context.me.roles)) throw redirect({ to: "/dashboard" });
  },

  head: () => ({
    meta: pageMeta(
      "വസ്ത്ര മോഡലുകൾ (Garment Models) – THAIKO",
      "Garment model library: search, filter, create, edit, duplicate and publish stitching models.",
    ),
  }),
  component: ModelLibraryPage,
});

const ALL = "all";

function ModelLibraryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { me } = Route.useRouteContext();
   const canManage = canManageGarmentModels(me.roles);
  const canApprove = canApproveGarmentModels(me.roles);
    const canCreate = canCreateGarmentModels(me.roles);

  const models = useGarmentModels();
  const [categoryOptions, setCategoryOptions] = useState<{ id: string; en: string; ml: string }[]>(
    CATEGORIES.map((item) => ({ id: item.id, en: item.en, ml: item.ml })),
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from("garment_categories")
        .select("id, name_en, name_ml")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name_en", { ascending: true });
      if (!active || error || !data || data.length === 0) return;
      setCategoryOptions(data.map((item) => ({ id: item.id, en: item.name_en, ml: item.name_ml })));
    })();
    return () => {
      active = false;
    };
  }, []);

  const accessible = canManage
    ? models
    : models.filter((model) => model.status === "published" || model.createdBy === me.id);

  const missingSamples = canManage
    ? sampleModels().filter(
        (sample) => !models.some((model) => model.id === sample.id || model.code === sample.code),
      )
    : [];
  const [text, setText] = useState(search.q ?? "");
  const [viewing, setViewing] = useState<GarmentModel | null>(null);
  const [deleting, setDeleting] = useState<GarmentModel | null>(null);
  const [returning, setReturning] = useState<GarmentModel | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnBusy, setReturnBusy] = useState(false);

  const category = search.category ?? "";
   const status = canCreate ? (search.status ?? "") : "";

  const listView = search.view === "list";

  function apply(next: { q: string; category: string; status: string; list: boolean }) {
    const result: LibrarySearch = {};
    if (next.q) result.q = next.q;
    if (next.category) result.category = next.category;
    if (next.status) result.status = next.status;
    if (next.list) result.view = "list";
    void navigate({ to: ".", replace: true, search: result });
  }
  const currentFilters = { q: text.trim(), category, status, list: listView };

  const needle = (search.q ?? "").trim().toLowerCase();
  const visible = accessible.filter((model) => {
    if (category && model.category !== category) return false;
    if (status && model.status !== status) return false;
    if (!needle) return true;
    const info = categoryOf(model.category);
    return [model.name, model.code, info.en, info.ml].some((value) =>
      value.toLowerCase().includes(needle),
    );
  });

   async function handleDuplicate(model: GarmentModel) {
       const copy = {
      ...duplicateModel(
        model,
        models.map((item) => item.code),
        new Date().toISOString(),
        () => crypto.randomUUID(),
      ),
      createdBy: me.id,
    };

    if (await upsertGarmentModel(copy)) {
      toast.success(bi("പകർപ്പ് ഡ്രാഫ്റ്റായി ചേർത്തു", `Copy added as draft ${copy.code}`));
    } else {
      toast.error(
        bi(
          "പകർപ്പ് ഉണ്ടാക്കാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക",
          "Could not duplicate the model. Please try again",
        ),
      );
    }
  }

  async function handleApprove(model: GarmentModel) {
    try {
      const approved = publishModel(
        model,
        new Date().toISOString(),
        me.fullName || me.email,
        "Approved and published",
      );
      if (await upsertGarmentModel(approved)) {
        toast.success(bi("അനുമതി നൽകി പ്രസിദ്ധീകരിച്ചു", "Approved and published"));
      } else {
        toast.error(bi("അനുമതി നൽകാൻ കഴിഞ്ഞില്ല", "Could not approve this model"));
      }
    } catch {
      toast.error(bi("മോഡൽ പൂർത്തിയായിട്ടില്ല", "This model is incomplete and cannot be approved"));
    }
  }

  async function handleReturn() {
    if (!returning || returnBusy) return;
    setReturnBusy(true);
    try {
      const saved = await upsertGarmentModel(
        saveAsDraft(returning, new Date().toISOString(), returnReason),
      );
      if (!saved) {
        toast.error(bi("ഡ്രാഫ്റ്റിലേക്ക് മടക്കാൻ കഴിഞ്ഞില്ല", "Could not return model to draft"));
        return;
      }
      toast.success(bi("ഡ്രാഫ്റ്റിലേക്ക് മടക്കി", "Returned to draft"));
      setReturning(null);
      setReturnReason("");
    } catch {
      toast.error(bi("ഡ്രാഫ്റ്റിലേക്ക് മടക്കാൻ കഴിഞ്ഞില്ല", "Could not return model to draft"));
    } finally {
      setReturnBusy(false);
    }
  }

  async function handleAddSamples() {
    const results = await Promise.all(missingSamples.map((sample) => upsertGarmentModel(sample)));
    if (results.every(Boolean)) {
      toast.success(bi("സാമ്പിൾ മോഡലുകൾ ചേർത്തു", "Sample models added"));
    } else {
      toast.error(bi("ചില സാമ്പിളുകൾ ചേർക്കാൻ കഴിഞ്ഞില്ല", "Could not add all sample models"));
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    if (await deleteGarmentModel(deleting.id)) {
      toast.success(bi("മോഡൽ നീക്കി", "Model deleted"));
    } else {
      toast.error(bi("നീക്കാനായില്ല", "Could not delete"));
    }
    setDeleting(null);
  }


  return (
    <>
           <PageHeader
        title="വസ്ത്ര മോഡലുകൾ"
        subtitle={`Garment Model Library · ${accessible.length} models`}
               {...(canCreate
          ? {
              action: (
                <Button asChild size="lg">
                  <Link to="/models/new">
                    <Plus className="size-5" /> {bi("പുതിയ മോഡൽ", "New Model")}
                  </Link>
                </Button>
              ),
            }
          : {})}

      />

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto]">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                apply({ ...currentFilters, q: event.target.value.trim() });
              }}
              placeholder="പേര് അല്ലെങ്കിൽ കോഡ് തിരയുക · Search name or code"
              aria-label={bi("മോഡൽ തിരയുക", "Search models")}
              className="h-11 pl-9"
            />
          </div>
          <Select
            value={category || ALL}
            onValueChange={(value) => apply({ ...currentFilters, category: value === ALL ? "" : value })}
          >
            <SelectTrigger className="h-11" aria-label={bi("വിഭാഗം", "Category")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
                           <SelectItem value={ALL}>എല്ലാ വിഭാഗങ്ങളും · All categories</SelectItem>
              {categoryOptions.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.ml} · {item.en}
                </SelectItem>
              ))}


            </SelectContent>
          </Select>
          <div
            role="group"
            aria-label={bi("കാഴ്ച", "View")}
            className="grid grid-cols-2 overflow-hidden rounded-lg border bg-card"
          >
            <button
              type="button"
              aria-pressed={!listView}
              aria-label="Grid view"
              onClick={() => apply({ ...currentFilters, list: false })}
              className={cn(
                "flex h-11 items-center justify-center px-3",
                !listView ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
              )}
            >
              <LayoutGrid className="size-5" />
            </button>
            <button
              type="button"
              aria-pressed={listView}
              aria-label="List view"
              onClick={() => apply({ ...currentFilters, list: true })}
              className={cn(
                "flex h-11 items-center justify-center px-3",
                listView ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
              )}
            >
              <List className="size-5" />
            </button>
          </div>
        </div>

               {canCreate ? (
          <div role="group" aria-label={bi("നില", "Status")} className="flex flex-wrap gap-2">
            {[{ id: "", ml: "എല്ലാം", en: "All" }, ...STATUSES].map((item) => {
              const active = status === item.id;
              return (
                <button
                  key={item.id || ALL}
                  type="button"
                  aria-pressed={active}
                  onClick={() => apply({ ...currentFilters, status: item.id })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground hover:bg-accent",
                  )}
                >
                  {item.ml} · {item.en}
                </button>
              );
            })}
          </div>
        ) : null}

      </div>

      {missingSamples.length > 0 && models.length <= 1 ? (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm text-muted-foreground">
            മനസ്സിലാക്കാൻ സാമ്പിൾ മോഡലുകൾ ചേർക്കാം · Add {missingSamples.length} sample models to see
            how the library works.
          </p>
          <Button type="button" variant="outline" className="shrink-0" onClick={handleAddSamples}>
            <Plus className="size-4" /> {bi("സാമ്പിളുകൾ ചേർക്കുക", "Add sample models")}
          </Button>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed bg-card p-8 text-center">
          <p className="text-lg font-semibold text-foreground">
            {models.length === 0 ? "മോഡലുകൾ ഒന്നും ചേർത്തിട്ടില്ല" : "യോജിക്കുന്ന മോഡലുകൾ ഇല്ല"}
          </p>
          <p className="text-sm text-muted-foreground">
            {models.length === 0 ? "No garment models yet." : "No models match these filters."}
          </p>
        </div>
      ) : (
        <ul
          aria-label="Garment models"
          className={cn("mt-5 grid gap-4", listView ? "grid-cols-1" : "grid-cols-2 lg:grid-cols-3")}
        >
          {visible.map((model, index) => (
            <ModelCard
              key={model.id}
              model={model}
              listView={listView}
              eager={index < 3}
                           canEdit={canEditGarmentModel(me.roles, model, me.id)}
              canDuplicate={canCreate}

              onView={() => setViewing(model)}
              onDuplicate={() => handleDuplicate(model)}
              onDelete={() => setDeleting(model)}
              onApprove={
                canApprove && model.status === "pending_approval" ? () => handleApprove(model) : null
              }
              onReturn={
                canApprove && model.status === "pending_approval"
                  ? () => {
                      setReturnReason("");
                      setReturning(model);
                    }
                  : null
              }
            />
          ))}
        </ul>
      )}

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
            <DialogDescription>
              {viewing ? `${viewing.code} · ${versionLabel(viewing)}` : ""}
            </DialogDescription>
          </DialogHeader>
                   {viewing ? <ModelPreview model={viewing} customerOnly={!canManage} /> : null}

        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{bi("ഈ മോഡൽ നീക്കണോ?", "Delete this model?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} ({deleting?.code}) സ്ഥിരമായി നീക്കപ്പെടും · This model will be removed
              permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{bi("വേണ്ട", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{bi("നീക്കുക", "Delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={returning !== null}
        onOpenChange={(open) => {
          if (!open && !returnBusy) {
            setReturning(null);
            setReturnReason("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{bi("ഡ്രാഫ്റ്റിലേക്ക് മടക്കണോ?", "Return model to draft?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {returning?.name} ({returning?.code}) — വേണമെങ്കിൽ കാരണം രേഖപ്പെടുത്താം · Optionally add a
              note explaining what should be changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            rows={3}
            value={returnReason}
            onChange={(event) => setReturnReason(event.target.value)}
            aria-label={bi("മടക്കാനുള്ള കാരണം", "Return reason")}
            placeholder="കാരണം (Optional reason)"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={returnBusy}>{bi("വേണ്ട", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={returnBusy}
              onClick={(event) => {
                event.preventDefault();
                void handleReturn();
              }}
            >
              {returnBusy ? bi("സേവ് ചെയ്യുന്നു…", "Saving…") : bi("മടക്കുക", "Return")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ModelCard({
  model,
  listView,
  eager,
  canEdit,
  canDuplicate,
  onView,
  onDuplicate,
  onDelete,
  onApprove,
  onReturn,
}: {
  model: GarmentModel;
  listView: boolean;
  eager: boolean;
  canEdit: boolean;
  canDuplicate: boolean;
  onView: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onApprove: (() => void) | null;
  onReturn: (() => void) | null;
}) {

   const category = categoryOf(model.category);
  const label = model.name || "Untitled";
  const pricing = normalizeModelPricing(model.pricing);
  const isPaid = pricing.isPaidModel && pricing.modelPurchaseCharge > 0;
  const chargeText = Number.isInteger(pricing.modelPurchaseCharge)
    ? String(pricing.modelPurchaseCharge)
    : pricing.modelPurchaseCharge.toFixed(2);
  const actionClass =
    "flex h-10 items-center justify-center rounded-lg border bg-background text-foreground transition-colors hover:bg-accent";

  return (
    <li
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-xs",
        listView ? "grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]" : "flex flex-col",
      )}
    >
      <div className={cn("relative overflow-hidden bg-muted", listView ? "h-full min-h-32" : "aspect-[3/4]")}>
        {model.images.main ? (
          <img
            src={model.images.main}
            alt={label}
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover"
          />
        ) : (
          <p className="flex size-full items-center justify-center p-2 text-center text-xs text-muted-foreground">
            ചിത്രം ഇല്ല · No image
          </p>
        )}
        <span
          className={cn(
            "pointer-events-none absolute top-2 left-2 rounded-full font-bold tracking-wide shadow-md ring-1",
            listView ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
            isPaid
              ? "bg-primary text-primary-foreground ring-background/80"
              : "bg-secondary text-secondary-foreground ring-primary/25",
          )}
        >
          {isPaid
            ? `പെയ്ഡ് · Paid ₹${chargeText}`
            : "സൗജന്യം · Free"}
        </span>
      </div>

      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted-foreground">
            {category.ml} · {category.en}
          </p>
          <h2 className="line-clamp-2 font-semibold text-foreground">{label}</h2>
          <p className="text-xs text-muted-foreground">
            {model.code} · {versionLabel(model)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusBadge status={model.status} />
        </div>
        <p className="text-xs text-muted-foreground">
          {model.measurements.length} അളവുകൾ · {formatDate(model.updatedAt)}
        </p>
        {onApprove && onReturn ? (
          <div className="grid gap-1.5 sm:grid-cols-2">
            <Button type="button" size="sm" onClick={onApprove} aria-label={`Approve ${label}`}>
              <Check className="size-4" /> {bi("അനുമതി", "Approve")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onReturn}
              aria-label={`Return ${label} to draft`}
            >
              <Undo2 className="size-4" /> {bi("മടക്കുക", "Return")}
            </Button>
          </div>
        ) : null}
                       {canEdit ? (
          <div className="mt-auto grid grid-cols-4 gap-1.5 pt-1">
            <button type="button" onClick={onView} aria-label={`View ${label}`} className={actionClass}>
              <Eye className="size-4" />
            </button>
            <Link
              to="/models/$modelId"
              params={{ modelId: model.id }}
              aria-label={`Edit ${label}`}
              className={actionClass}
            >
              <Pencil className="size-4" />
            </Link>
            <button
              type="button"
              onClick={onDuplicate}
              aria-label={`Duplicate ${label}`}
              className={actionClass}
            >
              <Copy className="size-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${label}`}
              className={cn(actionClass, "text-destructive")}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ) : (
          <div className={cn("mt-auto grid gap-1.5 pt-1", canDuplicate ? "grid-cols-3" : "grid-cols-2")}>
            <button type="button" onClick={onView} aria-label={`View ${label}`} className={actionClass}>
              <Eye className="size-4" />
            </button>
            {canDuplicate ? (
              <button
                type="button"
                onClick={onDuplicate}
                aria-label={`Duplicate ${label}`}
                className={actionClass}
              >
                <Copy className="size-4" />
              </button>
            ) : null}
            <Link
              to="/models/$modelId"
              params={{ modelId: model.id }}
              aria-label={`Open ${label}`}
              className={actionClass}
            >
              <span className="text-xs font-medium">{bi("തുറക്കുക", "Open")}</span>
            </Link>
          </div>
        )}

      </div>
    </li>
  );
}
