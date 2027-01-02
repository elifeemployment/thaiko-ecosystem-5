import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ClipboardList, FileEdit, Plus, Ruler, Search, Send, ShieldAlert } from "lucide-react";

import { MeasurementEntryDialog } from "@/components/measurements/measurement-entry-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listMeasurementCustomers,
  listMeasurementModels,
  listMeasurements,
} from "@/lib/measurements/store";
import {
  countMeasurementsByStatus,
  filterMeasurements,
  MEASUREMENT_STATUS_LABELS,
  type MeasurementStatus,
  type MeasurementSummaryRow,
  type MeasurementTab,
} from "@/lib/measurements/types";
import { canRecordMeasurements } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/measurements")({
  beforeLoad: ({ context }) => {
    if (!canRecordMeasurements(context.me.roles)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "അളവുകൾ (Measurements) | THAIKO" },
      { name: "description", content: "Measurement dashboard for drafts, submissions, and history." },
      { property: "og:title", content: "അളവുകൾ (Measurements) | THAIKO" },
      {
        property: "og:description",
        content: "Measurement dashboard for drafts, submissions, and history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeasurementsPage,
});

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusBadgeClass(status: MeasurementStatus): string {
  switch (status) {
    case "approved":
      return "bg-primary/15 text-primary";
    case "submitted":
      return "bg-accent text-accent-foreground";
    case "draft":
    default:
      return "bg-muted text-muted-foreground";
  }
}

function MeasurementsPage() {
  const { me } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const allowed = canRecordMeasurements(me.roles);

  const [tab, setTab] = useState<MeasurementTab>("draft");
  const [search, setSearch] = useState("");
  const [modelId, setModelId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MeasurementSummaryRow | null>(null);

  const measurementsQuery = useQuery({
    queryKey: ["customer_measurements"],
    queryFn: listMeasurements,
    enabled: allowed,
  });

  const modelsQuery = useQuery({
    queryKey: ["measurement_models"],
    queryFn: listMeasurementModels,
    enabled: allowed,
  });

  const customersQuery = useQuery({
    queryKey: ["measurement_customers"],
    queryFn: listMeasurementCustomers,
    enabled: allowed,
  });

  const allRows = measurementsQuery.data ?? [];
  const measurementModels = modelsQuery.data ?? [];
  const modelFilterOptions = useMemo(
    () =>
      measurementModels.filter(
        (model) => model.isPublished || allRows.some((row) => row.model_id === model.id),
      ),
    [allRows, measurementModels],
  );
  const counts = useMemo(() => countMeasurementsByStatus(allRows), [allRows]);
  const filteredRows = useMemo(
    () => filterMeasurements(allRows, { tab, search, modelId }),
    [allRows, tab, search, modelId],
  );

  function openNewEntry() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openRowEntry(row: MeasurementSummaryRow) {
    setEditing(row);
    setDialogOpen(true);
  }

  function handleSaved() {
    void queryClient.invalidateQueries({ queryKey: ["customer_measurements"] });
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="flex items-start gap-3 rounded-xl border bg-card p-6 text-card-foreground">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <h1 className="text-lg font-semibold">
              അനുമതിയില്ല (Access Denied)
            </h1>
                           <p className="mt-1 text-sm text-muted-foreground">
            ഈ പേജ് അഡ്മിൻ, സൂപ്പർ അഡ്മിൻ, മെഷർമെന്റ് എക്സ്പെർട്ട് എന്നിവർക്കാണ്. (This page is
            available to Admin, Super Admin, and Measurement Expert roles.)
          </p>


          </div>
        </div>
         

      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Ruler className="size-6 text-primary" />
            <span>അളവുകൾ (Measurements)</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ഡ്രാഫ്റ്റ്, സമർപ്പിച്ച അളവുകൾ, ചരിത്രം എന്നിവ കാണുക (View draft, submitted, and
            historical measurements).
          </p>
        </div>

       <Button type="button" onClick={openNewEntry}>

          <Plus className="mr-2 size-4" />
          പുതിയ അളവ് ചേർക്കുക (New Measurement Entry)
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>ഡ്രാഫ്റ്റ് (Draft Measurements)</span>
            <FileEdit className="size-4" />
          </div>
          <p className="mt-2 text-3xl font-bold">{counts.draft}</p>
        </div>

        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>സമർപ്പിച്ചത് (Submitted Measurements)</span>
            <Send className="size-4" />
          </div>
          <p className="mt-2 text-3xl font-bold">{counts.submitted}</p>
        </div>

        <div className="rounded-xl border bg-card p-4 text-card-foreground">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>ആകെ ചരിത്രം (Total History)</span>
            <ClipboardList className="size-4" />
          </div>
          <p className="mt-2 text-3xl font-bold">{counts.total}</p>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="space-y-4 rounded-xl border bg-card p-4 text-card-foreground">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Measurement status tabs">
          {(
            [
              { id: "draft", label: `ഡ്രാഫ്റ്റ് (Draft) · ${counts.draft}` },
              { id: "submitted", label: `സമർപ്പിച്ചത് (Submitted) · ${counts.submitted}` },
              { id: "all", label: `എല്ലാം (All History) · ${counts.total}` },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              variant={tab === item.id ? "default" : "outline"}
              size="sm"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="measurement-search">
              ഉപഭോക്താവിനെ തിരയുക (Customer Search)
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="measurement-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="പേര് അല്ലെങ്കിൽ ഫോൺ (Name or phone)"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="measurement-model-filter">
              മോഡൽ ഫിൽട്ടർ (Model Filter)
            </Label>
            <select
              id="measurement-model-filter"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="">എല്ലാ മോഡലുകളും (All Models)</option>
              {modelFilterOptions.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.code}) · v{model.published_version}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* History List / Table */}
      <div className="overflow-hidden rounded-xl border bg-card text-card-foreground">
        {measurementsQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            ലോഡ് ചെയ്യുന്നു... (Loading measurements...)
          </div>
          ) : measurementsQuery.isError ? (

          <div className="p-8 text-center text-sm text-destructive">
            അളവുകൾ ലോഡ് ചെയ്യാനായില്ല (Failed to load measurements).
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-medium">അളവുകളൊന്നും കണ്ടെത്തിയില്ല (No measurements found)</p>
                      <p className="mt-1 text-sm text-muted-foreground">
            പുതിയ അളവ് ചേർക്കാൻ മുകളിലെ ബട്ടൺ അമർത്തുക (Click the button above to record a new measurement).
          </p>

          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">ഉപഭോക്താവ് (Customer)</th>
                  <th className="px-4 py-3 font-medium">മോഡൽ (Model)</th>
                  <th className="px-4 py-3 font-medium">യൂണിറ്റ് (Unit)</th>
                  <th className="px-4 py-3 font-medium">നില (Status)</th>
                  <th className="px-4 py-3 font-medium">തീയതി (Measured Date)</th>
                  <th className="px-4 py-3 text-right font-medium">പ്രവൃത്തി (Action)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredRows.map((row) => {
                  const statusLabel: { ml: string; en: string } | undefined =
                    MEASUREMENT_STATUS_LABELS[row.status];
                  return (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="font-medium">{row.customerName}</div>
                        <div className="text-xs text-muted-foreground">{row.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{row.modelName}</div>
                        <div className="text-xs text-muted-foreground">
                          {row.modelCode} · v{row.model_version}
                        </div>
                      </td>
                      <td className="px-4 py-3 uppercase">{row.unit}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(row.status)}`}
                        >
                          {statusLabel ? `${statusLabel.ml} (${statusLabel.en})` : String(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(row.measured_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                                          <Button
                     type="button"
                     variant="outline"
                     size="sm"
                     onClick={() => openRowEntry(row)}
                   >
                     {row.status === "draft" ? "തിരുത്തുക (Edit)" : "കാണുക (View)"}
                   </Button>

                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
         <MeasurementEntryDialog
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      userId={me.id}
      customers={customersQuery.data ?? []}
      models={modelsQuery.data ?? []}
      editing={editing}
      onSaved={handleSaved}
    />
      </div>
    </div>
  );
}
