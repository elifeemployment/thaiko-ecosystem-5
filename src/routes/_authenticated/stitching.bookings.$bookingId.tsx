import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start"; 
import { ArrowLeft, CheckCircle2, Loader2, PackageCheck, RefreshCw, Ruler, Save } from "lucide-react";

import { toast } from "sonner"; 

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { canManageStitching } from "@/lib/roles";
import {
  assignMeasurementExpert,
  assignTailor,
  getStaffStitchingBookingDetail,
  listPanchayathStaff,
  listStaffCollectionPoints,
  recordFabricReceipt,
  updateStitchingBookingStatus,
} from "@/lib/stitching/stitching.functions";
import {
  COLLECTION_METHOD_LABELS,
  COLLECTION_METHODS,
  FABRIC_CONDITIONS,
  STITCHING_STATUS_LABELS,
  STITCHING_STATUSES,
  type AdminCollectionPointView,
  type CollectionMethod,
  type FabricCondition,
  type PanchayathStaffOption,
  type StitchingBookingDetailView,
  type StitchingStatus,
} from "@/lib/stitching/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/stitching/bookings/$bookingId")({
  head: () => ({
    meta: [
      { title: "ബുക്കിംഗ് വിശദാംശങ്ങൾ (Booking Detail) | THAIKO" },
      {
        name: "description",
        content: "View stitching booking timeline, update status, and record fabric receipt.",
      },
      { property: "og:title", content: "THAIKO – Stitching Booking Detail" },
      {
        property: "og:description",
        content: "Manage status updates and physical fabric receipt for a stitching booking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffStitchingBookingDetailPage,
});

const FABRIC_CONDITION_LABELS: Record<FabricCondition, { ml: string; en: string }> = {
  good: { ml: "നല്ല നില", en: "Good" },
  minor_defect: { ml: "ചെറിയ തകരാർ", en: "Minor Defect" },
  damaged: { ml: "കേടുപാടുള്ളത്", en: "Damaged" },
  insufficient: { ml: "അളവ് കുറവ്", en: "Insufficient" },
};

function statusLabel(status: string) {
  const entry = STITCHING_STATUS_LABELS[status as StitchingStatus];
  return entry ? `${entry.ml} (${entry.en})` : status;
}

function formatInr(amount: number) {
  return `₹${amount.toFixed(2)}`;
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("ml-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StaffStitchingBookingDetailPage() {
  const { bookingId } = Route.useParams();
  const { me } = Route.useRouteContext();
  const allowed = canManageStitching(me.roles);

  const detailFn = useServerFn(getStaffStitchingBookingDetail);
  const statusFn = useServerFn(updateStitchingBookingStatus);
  const receiptFn = useServerFn(recordFabricReceipt);
  const pointsFn = useServerFn(listStaffCollectionPoints);
  const staffFn = useServerFn(listPanchayathStaff);
  const assignExpertFn = useServerFn(assignMeasurementExpert);
  const assignTailorFn = useServerFn(assignTailor);

  const [experts, setExperts] = useState<PanchayathStaffOption[]>([]);
  const [tailors, setTailors] = useState<PanchayathStaffOption[]>([]);
  const [selectedExpertId, setSelectedExpertId] = useState("");
  const [selectedTailorId, setSelectedTailorId] = useState("");
  const [savingExpert, setSavingExpert] = useState(false);
  const [savingTailor, setSavingTailor] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<StitchingBookingDetailView | null>(null);
  const [collectionPoints, setCollectionPoints] = useState<AdminCollectionPointView[]>([]);

  // Status update form
  const [nextStatus, setNextStatus] = useState<StitchingStatus>("confirmed");
  const [statusNote, setStatusNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  // Fabric receipt form
  const [receivedVia, setReceivedVia] = useState<CollectionMethod>("collection_point");
  const [collectionPointId, setCollectionPointId] = useState<string>("");
  const [fabricCondition, setFabricCondition] = useState<FabricCondition>("good");
  const [measuredLengthM, setMeasuredLengthM] = useState<string>("");
  const [colorNotes, setColorNotes] = useState("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [savingReceipt, setSavingReceipt] = useState(false);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const [detailRes, pointsRes] = await Promise.all([
        detailFn({ data: { bookingId } }),
        pointsFn(),
      ]);
      if (!detailRes.ok || !detailRes.booking) {
        setError(detailRes.error ?? "ബുക്കിംഗ് കണ്ടെത്താനായില്ല (Booking not found)");
        return;
      }
      setSelectedExpertId(detailRes.booking.assignedMeasurementExpertId ?? "");
      setSelectedTailorId(detailRes.booking.assignedTailorId ?? "");
      if (detailRes.booking.panchayathId) {
        const staffRes = await staffFn({
          data: { panchayathId: detailRes.booking.panchayathId },
        });
        if (staffRes.ok) {
          setExperts(staffRes.experts);
          setTailors(staffRes.tailors);
        }
      }

      
      setBooking(detailRes.booking);
      setNextStatus(detailRes.booking.status as StitchingStatus);
      if (
        detailRes.booking.collectionMethod &&
        COLLECTION_METHODS.includes(detailRes.booking.collectionMethod as CollectionMethod)
      ) {
        setReceivedVia(detailRes.booking.collectionMethod as CollectionMethod);
      }
      if (pointsRes.ok) setCollectionPoints(pointsRes.points);
    } catch {
      setError("വിവരങ്ങൾ ലഭ്യമാക്കാൻ കഴിഞ്ഞില്ല (Failed to load booking detail)");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    void loadDetail();
  }, [allowed, bookingId]);

  async function handleStatusSubmit(e: FormEvent) {
    e.preventDefault();
    if (!booking) return;
    setSavingStatus(true);
    try {
      const res = await statusFn({
        data: {
          bookingId: booking.id,
          status: nextStatus,
          ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
        },
      });
      if (!res.ok) {
        toast.error(res.error ?? "Status മാറ്റാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("സ്റ്റാറ്റസ് അപ്ഡേറ്റ് ചെയ്തു (Status updated)");
      setStatusNote("");
      await loadDetail();
    } catch {
      toast.error("Status മാറ്റുന്നതിനിടെ പിശക് (Error updating status)");
    } finally {
      setSavingStatus(false);
    }
  }

    async function handleAssignExpert() {
    if (!booking || !selectedExpertId) {
      toast.error("എക്സ്പെർട്ടിനെ തിരഞ്ഞെടുക്കുക (Select an expert)");
      return;
    }
    setSavingExpert(true);
    try {
      const res = await assignExpertFn({
        data: { bookingId: booking.id, expertId: selectedExpertId },
      });
      if (!res.ok) {
        toast.error(res.error ?? "നിയോഗിക്കാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("എക്സ്പെർട്ടിനെ നിയോഗിച്ചു (Expert assigned)");
      await loadDetail();
    } catch (err) {
      console.error("handleAssignExpert failed", err);
      const detail = err instanceof Error && err.message ? `: ${err.message}` : "";
      toast.error(`എക്സ്പെർട്ടിനെ നിയോഗിക്കുന്നതിനിടെ പിശക് (Error assigning expert)${detail}`);
    } finally {
      setSavingExpert(false);
    }
  }

  async function handleAssignTailor() {
    if (!booking || !selectedTailorId) {
      toast.error("ടെയ്‌ലറെ തിരഞ്ഞെടുക്കുക (Select a tailor)");
      return;
    }
    setSavingTailor(true);
    try {
      const res = await assignTailorFn({
        data: { bookingId: booking.id, tailorId: selectedTailorId },
      });
      if (!res.ok) {
        toast.error(res.error ?? "നിയോഗിക്കാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("ടെയ്‌ലറെ നിയോഗിച്ചു (Tailor assigned)");
      await loadDetail();
    } catch (err) {
      console.error("handleAssignTailor failed", err);
      const detail = err instanceof Error && err.message ? `: ${err.message}` : "";
      toast.error(`ടെയ്‌ലറെ നിയോഗിക്കുന്നതിനിടെ പിശക് (Error assigning tailor)${detail}`);
    } finally {
      setSavingTailor(false);
    }
  }


  async function handleReceiptSubmit(e: FormEvent) {
    e.preventDefault();
    if (!booking || booking.fabricReceipt) return;
    setSavingReceipt(true);
    try {
      const parsedLength = measuredLengthM.trim() ? Number(measuredLengthM) : null;
      const res = await receiptFn({
        data: {
          bookingId: booking.id,
          receivedVia,
          collectionPointId: receivedVia === "collection_point" && collectionPointId ? collectionPointId : null,
          fabricCondition,
          measuredLengthM: parsedLength != null && Number.isFinite(parsedLength) ? parsedLength : null,
          ...(colorNotes.trim() ? { colorNotes: colorNotes.trim() } : {}),
          ...(conditionNotes.trim() ? { conditionNotes: conditionNotes.trim() } : {}),
        },
      });
      if (!res.ok) {
        toast.error(res.error ?? "തുണി രസീത് സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("തുണി രസീത് രേഖപ്പെടുത്തി (Fabric receipt recorded)");
      await loadDetail();
    } catch {
      toast.error("രസീത് രേഖപ്പെടുത്തുന്നതിനിടെ പിശക് (Error saving receipt)");
    } finally {
      setSavingReceipt(false);
    }
  }

  if (!allowed) {
    return (
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>അനുമതിയില്ല (Access Denied)</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          ഈ പേജ് അഡ്മിൻ / സൂപ്പർ അഡ്മിൻ ഉപയോക്താക്കൾക്ക് മാത്രമാണ് (Admin or Super Admin only).
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="mr-2 size-5 animate-spin" />
        ലോഡ് ചെയ്യുന്നു... (Loading...)
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/stitching/bookings">
            <ArrowLeft className="mr-2 size-4" />
            തിരികെ (Back)
          </Link>
        </Button>
        <Card className="rounded-2xl border-destructive/40">
          <CardContent className="pt-6 text-sm text-destructive">
            {error ?? "ബുക്കിംഗ് കണ്ടെത്താനായില്ല (Booking not found)"}
          </CardContent>
        </Card>
      </div>
    );
  }

  const pickup = booking.pickupAddressSnapshot;
  const point = booking.collectionPointSnapshot;

  return (
    <div className="space-y-6">
       <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link to="/stitching/bookings">
              <ArrowLeft className="mr-2 size-4" />
              ബുക്കിംഗ് ക്യൂ (Back to Queue)
            </Link>
          </Button>
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold text-foreground">
            {booking.bookingNumber}
            <Badge variant={booking.status === "cancelled" ? "destructive" : "secondary"}>
              {statusLabel(booking.status)}
            </Badge>
          </h1>
          <p className="text-xs text-muted-foreground">
            സൃഷ്ടിച്ചത് (Created): {formatDateTime(booking.createdAt)}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadDetail()} disabled={loading}>
          <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
          പുതുക്കുക (Refresh)
        </Button>
      </div>

       

      {/* Summary & Pricing */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">ബുക്കിംഗ് വിവരങ്ങൾ (Booking Info)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
                             <p>
              <span className="text-muted-foreground">മോഡൽ (Model):</span>{" "}
              {booking.modelId ? (
                <>
                  <span className="font-medium">
                    {booking.modelName ?? booking.modelId}
                    {booking.modelCode ? ` (${booking.modelCode})` : ""}
                  </span>
                  {booking.modelVersion != null ? ` · v${booking.modelVersion}` : ""}
                </>
              ) : (
                <span className="font-medium text-muted-foreground">
                  എക്സ്പെർട്ട് സ്ഥിരീകരിക്കും (Pending expert confirmation)
                </span>
              )}
            </p>


            <p>
              <span className="text-muted-foreground">എണ്ണം (Quantity):</span> {booking.quantity}
            </p>
            <p>
              <span className="text-muted-foreground">അളവ് ID (Measurement Ref):</span>{" "}
              <span className="font-mono text-xs">{booking.measurementId ?? "—"}</span>
            </p>
            <p>
              <span className="text-muted-foreground">തുണി വിവരങ്ങൾ (Fabric):</span>{" "}
              {booking.fabricDetails || "—"}
            </p>
            <p>
              <span className="text-muted-foreground">ആവശ്യങ്ങൾ (Requirements):</span>{" "}
              {booking.requirements || "—"}
            </p>
            <p>
              <span className="text-muted-foreground">കുറിപ്പുകൾ (Customer Notes):</span>{" "}
              {booking.customerNotes || "—"}
            </p>
            <p>
              <span className="text-muted-foreground">കളക്ഷൻ രീതി (Collection):</span>{" "}
              {booking.collectionMethod && COLLECTION_METHODS.includes(booking.collectionMethod as CollectionMethod)
                ? `${COLLECTION_METHOD_LABELS[booking.collectionMethod as CollectionMethod].ml} (${COLLECTION_METHOD_LABELS[booking.collectionMethod as CollectionMethod].en})`
                : booking.collectionMethod ?? "—"}
            </p>
            {point ? (
              <p>
                <span className="text-muted-foreground">കളക്ഷൻ പോയിന്റ് (Point):</span>{" "}
                {String(point["nameMl"] ?? point["name_ml"] ?? "")} (
                {String(point["nameEn"] ?? point["name_en"] ?? "")})
              </p>
            ) : null}
            {pickup ? (
              <p>
                <span className="text-muted-foreground">പിക്കപ്പ് വിലാസം (Pickup):</span>{" "}
                {[pickup["name"], pickup["phone"], pickup["address"]].filter(Boolean).join(", ")}
              </p>
            ) : null}
          </CardContent>
        </Card>
      {/* Panchayath-level Staff Allocation */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">
            പഞ്ചായത്ത്-ലെവൽ സ്റ്റാഫ് നിയോഗം (Panchayath Staff Allocation)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>മെഷർമെന്റ് എക്സ്പെർട്ട് (Measurement Expert)</Label>
            <div className="flex gap-2">
              <Select value={selectedExpertId} onValueChange={setSelectedExpertId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="എക്സ്പെർട്ടിനെ തിരഞ്ഞെടുക്കുക" />
                </SelectTrigger>
                <SelectContent>
                  {experts.map((ex) => (
                    <SelectItem key={ex.id} value={ex.id}>
                      {ex.fullName} {ex.phone ? `(${ex.phone})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                disabled={savingExpert || !booking.panchayathId || !selectedExpertId}
                onClick={() => void handleAssignExpert()}
              >
                {savingExpert ? <Loader2 className="size-4 animate-spin" /> : "നിയോഗിക്കുക"}
              </Button>
            </div>
            {experts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                ഈ പഞ്ചായത്തിൽ എക്സ്പെർട്ട് ഇല്ല. Staff പേജിൽ പഞ്ചായത്ത് assign ചെയ്യുക.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>ടെയ്‌ലർ (Tailor)</Label>
            <div className="flex gap-2">
              <Select value={selectedTailorId} onValueChange={setSelectedTailorId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="ടെയ്‌ലറെ തിരഞ്ഞെടുക്കുക" />
                </SelectTrigger>
                <SelectContent>
                  {tailors.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.fullName} {t.phone ? `(${t.phone})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                disabled={savingTailor || !booking.panchayathId || !selectedTailorId}
                onClick={() => void handleAssignTailor()}
              >
                {savingTailor ? <Loader2 className="size-4 animate-spin" /> : "നിയോഗിക്കുക"}
              </Button>
            </div>
            {tailors.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                ഈ പഞ്ചായത്തിൽ ടെയ്‌ലർ ഇല്ല. Staff പേജിൽ പഞ്ചായത്ത് assign ചെയ്യുക.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">വില വിവരങ്ങൾ (Pricing Snapshot)</CardTitle>
          </CardHeader>
                   <CardContent className="space-y-2 text-sm">
            {(() => {
              const snapshot = booking.pricingSnapshot as Record<string, unknown> | null;
              const modelCharge = Number(snapshot?.["model_purchase_charge"] ?? 0);
              const isPaid = snapshot?.["is_paid_model"] === true && modelCharge > 0;
              return (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">തയ്യൽ നിരക്ക് (Stitching Price)</span>
                    <span>{formatInr(booking.stitchingPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">മോഡൽ ചാർജ് (Model Charge)</span>
                    <span>{isPaid ? formatInr(modelCharge) : "സൗജന്യം (Free)"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">കളക്ഷൻ ചാർജ് (Collection Charge)</span>
                    <span>{formatInr(booking.collectionCharge)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">മറ്റു നിരക്കുകൾ (Additional)</span>
                    <span>{formatInr(booking.additionalCharges)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-base font-bold">
                    <span>ആകെ തുക (Total)</span>
                    <span>{formatInr(booking.totalAmount)}</span>
                  </div>
                </>
              );
            })()}
          </CardContent>

        </Card>
      </div>

      {/* Expert Measurement Details */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Ruler className="size-5 text-primary" />
            അളവ് വിവരങ്ങൾ (Measurement Details)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!booking.measurement ? (
            <p className="text-sm text-muted-foreground">
              അളവുകൾ ഇതുവരെ രേഖപ്പെടുത്തിയിട്ടില്ല (No measurements recorded yet).
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid gap-2 rounded-xl border bg-muted/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
                <p>
                  <span className="text-muted-foreground">എക്സ്പെർട്ട് (Expert):</span>{" "}
                  <span className="font-medium">
                    {booking.measurement.measuredByName ?? booking.assignedExpertName ?? "—"}
                  </span>
                </p>
                <p>
                  <span className="text-muted-foreground">നില (Status):</span>{" "}
                  <Badge variant="secondary">{booking.measurement.status}</Badge>
                </p>
                <p>
                  <span className="text-muted-foreground">യൂണിറ്റ് (Unit):</span>{" "}
                  <span className="font-medium">{booking.measurement.unit}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">പോയിന്റുകൾ (Points):</span>{" "}
                  <span className="font-medium">{booking.measurement.values.length}</span>
                </p>
                {booking.measurement.measuredAt ? (
                  <p className="sm:col-span-2 lg:col-span-4 text-xs text-muted-foreground">
                    അളന്ന സമയം (Measured At): {formatDateTime(booking.measurement.measuredAt)}
                  </p>
                ) : null}
              </div>

              {booking.measurement.values.length === 0 ? (
                <p className="text-muted-foreground">അളവ് മൂല്യങ്ങൾ ഇല്ല (No values recorded).</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {booking.measurement.values.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border px-3 py-2"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium text-foreground">{item.nameMl}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.nameEn}</p>
                      </div>
                      <span className="shrink-0 font-semibold text-foreground">
                        {item.value} {item.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {booking.measurement.notes ? (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">കുറിപ്പുകൾ (Notes):</span>{" "}
                  {booking.measurement.notes}
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      
      {/* Status Update */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">സ്റ്റാറ്റസ് മാറ്റുക (Update Status)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleStatusSubmit} className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="nextStatus">പുതിയ സ്റ്റാറ്റസ് (New Status)</Label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as StitchingStatus)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                {STITCHING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STITCHING_STATUS_LABELS[st].ml} ({STITCHING_STATUS_LABELS[st].en})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="statusNote">കുറിപ്പ് (Note - Optional)</Label>
              <Input
                id="statusNote"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="മാറ്റത്തിനുള്ള കാരണം അല്ലെങ്കിൽ കുറിപ്പ്"
              />
            </div>
            <div className="md:col-span-3">
              <Button type="submit" disabled={savingStatus}>
                {savingStatus ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Save className="mr-2 size-4" />
                )}
                സ്റ്റാറ്റസ് സേവ് ചെയ്യുക (Save Status)
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Fabric Receipt */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PackageCheck className="size-5 text-primary" />
            തുണി രസീത് (Fabric Receipt)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {booking.fabricReceipt ? (
            <div className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <CheckCircle2 className="size-4 text-primary" />
                തുണി രസീത് ഇതിനകം രേഖപ്പെടുത്തിയിട്ടുണ്ട് (Already recorded — duplicate entry blocked)
              </div>
              <p>
                <span className="text-muted-foreground">ലഭിച്ച രീതി (Received Via):</span>{" "}
                {COLLECTION_METHOD_LABELS[booking.fabricReceipt.receivedVia].ml} (
                {COLLECTION_METHOD_LABELS[booking.fabricReceipt.receivedVia].en})
              </p>
              <p>
                <span className="text-muted-foreground">അവസ്ഥ (Condition):</span>{" "}
                {FABRIC_CONDITION_LABELS[booking.fabricReceipt.fabricCondition].ml} (
                {FABRIC_CONDITION_LABELS[booking.fabricReceipt.fabricCondition].en})
              </p>
              <p>
                <span className="text-muted-foreground">അളന്ന നീളം (Measured Length):</span>{" "}
                {booking.fabricReceipt.measuredLengthM != null
                  ? `${booking.fabricReceipt.measuredLengthM} m`
                  : "—"}
              </p>
              <p>
                <span className="text-muted-foreground">നിറം (Color Notes):</span>{" "}
                {booking.fabricReceipt.colorNotes || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">കുറിപ്പുകൾ (Condition Notes):</span>{" "}
                {booking.fabricReceipt.conditionNotes || "—"}
              </p>
              <p className="text-xs text-muted-foreground">
                സമയം (Received At): {formatDateTime(booking.fabricReceipt.receivedAt)}
              </p>
            </div>
          ) : (
            <form onSubmit={handleReceiptSubmit} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="receivedVia">ലഭിച്ച രീതി (Received Via)</Label>
                <select
                  id="receivedVia"
                  value={receivedVia}
                  onChange={(e) => setReceivedVia(e.target.value as CollectionMethod)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {COLLECTION_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {COLLECTION_METHOD_LABELS[m].ml} ({COLLECTION_METHOD_LABELS[m].en})
                    </option>
                  ))}
                </select>
              </div>
              {receivedVia === "collection_point" ? (
                <div className="space-y-2">
                  <Label htmlFor="collectionPointId">കളക്ഷൻ പോയിന്റ് (Collection Point)</Label>
                  <select
                    id="collectionPointId"
                    value={collectionPointId}
                    onChange={(e) => setCollectionPointId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  >
                    <option value="">തിരഞ്ഞെടുക്കുക (Optional)</option>
                    {collectionPoints.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.nameMl} ({pt.nameEn})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="fabricCondition">തുണിയുടെ അവസ്ഥ (Fabric Condition)</Label>
                <select
                  id="fabricCondition"
                  value={fabricCondition}
                  onChange={(e) => setFabricCondition(e.target.value as FabricCondition)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {FABRIC_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {FABRIC_CONDITION_LABELS[c].ml} ({FABRIC_CONDITION_LABELS[c].en})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="measuredLengthM">അളന്ന നീളം മീറ്ററിൽ (Measured Length m)</Label>
                <Input
                  id="measuredLengthM"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={measuredLengthM}
                  onChange={(e) => setMeasuredLengthM(e.target.value)}
                  placeholder="2.5"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="colorNotes">നിറം / പാറ്റേൺ (Color Notes)</Label>
                <Input
                  id="colorNotes"
                  value={colorNotes}
                  onChange={(e) => setColorNotes(e.target.value)}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="conditionNotes">അവസ്ഥ കുറിപ്പുകൾ (Condition Notes)</Label>
                <Textarea
                  id="conditionNotes"
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" disabled={savingReceipt}>
                  {savingReceipt ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <PackageCheck className="mr-2 size-4" />
                  )}
                  തുണി രസീത് രേഖപ്പെടുത്തുക (Record Fabric Receipt)
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Status Timeline */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">സ്റ്റാറ്റസ് ചരിത്രം (Status Timeline)</CardTitle>
        </CardHeader>
        <CardContent>
          {booking.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">ചരിത്രം ലഭ്യമല്ല (No status history yet).</p>
          ) : (
            <ol className="space-y-3 border-l-2 border-border pl-4">
              {booking.history.map((item) => (
                <li key={item.id} className="space-y-0.5 text-sm">
                  <p className="font-semibold text-foreground">
                    {item.fromStatus ? `${statusLabel(item.fromStatus)} → ` : ""}
                    {statusLabel(item.toStatus)}
                  </p>
                  {item.note ? <p className="text-muted-foreground">{item.note}</p> : null}
                  <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
