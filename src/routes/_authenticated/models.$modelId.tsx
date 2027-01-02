import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";

import { ModelPreview } from "@/components/garments/model-preview";
import { ModelWizard } from "@/components/garments/model-wizard";
import { StatusBadge } from "@/components/garments/status-badge";
import { Button } from "@/components/ui/button";
import { bi } from "@/lib/bilingual";
import {
  canApproveGarmentModels,
  canEditGarmentModel,
  canPublishGarmentModels,
  canViewGarmentModels,
  versionLabel,
} from "@/lib/garment-models";

import { useGarmentModelsState } from "@/lib/garment-store";
import { pageMeta } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/models/$modelId")({
  beforeLoad: ({ context }) => {
    if (!canViewGarmentModels(context.me.roles)) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: pageMeta(
      "മോഡൽ വിവരങ്ങൾ (Garment Model) – THAIKO",
      "View or edit a garment model's design, measurement template and stitching instructions.",
    ),
  }),
  component: EditModelPage,
});

function EditModelPage() {
  const { modelId } = Route.useParams();
  const { me } = Route.useRouteContext();
   const { models, loaded } = useGarmentModelsState();

  if (!loaded) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-2xl border bg-card p-6">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const model = models.find((item) => item.id === modelId);
  const canEdit = model ? canEditGarmentModel(me.roles, model, me.id) : false;
  const isOwner = model ? model.createdBy === me.id : false;

  if (!model || (!canEdit && !isOwner && model.status !== "published")) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-center">
        <p className="text-lg font-semibold text-foreground">ഈ മോഡൽ കണ്ടെത്താനായില്ല</p>
        <p className="text-sm text-muted-foreground">This garment model was not found.</p>
        <Button asChild className="mt-4">
          <Link to="/models">{bi("മോഡലുകളിലേക്ക് മടങ്ങുക", "Back to Garment Models")}</Link>
        </Button>
      </div>
    );
  }

  if (!canEdit) {

  const model = models.find((item) => item.id === modelId);

  if (!model || (!canManage && model.status !== "published")) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-center">
        <p className="text-lg font-semibold text-foreground">ഈ മോഡൽ കണ്ടെത്താനായില്ല</p>
        <p className="text-sm text-muted-foreground">This garment model was not found.</p>
        <Button asChild className="mt-4">
          <Link to="/models">{bi("മോഡലുകളിലേക്ക് മടങ്ങുക", "Back to Garment Models")}</Link>
        </Button>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
          <Button asChild variant="outline" size="icon" className="shrink-0">
            <Link to="/models" aria-label={bi("മോഡലുകളിലേക്ക് മടങ്ങുക", "Back to Garment Models")}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground md:text-3xl">{model.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-mono">{model.code}</span>
              <span>· {versionLabel(model)}</span>
              <StatusBadge status={model.status} />
            </div>
          </div>
        </div>
        <ModelPreview model={model} customerOnly />

        
      </div>
    );
  }

  return (
    <ModelWizard
      key={model.id}
      initial={model}
      isNew={false}
      publisher={me.fullName || me.email}
      canPublish={canPublishGarmentModels(me.roles)}
      canApprove={canApproveGarmentModels(me.roles)}
    />
  );
}
