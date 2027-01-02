import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

import { useServerFn } from "@tanstack/react-start";

import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Inbox,
  Layers,
  Loader2,
  Pencil,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Ruler,
  Scissors,
} from "lucide-react";

import { BookingCuttingDialog } from "@/components/stitching/booking-cutting-dialog";
import {
  acceptExpertBooking,
  assignTailor,
  completeExpertMeasurement,
  getExpertBookingOptions,
  listExpertBookings,
  listPanchayathStaff,
  revokeExpertBooking,
} from "@/lib/stitching/stitching.functions";


import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { canViewExpertDashboard } from "@/lib/roles";

import {
  COLLECTION_METHOD_LABELS,
  STITCHING_STATUS_LABELS,
  type CollectionMethod,
  type ExpertBookingOptions,
  type ExpertMeasurementPoint,
  type ExpertModelSummary,
  type ExpertModelImages,
  type PanchayathStaffOption,
  type StitchingBookingView,
  type StitchingStatus,
} from "@/lib/stitching/types";

export const Route = createFileRoute("/_authenticated/expert/stitching")({
  head: () => ({
    meta: [
      { title: "അളവെടുപ്പ് ചുമതലകൾ (Measurement Tasks) | THAIKO" },
      {
        name: "description",
        content:
          "Accept assigned measurement requests, record measurements, and assign same-panchayath tailors.",
      },
      { property: "og:title", content: "THAIKO – Measurement Expert Dashboard" },
      {
        property: "og:description",
        content: "Manage panchayath-level stitching measurement assignments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExpertStitchingPage,
});

function statusLabel(status: string) {
  const entry = STITCHING_STATUS_LABELS[status as StitchingStatus];
  return entry ? `${entry.ml} (${entry.en})` : status;
}

function methodLabel(method: string | null) {
  if (!method) return "—";
  const entry = COLLECTION_METHOD_LABELS[method as CollectionMethod];
  return entry ? `${entry.ml} (${entry.en})` : method;
}

const IMAGE_SLOT_LABELS: Array<{ key: keyof ExpertModelImages; ml: string; en: string }> = [
  { key: "main", ml: "പ്രധാന ചിത്രം", en: "Main" },
  { key: "front", ml: "മുൻവശം", en: "Front" },
  { key: "back", ml: "പിൻവശം", en: "Back" },
  { key: "side", ml: "വശം", en: "Side" },
];

function getModelGalleryImages(
  images: ExpertModelImages | undefined,
  fallback: string | null,
): Array<{ key: string; label: string; url: string }> {
  if (images) {
    const entries = IMAGE_SLOT_LABELS.filter((slot) => Boolean(images[slot.key])).map((slot) => ({
      key: slot.key,
      label: `${slot.ml} (${slot.en})`,
      url: images[slot.key],
    }));
    if (entries.length > 0) return entries;
  }
  return fallback ? [{ key: "main", label: "പ്രധാന ചിത്രം (Main)", url: fallback }] : [];
}

function ExpertStitchingPage() {
  const { me } = Route.useRouteContext();
  const allowed = canViewExpertDashboard(me.roles);

  const listFn = useServerFn(listExpertBookings);
  const acceptFn = useServerFn(acceptExpertBooking);
  const optionsFn = useServerFn(getExpertBookingOptions);
  const completeFn = useServerFn(completeExpertMeasurement);
  const staffFn = useServerFn(listPanchayathStaff);
  const assignTailorFn = useServerFn(assignTailor);
  const revokeFn = useServerFn(revokeExpertBooking);

  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<StitchingBookingView[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [available, setAvailable] = useState<StitchingBookingView[]>([]);
  const [models, setModels] = useState<ExpertModelSummary[]>([]);
  const [dashboardFilter, setDashboardFilter] = useState<"all" | "new" | "pending" | "attended">(
    "all",
  );

  // Complete measurement dialog
  const [activeBooking, setActiveBooking] = useState<StitchingBookingView | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [options, setOptions] = useState<ExpertBookingOptions>({ models: [], measurements: [] });
  const [measurementMode, setMeasurementMode] = useState<"existing" | "new">("new");
  const [modelId, setModelId] = useState("");
  const [measurementId, setMeasurementId] = useState("");
  const [unit, setUnit] = useState<"inch" | "cm">("inch");
  const [measurementValues, setMeasurementValues] = useState<Record<string, string>>({});
  const [measurementNotes, setMeasurementNotes] = useState("");
  const [stitchingPrice, setStitchingPrice] = useState("");
  const [pricingVerified, setPricingVerified] = useState(false);


  
  const [savingMeasurement, setSavingMeasurement] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  // One-by-one measurement popup state
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupPoints, setPopupPoints] = useState<ExpertMeasurementPoint[]>([]);
  const [popupStep, setPopupStep] = useState(0); // popupPoints.length === Final Preview

  // Assign tailor dialog
  const [tailorBooking, setTailorBooking] = useState<StitchingBookingView | null>(null);
  const [tailors, setTailors] = useState<PanchayathStaffOption[]>([]);
  const [selectedTailorId, setSelectedTailorId] = useState("");
  const [savingTailor, setSavingTailor] = useState(false);
  // Smart cutting / Verify drawing dialog
  const [cuttingBooking, setCuttingBooking] = useState<StitchingBookingView | null>(null);

  // Revoke dialog
  const [revokeBooking, setRevokeBooking] = useState<StitchingBookingView | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  const selectedModel = options.models.find((m) => m.id === modelId) ?? null;
  const selectedExistingMeasurement =
    options.measurements.find((m) => m.id === measurementId) ?? null;
  const existingModelForPreview = selectedExistingMeasurement
    ? options.models.find((m) => m.id === selectedExistingMeasurement.modelId) ?? null
    : null;

  const requiredPoints = selectedModel
    ? selectedModel.measurementPoints.filter((pt) => pt.required)
    : [];
  const optionalPoints = selectedModel
    ? selectedModel.measurementPoints.filter((pt) => !pt.required)
    : [];

  const filledRequiredCount = requiredPoints.filter(
    (pt) => (measurementValues[pt.id] ?? "").trim().length > 0,
  ).length;
  const filledOptionalCount = optionalPoints.filter(
    (pt) => (measurementValues[pt.id] ?? "").trim().length > 0,
  ).length;

  const isPreviewStep = popupStep >= popupPoints.length;
  const currentPopupPoint = !isPreviewStep ? (popupPoints[popupStep] ?? null) : null;

  async function loadBookings() {
    setLoading(true);
    try {
      const res = await listFn();
      if (!res.ok) {
        toast.error(res.error ?? "വിവരങ്ങൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
        return;
      }
            setModels(res.models ?? []);

      setBookings(res.bookings);
      setAvailable(res.available ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    void loadBookings();
  }, [allowed]);

  async function handleAccept(bookingId: string) {
    setBusyId(bookingId);
    try {
      const res = await acceptFn({ data: { bookingId } });
      if (!res.ok) {
        toast.error(res.error ?? "സ്വീകരിക്കാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("അഭ്യർത്ഥന സ്വീകരിച്ചു (Request accepted)");
      await loadBookings();
    } finally {
      setBusyId(null);
    }
  }

     async function handleRevoke() {
    if (!revokeBooking) return;
    if (revokeReason.trim().length < 5) {
      toast.error("കാരണം കുറഞ്ഞത് 5 അക്ഷരങ്ങളായിരിക്കണം (Enter a reason of at least 5 characters)");
      return;
    }
    setRevoking(true);
    try {
      const res = await revokeFn({
        data: { bookingId: revokeBooking.id, reason: revokeReason.trim() },
      });
      if (!res.ok) {
        toast.error(res.error ?? "പിൻവലിക്കാൻ കഴിഞ്ഞില്ല (Could not revoke booking)");
        return;
      }
      toast.success("വർക്ക് പിൻവലിച്ചു (Work revoked)");
      setRevokeBooking(null);
      setRevokeReason("");
      await loadBookings();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "പിൻവലിക്കാൻ കഴിഞ്ഞില്ല (Could not revoke booking)",
      );
    } finally {
      setRevoking(false);
    }
  }


  async function openMeasurementDialog(booking: StitchingBookingView) {
    if (!booking.customerId) {
      toast.error("കസ്റ്റമർ വിവരം ലഭ്യമല്ല (Missing customer)");
      return;
    }
    setActiveBooking(booking);
    setOptions({ models: [], measurements: [] });
    setModelId(booking.modelId ?? "");
    setMeasurementId(booking.measurementId ?? "");
    setUnit("inch");
    setMeasurementValues({});
    setMeasurementNotes("");
    setShowOptional(false);
    setPopupOpen(false);
    setPopupPoints([]);
    setPopupStep(0);
    
    setStitchingPrice(booking.stitchingPrice > 0 ? String(booking.stitchingPrice) : "");
    setPricingVerified(false);

    setLoadingOptions(true);
    try {
      const res = await optionsFn({ data: { customerId: booking.customerId } });
      if (!res.ok) {
        toast.error(res.error ?? "മോഡലുകൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
        return;
      }
      setOptions(res.options);
      if (res.options.measurements.length > 0) {
        setMeasurementMode("existing");
        const defaultExisting =
          res.options.measurements.find((m) => m.id === booking.measurementId) ??
          res.options.measurements[0];
               if (defaultExisting) {
          setMeasurementId(defaultExisting.id);
          setModelId(defaultExisting.modelId);
          const m = res.options.models.find((item) => item.id === defaultExisting.modelId);
          if (booking.stitchingPrice <= 0 && m?.basePrice != null) {
            setStitchingPrice(String(m.basePrice));
          }
        }
      } else {
        setMeasurementMode("new");
        const m = res.options.models.find((item) => item.id === booking.modelId);
        if (booking.stitchingPrice <= 0 && m?.basePrice != null) {
          setStitchingPrice(String(m.basePrice));
        }
      }

    } finally {
      setLoadingOptions(false);
    }
  }

     function handleSelectModel(nextModelId: string) {
    setModelId(nextModelId);
    setMeasurementValues({});
    setShowOptional(false);
    setPricingVerified(false);
    const chosen = options.models.find((m) => m.id === nextModelId);
    if (chosen?.basePrice != null) {
      setStitchingPrice(String(chosen.basePrice));
    }


  }

  function handleChangeModel() {
    setModelId("");
    setMeasurementValues({});
    setShowOptional(false);
    setPopupOpen(false);
  }

  function openMeasurementPopup(
    points: ExpertMeasurementPoint[],
    startAt: number | "preview" = 0,
  ) {
    if (points.length === 0) return;
    setPopupPoints(points);
    setPopupStep(startAt === "preview" ? points.length : Math.min(Math.max(startAt, 0), points.length));
    setPopupOpen(true);
  }

  function handlePopupNext() {
    if (currentPopupPoint?.required && !(measurementValues[currentPopupPoint.id] ?? "").trim()) {
      toast.error(
        `ആവശ്യമായ അളവ് നൽകുക: ${currentPopupPoint.nameMl} (${currentPopupPoint.name})`,
      );
      return;
    }
    setPopupStep((prev) => Math.min(prev + 1, popupPoints.length));
  }

  function handlePopupBack() {
    setPopupStep((prev) => Math.max(prev - 1, 0));
  }

  async function handleSaveMeasurement() {
    if (!activeBooking) return;
    const priceNum = Number(stitchingPrice);
    if (!Number.isFinite(priceNum) || priceNum < 0 || stitchingPrice.trim() === "") {
      toast.error("സാധുവായ തയ്യൽ നിരക്ക് നൽകുക (Enter a valid price)");
      return;
    }
    if (!pricingVerified) {
      toast.error("നിരക്ക് വിവരങ്ങൾ പരിശോധിച്ച് സ്ഥിരീകരിക്കുക (Please verify pricing details)");
      return;
    }

    if (measurementMode === "existing") {
      const existing = options.measurements.find((m) => m.id === measurementId);
      if (!existing) {
        toast.error("പഴയ അളവ് തിരഞ്ഞെടുക്കുക (Select an existing measurement)");
        return;
      }


      
      setSavingMeasurement(true);
      try {
                const res = await completeFn({
          data: {
            mode: "existing",
            bookingId: activeBooking.id,
            modelId: existing.modelId,
            modelVersion: existing.modelVersion,
            measurementId: existing.id,
            stitchingPrice: priceNum,
            pricingVerified: true,
          },
        });

        if (!res.ok) {
          toast.error(res.error ?? "സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
          return;
        }
        toast.success("അളവ് വിവരങ്ങൾ സേവ് ചെയ്തു (Measurement completed)");
        setActiveBooking(null);
        await loadBookings();
      } finally {
        setSavingMeasurement(false);
      }
      return;
    }

    if (!selectedModel) {
      toast.error("മോഡൽ തിരഞ്ഞെടുക്കുക (Select a model)");
      return;
    }
    for (const pt of requiredPoints) {
      if (!(measurementValues[pt.id] ?? "").trim()) {
        toast.error(`ആവശ്യമായ അളവ് നൽകുക: ${pt.nameMl} (${pt.name})`);
        return;
      }
    }

    const filledValues: Record<string, string> = {};
    for (const [key, val] of Object.entries(measurementValues)) {
      const trimmed = val.trim();
      if (trimmed) {
        filledValues[key] = trimmed;
      }
    }

    setSavingMeasurement(true);
    try {
      const res = await completeFn({
        data: {
          mode: "new",
          bookingId: activeBooking.id,
          modelId: selectedModel.id,
          modelVersion: selectedModel.publishedVersion,
          unit,
          values: filledValues,
          notes: measurementNotes.trim() || undefined,
                     stitchingPrice: priceNum,
            pricingVerified: true,

        },
      });

      if (!res.ok) {
        toast.error(res.error ?? "സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
        return;
      }
              toast.success("പുതിയ അളവ് സേവ് ചെയ്ത് ബുക്കിംഗ് പൂർത്തിയാക്കി (Saved & Completed)");
      const savedBooking: StitchingBookingView = {
        ...activeBooking,
        modelId: selectedModel.id,
        modelVersion: selectedModel.publishedVersion,
        measurementId: res.measurementId ?? activeBooking.measurementId,
        status: "measurement_completed",
        cuttingVerifiedAt: null,
      };
      setActiveBooking(null);
      await loadBookings();
      setCuttingBooking(savedBooking);


    } finally {
      setSavingMeasurement(false);
    }
  }

  async function openTailorDialog(booking: StitchingBookingView) {
    if (!booking.panchayathId) {
      toast.error("പഞ്ചായത്ത് ലഭ്യമല്ല (No panchayath assigned)");
      return;
    }
    setTailorBooking(booking);
    setSelectedTailorId(booking.assignedTailorId ?? "");
    const res = await staffFn({ data: { panchayathId: booking.panchayathId } });
    if (res.ok) {
      setTailors(res.tailors);
    } else {
      toast.error(res.error ?? "ടെയ്‌ലർമാരെ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല");
    }
  }

  async function handleAssignTailor() {
    if (!tailorBooking || !selectedTailorId) {
      toast.error("ടെയ്‌ലറെ തിരഞ്ഞെടുക്കുക (Select a tailor)");
      return;
    }
    setSavingTailor(true);
    try {
      const res = await assignTailorFn({
        data: { bookingId: tailorBooking.id, tailorId: selectedTailorId },
      });
      if (!res.ok) {
        toast.error(res.error ?? "നിയോഗിക്കാൻ കഴിഞ്ഞില്ല");
        return;
      }
      toast.success("ടെയ്‌ലറെ നിയോഗിച്ചു (Tailor assigned)");
      setTailorBooking(null);
      await loadBookings();
    } finally {
      setSavingTailor(false);
    }
  }

  if (!allowed) {
    return (
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>അനുമതിയില്ല (Access Denied)</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          ഈ പേജ് മെഷർമെന്റ് എക്സ്പെർട്ട് / അഡ്മിൻ ഉപയോക്താക്കൾക്ക് മാത്രമാണ്.
        </CardContent>
      </Card>
    );
  }

  const selectedModelImages = selectedModel
    ? getModelGalleryImages(selectedModel.images, selectedModel.imageUrl)
    : [];

   const DONE_STATUSES = new Set(["delivered", "completed", "cancelled"]);
  const pendingBookings = bookings.filter((b) => !DONE_STATUSES.has(b.status));
  const completedBookings = bookings.filter((b) => b.status === "delivered" || b.status === "completed");
  const awaitingVerifyCount = pendingBookings.filter(
    (b) => b.modelId && b.measurementId && !b.cuttingVerifiedAt,
  ).length;
  const assignedToTailorCount = pendingBookings.filter((b) => Boolean(b.assignedTailorId)).length;

  const modelTaskCounts = new Map<string, number>();
  for (const b of bookings) {
    if (!b.modelId) continue;
    modelTaskCounts.set(b.modelId, (modelTaskCounts.get(b.modelId) ?? 0) + 1);
  }

  const displayedTasks =
    dashboardFilter === "pending"
      ? pendingBookings
      : dashboardFilter === "new"
        ? []
        : bookings;
  const showNewSection = dashboardFilter === "all" || dashboardFilter === "new";
  const showTasksSection = dashboardFilter !== "new";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            എക്സ്പെർട്ട് ഡാഷ്ബോർഡ് (Expert Dashboard)
          </h1>
          <p className="text-sm text-muted-foreground">
            ജോലികളുടെ സംഗ്രഹം, പുതിയ ഓർഡറുകൾ, വസ്ത്ര മോഡലുകൾ എന്നിവ ഇവിടെ കാണാം.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadBookings()} disabled={loading}>
          <RefreshCw className="mr-2 size-4" />
          പുതുക്കുക (Refresh)
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          ലോഡ് ചെയ്യുന്നു... (Loading...)
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card
              role="button"
              tabIndex={0}
              onClick={() =>
                setDashboardFilter((prev) => (prev === "attended" ? "all" : "attended"))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setDashboardFilter((prev) => (prev === "attended" ? "all" : "attended"));
                }
              }}
              className={`cursor-pointer rounded-2xl transition hover:border-primary/50 ${
                dashboardFilter === "attended" ? "border-primary ring-1 ring-primary" : ""
              }`}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  മൊത്തം ചെയ്ത ജോലികൾ (Total Attended Works)
                </CardTitle>
                <Briefcase className="size-4 text-primary" />
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold text-foreground">{bookings.length}</p>
                <p className="text-xs text-muted-foreground">
                  പൂർത്തിയായത്: {completedBookings.length} · ടെയ്‌ലർ നൽകിയത്: {assignedToTailorCount}
                </p>
              </CardContent>
            </Card>

            <Card
              role="button"
              tabIndex={0}
              onClick={() => setDashboardFilter((prev) => (prev === "new" ? "all" : "new"))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setDashboardFilter((prev) => (prev === "new" ? "all" : "new"));
                }
              }}
              className={`cursor-pointer rounded-2xl transition hover:border-primary/50 ${
                dashboardFilter === "new" ? "border-primary ring-1 ring-primary" : ""
              }`}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  പുതിയ ഓർഡറുകൾ (New Orders)
                </CardTitle>
                <Inbox className="size-4 text-primary" />
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold text-foreground">{available.length}</p>
                <p className="text-xs text-muted-foreground">
                  സ്വീകരിക്കാൻ കാത്തിരിക്കുന്നവ (Waiting to accept)
                </p>
              </CardContent>
            </Card>

            <Card
              role="button"
              tabIndex={0}
              onClick={() =>
                setDashboardFilter((prev) => (prev === "pending" ? "all" : "pending"))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setDashboardFilter((prev) => (prev === "pending" ? "all" : "pending"));
                }
              }}
              className={`cursor-pointer rounded-2xl transition hover:border-primary/50 ${
                dashboardFilter === "pending" ? "border-primary ring-1 ring-primary" : ""
              }`}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  തീർപ്പാക്കാത്തവ (Pending Works)
                </CardTitle>
                <Clock className="size-4 text-primary" />
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold text-foreground">{pendingBookings.length}</p>
                <p className="text-xs text-muted-foreground">
                  പരിശോധന കാത്തിരിക്കുന്നത്: {awaitingVerifyCount}
                </p>
              </CardContent>
            </Card>
          </div>

          {dashboardFilter !== "all" ? (
            <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-4 py-2 text-xs">
              <span className="text-muted-foreground">
                ഫിൽട്ടർ:{" "}
                <strong className="text-foreground">
                  {dashboardFilter === "new"
                    ? "പുതിയ ഓർഡറുകൾ (New Orders)"
                    : dashboardFilter === "pending"
                      ? "തീർപ്പാക്കാത്തവ (Pending Works)"
                      : "മൊത്തം ചെയ്ത ജോലികൾ (Total Attended Works)"}
                </strong>
              </span>
              <Button variant="ghost" size="sm" onClick={() => setDashboardFilter("all")}>
                എല്ലാം കാണിക്കുക (Show All)
              </Button>
            </div>
          ) : null}
          {/* Garment Models Overview */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">
                  വസ്ത്ര മോഡലുകൾ (Garment Models)
                </h2>
                <Badge variant="secondary">{models.length}</Badge>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/models">എല്ലാം കാണുക (View All Models)</Link>
              </Button>
            </div>
            {models.length === 0 ? (
              <Card className="rounded-2xl">
                <CardContent className="py-6 text-center text-sm text-muted-foreground">
                  പ്രസിദ്ധീകരിച്ച വസ്ത്ര മോഡലുകൾ ലഭ്യമല്ല (No published garment models found).
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {models.map((m) => {
                  const taskCount = modelTaskCounts.get(m.id) ?? 0;
                  return (
                    <Link
                      key={m.id}
                      to="/models/$modelId"
                      params={{ modelId: m.id }}
                      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Card className="rounded-2xl transition-colors hover:bg-accent/50">
                        <CardContent className="flex items-center justify-between gap-3 pt-4 pb-4">
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate font-semibold text-foreground">{m.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {m.code} · v{m.publishedVersion} · {m.category}
                            </p>
                          </div>
                          <Badge variant={taskCount > 0 ? "default" : "outline"}>
                            {taskCount} {taskCount === 1 ? "Work" : "Works"}
                          </Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>


          {/* New Orders (Available in your Panchayath) */}
          {showNewSection ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">
                പുതിയ ഓർഡറുകൾ (New Orders in Your Panchayath)
              </h2>
              {available.length === 0 ? (
                <Card className="rounded-2xl">
                  <CardContent className="py-6 text-center text-sm text-muted-foreground">
                    നിങ്ങളുടെ പഞ്ചായത്തിൽ പുതിയ ഓർഡറുകൾ ഇല്ല (No pending orders in your panchayath).
                  </CardContent>
                </Card>
              ) : (
                available.map((b) => (
                  <Card key={b.id} className="rounded-2xl border-dashed">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                      <div className="min-w-[240px] space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{b.bookingNumber}</span>
                          <Badge variant="secondary">{statusLabel(b.status)}</Badge>
                          {b.panchayathName ? (
                            <Badge variant="outline">{b.panchayathName}</Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-foreground">
                          മോഡൽ (Model):{" "}
                          {b.modelName
                            ? `${b.modelName}${b.modelCode ? ` (${b.modelCode})` : ""}`
                            : "സ്ഥിരീകരിച്ചിട്ടില്ല (Pending)"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {methodLabel(b.collectionMethod)} · എണ്ണം (Qty): {b.quantity}
                        </p>
                      </div>

                      <Button
                        size="sm"
                        disabled={busyId === b.id}
                        onClick={() => void handleAccept(b.id)}
                      >
                        {busyId === b.id ? (
                          <Loader2 className="mr-2 size-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-2 size-4" />
                        )}
                        സ്വീകരിക്കുക (Accept)
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : null}

          {/* My Assigned Tasks */}
          {showTasksSection ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">
                {dashboardFilter === "pending"
                  ? "തീർപ്പാക്കാത്ത ജോലികൾ (Pending Works)"
                  : "എന്റെ ജോലികൾ (Attended Works)"}
              </h2>
              {displayedTasks.length === 0 ? (
                <Card className="rounded-2xl">
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    {dashboardFilter === "pending"
                      ? "തീർപ്പാക്കാത്ത ജോലികൾ ഒന്നുമില്ല (No pending works)."
                      : "നിലവിൽ ജോലികൾ ഒന്നുമില്ല (No tasks assigned yet)."}
                  </CardContent>
                </Card>
              ) : (
                displayedTasks.map((b) => (
                  <Card key={b.id} className="rounded-2xl">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                      <div className="min-w-[240px] space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{b.bookingNumber}</span>
                          <Badge variant="secondary">{statusLabel(b.status)}</Badge>
                          {b.panchayathName ? (
                            <Badge variant="outline">{b.panchayathName}</Badge>
                          ) : null}
                          {b.cuttingVerifiedAt ? (
                            <Badge variant="default">ഡ്രോയിംഗ് Verified</Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-foreground">
                          മോഡൽ (Model):{" "}
                          {b.modelName
                            ? `${b.modelName}${b.modelCode ? ` (${b.modelCode})` : ""}`
                            : "സ്ഥിരീകരിച്ചിട്ടില്ല (Pending)"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {methodLabel(b.collectionMethod)} · എണ്ണം (Qty): {b.quantity}
                        </p>
                        {b.assignedTailorName ? (
                          <p className="text-xs text-muted-foreground">
                            ടെയ്‌ലർ (Tailor):{" "}
                            <span className="text-foreground">{b.assignedTailorName}</span>
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {b.status === "expert_assigned" ? (
                          <Button
                            size="sm"
                            disabled={busyId === b.id}
                            onClick={() => void handleAccept(b.id)}
                          >
                            <CheckCircle2 className="mr-2 size-4" />
                            സ്വീകരിക്കുക (Accept)
                          </Button>
                        ) : null}

                        {b.status === "measurement_in_progress" ? (
                          <Button size="sm" onClick={() => void openMeasurementDialog(b)}>
                            <Ruler className="mr-2 size-4" />
                            അളവ് പൂർത്തിയാക്കുക (Complete Measurement)
                          </Button>
                        ) : null}

                        {b.modelId && b.measurementId ? (
                          <Button
                            size="sm"
                            variant={b.cuttingVerifiedAt ? "outline" : "default"}
                            onClick={() => setCuttingBooking(b)}
                          >
                            <Eye className="mr-2 size-4" />
                            {b.cuttingVerifiedAt
                              ? "കട്ടിംഗ് ഡ്രോയിംഗ് (Verified)"
                              : "കട്ടിംഗ് & പരിശോധന (Verify Drawing)"}
                          </Button>
                        ) : null}

                        {b.status === "measurement_completed" || b.status === "tailor_assigned" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!b.cuttingVerifiedAt}
                            title={
                              b.cuttingVerifiedAt
                                ? undefined
                                : "ആദ്യം കട്ടിംഗ് ഡ്രോയിംഗ് അംഗീകരിക്കുക (Verify drawing first)"
                            }
                            onClick={() => void openTailorDialog(b)}
                          >
                            <Scissors className="mr-2 size-4" />
                            ടെയ്‌ലറെ നിയോഗിക്കുക (Assign Tailor)
                          </Button>
                        ) : null}

                        {![
                          "cutting",
                          "stitching",
                          "in_progress",
                          "quality_check",
                          "ready_for_delivery",
                          "delivered",
                          "completed",
                          "cancelled",
                        ].includes(b.status) ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setRevokeBooking(b);
                              setRevokeReason("");
                            }}
                          >
                            <RotateCcw className="mr-2 size-4" />
                            പിൻവലിക്കുക (Revoke)
                          </Button>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Complete Measurement Dialog */}
      <Dialog
        open={Boolean(activeBooking)}
        onOpenChange={(o) => {
          if (!o) {
            setPopupOpen(false);
            setActiveBooking(null);
          }
        }}
              
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              അളവ് &amp; മോഡൽ സ്ഥിരീകരിക്കുക ({activeBooking?.bookingNumber})
            </DialogTitle>
          </DialogHeader>

          {loadingOptions ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              മോഡലുകളും പഴയ അളവുകളും ലോഡ് ചെയ്യുന്നു... (Loading...)
            </div>
          ) : (
            <div className="space-y-5">
              {options.measurements.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant={measurementMode === "existing" ? "default" : "outline"}
                    onClick={() => setMeasurementMode("existing")}
                  >
                    പഴയ അളവ് ഉപയോഗിക്കുക (Use Existing)
                  </Button>
                  <Button
                    type="button"
                    variant={measurementMode === "new" ? "default" : "outline"}
                    onClick={() => setMeasurementMode("new")}
                  >
                    പുതിയ അളവ് എടുക്കുക (Take New Measurement)
                  </Button>
                </div>
              ) : null}

              {measurementMode === "existing" && options.measurements.length > 0 ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>പഴയ അളവ് തിരഞ്ഞെടുക്കുക (Select Existing Measurement)</Label>
                    <Select
                      value={measurementId}
                      onValueChange={(val) => {
                        setMeasurementId(val);
                        const match = options.measurements.find((m) => m.id === val);
                        if (match) setModelId(match.modelId);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="അളവ് തിരഞ്ഞെടുക്കുക (Select measurement)" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.measurements.map((m) => {
                          const mName =
                            options.models.find((mod) => mod.id === m.modelId)?.name ?? m.modelId;
                          return (
                            <SelectItem key={m.id} value={m.id}>
                              {mName} (v{m.modelVersion}) · {m.unit} · {m.status}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedExistingMeasurement ? (
                    <Card className="rounded-xl border bg-muted/40">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold">
                          പഴയ അളവിന്റെ വിവരങ്ങൾ (Saved Measurement Details)
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <p className="text-xs text-muted-foreground">
                          യൂണിറ്റ് (Unit): {selectedExistingMeasurement.unit.toUpperCase()} ·{" "}
                          {new Date(selectedExistingMeasurement.measuredAt).toLocaleDateString()}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {Object.entries(selectedExistingMeasurement.values).map(([key, val]) => {
                            const point = existingModelForPreview?.measurementPoints.find(
                              (p) => p.id === key,
                            );
                            return (
                              <div
                                key={key}
                                className="flex items-center justify-between rounded-lg border bg-background px-3 py-2"
                              >
                                <span className="text-xs text-muted-foreground">
                                  {point ? `${point.nameMl} (${point.name})` : key}
                                </span>
                                <span className="font-medium text-foreground">
                                  {String(val)} {selectedExistingMeasurement.unit}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {selectedExistingMeasurement.notes ? (
                          <p className="pt-1 text-xs text-muted-foreground">
                            കുറിപ്പ് (Notes):{" "}
                            <span className="text-foreground">
                              {selectedExistingMeasurement.notes}
                            </span>
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Published Garment Model — hide others once selected and show all images */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>പ്രസിദ്ധീകരിച്ച മോഡൽ (Published Garment Model)</Label>
                      {selectedModel ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleChangeModel}
                        >
                          മോഡൽ മാറ്റുക (Change Model)
                        </Button>
                      ) : null}
                    </div>

                    {options.models.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                        പ്രസിദ്ധീകരിച്ച മോഡലുകൾ ലഭ്യമല്ല (No published models available).
                      </p>
                    ) : selectedModel ? (
                      <Card className="overflow-hidden rounded-xl border-primary/50 bg-card">
                        <CardContent className="space-y-3 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-base font-semibold text-foreground">
                                {selectedModel.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {selectedModel.code} · v{selectedModel.publishedVersion}
                              </p>
                            </div>
                            <Badge variant="default" className="gap-1">
                              <CheckCircle2 className="size-3.5" />
                              തിരഞ്ഞെടുത്തത് (Selected)
                            </Badge>
                          </div>

                          {selectedModelImages.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              {selectedModelImages.map((img) => (
                                <figure key={img.key} className="space-y-1">
                                  <div className="aspect-[3/4] w-full overflow-hidden rounded-lg border bg-muted">
                                    <img
                                      src={img.url}
                                      alt={`${selectedModel.name} - ${img.label}`}
                                      loading="lazy"
                                      className="size-full object-cover"
                                    />
                                  </div>
                                  <figcaption className="text-center text-[11px] text-muted-foreground">
                                    {img.label}
                                  </figcaption>
                                </figure>
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                              ചിത്രങ്ങൾ ലഭ്യമല്ല (No images available for this model).
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {options.models.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSelectModel(m.id)}
                            className="overflow-hidden rounded-xl border border-border bg-card text-left transition-all hover:border-primary/50"
                          >
                            <div className="relative aspect-[3/4] w-full bg-muted">
                              {m.imageUrl ? (
                                <img
                                  src={m.imageUrl}
                                  alt={m.name}
                                  loading="lazy"
                                  className="size-full object-cover"
                                />
                              ) : (
                                <p className="flex size-full items-center justify-center p-2 text-center text-xs text-muted-foreground">
                                  ചിത്രം ഇല്ല · No image
                                </p>
                              )}
                            </div>
                            <div className="space-y-0.5 p-2.5">
                              <p className="line-clamp-2 text-sm font-medium text-foreground">
                                {m.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {m.code} · v{m.publishedVersion}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Unit selector */}
                  <div className="space-y-1.5">
                    <Label>യൂണിറ്റ് (Unit)</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={unit === "inch" ? "default" : "outline"}
                        onClick={() => setUnit("inch")}
                      >
                        Inch
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={unit === "cm" ? "default" : "outline"}
                        onClick={() => setUnit("cm")}
                      >
                        CM
                      </Button>
                    </div>
                  </div>

                  {/* Measurement Points — launches one-by-one popup with reference image & final preview */}
                  {selectedModel ? (
                    selectedModel.measurementPoints.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                        ഈ മോഡലിൽ Measurement Points ചേർത്തിട്ടില്ല (No measurement points configured
                        for this model).
                      </p>
                    ) : (
                      <div className="space-y-3 rounded-xl border p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">
                              അളവ് വിവരങ്ങൾ (Measurement Points)
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              നിർബന്ധം (Required): {filledRequiredCount}/{requiredPoints.length}
                              {optionalPoints.length > 0
                                ? ` · ഐച്ഛികം (Optional): ${filledOptionalCount}/${optionalPoints.length}`
                                : ""}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {requiredPoints.length > 0 ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => openMeasurementPopup(requiredPoints, 0)}
                              >
                                <Ruler className="mr-2 size-4" />
                                {filledRequiredCount === 0
                                  ? "അളവ് എടുക്കൽ തുടങ്ങുക (Start)"
                                  : "ഒന്നൊന്നായി അളവ് എടുക്കുക (Step-by-Step)"}
                              </Button>
                            ) : null}

                            {filledRequiredCount > 0 || filledOptionalCount > 0 ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  openMeasurementPopup(
                                    requiredPoints.length > 0 ? requiredPoints : optionalPoints,
                                    "preview",
                                  )
                                }
                              >
                                <Eye className="mr-2 size-4" />
                                പ്രിവ്യൂ (Preview)
                              </Button>
                            ) : null}
                          </div>
                        </div>

                        {requiredPoints.length > 0 ? (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {requiredPoints.map((pt, idx) => {
                              const value = (measurementValues[pt.id] ?? "").trim();
                              return (
                                <button
                                  key={pt.id}
                                  type="button"
                                  onClick={() => openMeasurementPopup(requiredPoints, idx)}
                                  className="flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-left transition-colors hover:border-primary/60"
                                >
                                  <span className="text-xs font-medium text-foreground">
                                    {idx + 1}. {pt.nameMl} ({pt.name})
                                    <span className="ml-1 text-destructive">*</span>
                                  </span>
                                  <span
                                    className={`text-xs ${
                                      value
                                        ? "font-semibold text-foreground"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    {value ? `${value} ${unit}` : "നൽകുക (Enter)"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                            നിർബന്ധ അളവുകൾ ഒന്നുമില്ല (No required measurement points).
                          </p>
                        )}

                        {optionalPoints.length > 0 ? (
                          <div className="space-y-3 border-t pt-3">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-expanded={showOptional}
                              onClick={() => setShowOptional((prev) => !prev)}
                              className="w-full justify-between"
                            >
                              <span>
                                {showOptional
                                  ? "ഐച്ഛിക അളവുകൾ മറയ്ക്കുക · Hide Optional Measurements"
                                  : `ഐച്ഛിക അളവുകൾ കാണിക്കുക (${optionalPoints.length}) · Show Optional Measurements (${optionalPoints.length})`}
                              </span>
                              {showOptional ? (
                                <ChevronUp className="size-4 shrink-0" />
                              ) : (
                                <ChevronDown className="size-4 shrink-0" />
                              )}
                            </Button>

                            {showOptional ? (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {optionalPoints.map((pt, idx) => {
                                  const value = (measurementValues[pt.id] ?? "").trim();
                                  return (
                                    <button
                                      key={pt.id}
                                      type="button"
                                      onClick={() => openMeasurementPopup(optionalPoints, idx)}
                                      className="flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-left transition-colors hover:border-primary/60"
                                    >
                                      <span className="text-xs font-medium text-foreground">
                                        {pt.nameMl} ({pt.name})
                                      </span>
                                      <span
                                        className={`text-xs ${
                                          value
                                            ? "font-semibold text-foreground"
                                            : "text-muted-foreground"
                                        }`}
                                      >
                                        {value ? `${value} ${unit}` : "ഐച്ഛികം (Optional)"}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    )
                  ) : null}

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <Label htmlFor="meas-notes">കുറിപ്പുകൾ (Notes)</Label>
                    <Textarea
                      id="meas-notes"
                      rows={3}
                      value={measurementNotes}
                      onChange={(e) => setMeasurementNotes(e.target.value)}
                      placeholder="പ്രത്യേക ഫിറ്റിംഗ് നിർദേശങ്ങൾ / കുറിപ്പുകൾ (Optional fitting notes)"
                    />
                  </div>
                </div>
              )}

                            {/* Stitching Price & Expert Verification */}
              {(() => {
                const pricingModel =
                  measurementMode === "existing" ? existingModelForPreview : selectedModel;
                const priceNum = Number(stitchingPrice);
                const validPrice =
                  stitchingPrice.trim() !== "" && Number.isFinite(priceNum) && priceNum >= 0
                    ? priceNum
                    : 0;
                               const qty = Math.max(1, activeBooking?.quantity ?? 1);
                const modelPurchaseCharge =
                  pricingModel?.isPaidModel && (pricingModel.modelPurchaseCharge ?? 0) > 0
                    ? Number(pricingModel.modelPurchaseCharge)
                    : 0;
                const addCharge =
                  pricingModel?.additionalCharge && pricingModel.additionalCharge > 0
                    ? pricingModel.additionalCharge
                    : Number(activeBooking?.additionalCharges ?? 0);
                const collectionCharge = Number(activeBooking?.collectionCharge ?? 0);
                const estimatedTotal =
                  validPrice * qty + modelPurchaseCharge + addCharge + collectionCharge;

                return (
                  <div className="space-y-3 rounded-xl border bg-muted/30 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        തയ്യൽ നിരക്ക് പരിശോധന (Pricing Verification)
                      </p>
                      {pricingModel?.basePrice != null ? (
                        <span className="text-xs text-muted-foreground">
                          മോഡൽ നിരക്ക്: ₹{pricingModel.basePrice.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          മോഡലിൽ നിരക്ക് നൽകിയിട്ടില്ല (No model rate set)
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="stitching-price">
                        തയ്യൽ നിരക്ക് / ഒരെണ്ണം (₹ Stitching Price per piece)
                      </Label>
                      <Input
                        id="stitching-price"
                        type="number"
                        min={0}
                        value={stitchingPrice}
                        onChange={(e) => {
                          setStitchingPrice(e.target.value);
                          setPricingVerified(false);
                        }}
                        placeholder="ഉദാ: 650"
                      />
                    </div>

                    <div className="space-y-1 rounded-lg border bg-background p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          തയ്യൽ ({qty} × ₹{validPrice.toFixed(2)})
                        </span>
                        <span>₹{(validPrice * qty).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          മോഡൽ ചാർജ് (Model Charge)
                        </span>
                        <span>
                          {modelPurchaseCharge > 0
                            ? `₹${modelPurchaseCharge.toFixed(2)}`
                            : "സൗജന്യം (Free)"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">അധിക ചാർജ് (Additional)</span>
                        <span>₹{addCharge.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          കളക്ഷൻ / പിക്കപ്പ് (Collection - Separate)
                        </span>
                        <span>₹{collectionCharge.toFixed(2)}</span>
                      </div>

                      <div className="flex justify-between border-t pt-1 font-semibold text-foreground">
                        <span>ആകെ (Total)</span>
                        <span>₹{estimatedTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    {pricingModel?.pricingNotes ? (
                      <p className="text-xs text-muted-foreground">{pricingModel.pricingNotes}</p>
                    ) : null}

                    <label className="flex cursor-pointer items-start gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-primary"
                        checked={pricingVerified}
                        onChange={(e) => setPricingVerified(e.target.checked)}
                      />
                      <span>
                        തയ്യൽ നിരക്ക് വിവരങ്ങൾ പരിശോധിച്ച് സ്ഥിരീകരിക്കുന്നു (I have reviewed and verified
                        the stitching pricing details)
                      </span>
                    </label>
                  </div>
                );
              })()}

              <Button
                className="w-full"
                disabled={savingMeasurement || loadingOptions}
                onClick={() => void handleSaveMeasurement()}
              >
                {savingMeasurement ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                സേവ് ചെയ്ത് പൂർത്തിയാക്കുക (Save &amp; Complete)
              </Button>

            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* One-by-One Measurement Popup + Final Preview */}
      <Dialog open={popupOpen} onOpenChange={setPopupOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isPreviewStep
                ? "അന്തിമ പ്രിവ്യൂ (Final Preview)"
                : `അളവ് ${popupStep + 1} / ${popupPoints.length} · ${currentPopupPoint?.nameMl ?? ""}`}
            </DialogTitle>
          </DialogHeader>

          {!isPreviewStep && currentPopupPoint ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-base font-semibold text-foreground">
                    {currentPopupPoint.nameMl} ({currentPopupPoint.name})
                  </p>
                  <p className="text-xs text-muted-foreground">{currentPopupPoint.bodyArea}</p>
                </div>
                <Badge variant={currentPopupPoint.required ? "default" : "outline"}>
                  {currentPopupPoint.required
                    ? "നിർബന്ധം (Required)"
                    : "ഐച്ഛികം (Optional)"}
                </Badge>
              </div>

              {/* Reference Image */}
              <div className="overflow-hidden rounded-xl border bg-muted">
                {currentPopupPoint.referenceImage ? (
                  <img
                    src={currentPopupPoint.referenceImage}
                    alt={`${currentPopupPoint.nameMl} (${currentPopupPoint.name})`}
                    className="max-h-72 w-full object-contain"
                  />
                ) : (
                  <div className="flex h-44 items-center justify-center p-4 text-center text-xs text-muted-foreground">
                    റഫറൻസ് ചിത്രം ലഭ്യമല്ല (No reference image available)
                  </div>
                )}
              </div>

              {currentPopupPoint.videoUrl ? (
                <a
                  href={currentPopupPoint.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline"
                >
                  <PlayCircle className="size-4" />
                  വീഡിയോ നിർദേശം കാണുക (Watch Reference Video)
                </a>
              ) : null}

              {currentPopupPoint.instructionMl || currentPopupPoint.instructionEn ? (
                <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs">
                  {currentPopupPoint.instructionMl ? (
                    <p className="text-foreground">{currentPopupPoint.instructionMl}</p>
                  ) : null}
                  {currentPopupPoint.instructionEn ? (
                    <p className="text-muted-foreground">{currentPopupPoint.instructionEn}</p>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor={`popup-pt-${currentPopupPoint.id}`}>
                  അളവ് ({unit.toUpperCase()})
                  {currentPopupPoint.required ? (
                    <span className="ml-1 text-destructive">*</span>
                  ) : null}
                </Label>
                <Input
                  id={`popup-pt-${currentPopupPoint.id}`}
                  autoFocus
                  value={measurementValues[currentPopupPoint.id] ?? ""}
                  onChange={(e) =>
                    setMeasurementValues((prev) => ({
                      ...prev,
                      [currentPopupPoint.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handlePopupNext();
                    }
                  }}
                  placeholder={`${unit} അളവ് നൽകുക (Enter value in ${unit})`}
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePopupBack}
                  disabled={popupStep === 0}
                >
                  <ChevronLeft className="mr-1 size-4" />
                  മുമ്പത്തെ (Back)
                </Button>

                <Button type="button" onClick={handlePopupNext}>
                  {popupStep === popupPoints.length - 1
                    ? "പ്രിവ്യൂ കാണുക (Final Preview)"
                    : "അടുത്തത് (Next)"}
                  <ChevronRight className="ml-1 size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                എല്ലാ അളവുകളും പരിശോധിക്കുക. മാറ്റം വേണമെങ്കിൽ തിരുത്തുക (Edit) ബട്ടൺ അമർത്തുക.
              </p>

              <div className="space-y-2">
                {popupPoints.map((pt, idx) => {
                  const val = (measurementValues[pt.id] ?? "").trim();
                  return (
                    <div
                      key={pt.id}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {pt.nameMl} ({pt.name})
                          {pt.required ? <span className="ml-1 text-destructive">*</span> : null}
                        </p>
                        <p
                          className={`text-xs ${
                            val ? "font-semibold text-foreground" : "text-destructive"
                          }`}
                        >
                          {val ? `${val} ${unit}` : "നൽകിയിട്ടില്ല (Missing)"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPopupStep(idx)}
                      >
                        <Pencil className="mr-1 size-3.5" />
                        തിരുത്തുക (Edit)
                      </Button>
                    </div>
                  );
                })}
              </div>

              {optionalPoints.length > 0 && popupPoints === requiredPoints ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed p-3">
                  <p className="text-xs text-muted-foreground">
                    ഐച്ഛിക അളവുകൾ (Optional): {filledOptionalCount}/{optionalPoints.length}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openMeasurementPopup(optionalPoints, 0)}
                  >
                    ഐച്ഛിക അളവുകൾ ചേർക്കുക (Add Optional)
                  </Button>
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPopupStep(Math.max(popupPoints.length - 1, 0))}
                >
                  <ChevronLeft className="mr-1 size-4" />
                  തിരികെ (Back)
                </Button>
                <Button type="button" onClick={() => setPopupOpen(false)}>
                  <CheckCircle2 className="mr-2 size-4" />
                  സ്ഥിരീകരിക്കുക (Confirm)
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Tailor Dialog */}
      <Dialog open={Boolean(tailorBooking)} onOpenChange={(o) => !o && setTailorBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              ടെയ്‌ലറെ നിയോഗിക്കുക ({tailorBooking?.bookingNumber})
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>പഞ്ചായത്തിലെ ടെയ്‌ലർ (Same-Panchayath Tailor)</Label>
              <Select value={selectedTailorId} onValueChange={setSelectedTailorId}>
                <SelectTrigger>
                  <SelectValue placeholder="ടെയ്‌ലറെ തിരഞ്ഞെടുക്കുക (Select tailor)" />
                </SelectTrigger>
                <SelectContent>
                  {tailors.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.fullName} {t.phone ? `(${t.phone})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {tailors.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  ഈ പഞ്ചായത്തിൽ ടെയ്‌ലർമാർ ഇല്ല. Staff പേജിൽ നിന്ന് പഞ്ചായത്ത് assign ചെയ്യുക.
                </p>
              ) : null}
            </div>

            <Button
              className="w-full"
              disabled={savingTailor || tailors.length === 0}
              onClick={() => void handleAssignTailor()}
            >
              {savingTailor ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
              നിയോഗിക്കുക (Assign Tailor)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
            {/* Smart Cutting Preview & Verify Drawing Dialog */}
      <BookingCuttingDialog
        bookingId={cuttingBooking?.id ?? null}
        {...(cuttingBooking ? { bookingNumber: cuttingBooking.bookingNumber } : {})}
        open={Boolean(cuttingBooking)}
        onOpenChange={(o) => {
          if (!o) setCuttingBooking(null);
        }}
        canVerify={true}
        onVerified={async () => {
          await loadBookings();
        }}
      />

      {/* Revoke Accepted Work Dialog */}
      <Dialog
        open={Boolean(revokeBooking)}
        onOpenChange={(o) => {
          if (!o) {
            setRevokeBooking(null);
            setRevokeReason("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              വർക്ക് പിൻവലിക്കുക ({revokeBooking?.bookingNumber})
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              ഈ വർക്ക് പിൻവലിച്ചാൽ അത് പഞ്ചായത്തിലെ ലഭ്യമായ ലിസ്റ്റിലേക്ക് തിരികെ പോകും (Revoking returns this request to the available list for your panchayath).
            </p>

                        <div className="space-y-2">
              <Label htmlFor="expert-revoke-reason">
                കാരണം (Reason) <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="expert-revoke-reason"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="പിൻവലിക്കാനുള്ള കാരണം എഴുതുക (കുറഞ്ഞത് 5 അക്ഷരങ്ങൾ)..."
                rows={3}
              />
              <p
                className={
                  revokeReason.trim().length < 5
                    ? "text-xs text-destructive"
                    : "text-xs text-muted-foreground"
                }
              >
                {revokeReason.trim().length < 5
                  ? `കുറഞ്ഞത് 5 അക്ഷരങ്ങൾ നൽകുക (${revokeReason.trim().length}/5) — Enter at least 5 characters.`
                  : `${revokeReason.trim().length}/500 അക്ഷരങ്ങൾ (Ready to revoke)`}
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setRevokeBooking(null);
                  setRevokeReason("");
                }}
              >
                റദ്ദാക്കുക (Cancel)
              </Button>
              <Button
                variant="destructive"
                disabled={revoking}
                onClick={() => void handleRevoke()}
              >
                {revoking ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                പിൻവലിക്കുക (Confirm Revoke)
              </Button>
            </div>

          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
