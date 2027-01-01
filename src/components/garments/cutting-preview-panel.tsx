import { Download, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

import { useMemo, useState } from "react"; 
import {
  calculateMaterialLayout,
  type FabricLayoutSheet,
  type FabricMode, 
} from "@/lib/cutting/layout-engine"; 
import { generateLayoutSvg } from "@/lib/cutting/layout-svg-generator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  EMPTY_SKETCH,
  SvgSketchCanvas,
  SvgSketchToolbar,
  hasSketchContent,
  injectSketchIntoSvg,
  parseSvgViewBox,
  type PieceSketch,
  type SketchColor,
  type SketchTool,
} from "@/components/garments/svg-sketch-overlay";


import { Field, SectionCard } from "@/components/garments/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { bi } from "@/lib/bilingual";
import { calculateCuttingPlan, type CalculatedPiece } from "@/lib/cutting/engine";
import { convertUnit, formatCalculatedValue } from "@/lib/cutting/formula-parser";
import { generatePieceSvg } from "@/lib/cutting/svg-generator";
import {
  FOLD_REQUIREMENTS,
  type AllowanceUnit,
  type CuttingSettings,
  type PatternDiagramConfig,
  type DraftingRule,
  type PatternPiece,
} from "@/lib/cutting/types";
import type { MeasurementPoint } from "@/lib/garment-models";

type MeasurementField = {
  key: string;
  name: string;
  nameMl: string;
  unit: AllowanceUnit;
};

function measurementVariableKey(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^(\d)/, "M_$1");
}

function defaultSampleValue(name: string, unit: AllowanceUnit): number {
  const normalized = name.toLowerCase();
  let inches = 10;
  if (normalized.includes("bust") || normalized.includes("chest")) inches = 36;
  else if (normalized.includes("waist")) inches = 30;
  else if (normalized.includes("hip")) inches = 38;
  else if (normalized.includes("shoulder")) inches = 14;
  else if (normalized.includes("length")) inches = 40;
  else if (normalized.includes("sleeve")) inches = 16;
  else if (normalized.includes("neck")) inches = 6;
  else if (normalized.includes("armhole")) inches = 16;
  else if (normalized.includes("bottom") || normalized.includes("opening")) inches = 14;

  const converted = convertUnit(inches, "inch", unit);
  return Number(converted.toFixed(2));
}

function formatDimension(value: number | null, unit: AllowanceUnit): string {
  return value === null ? "—" : `${formatCalculatedValue(value)} ${unit}`;
}

function downloadLayoutSvg(
  sheet: FabricLayoutSheet,
  showGrid: boolean,
  includeDimensions: boolean,
  showRulers: boolean,
  diagramConfigs: Record<string, PatternDiagramConfig>,
) {
  const svg = generateLayoutSvg(sheet, {
    showGrid,
    includeDimensions,
    showRulers,
    showCalibrationSquare: true,
    actualSize: true,
    diagramConfigs,
  });
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `material-layout-${sheet.group}-${sheet.fabricMode}.svg`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

function downloadPieceSvg(
  piece: CalculatedPiece,
  showGrid: boolean,
  includeDimensions: boolean,
  showPointScales: boolean,
  showRulers: boolean,
  diagramConfig: PatternDiagramConfig,
  sketch?: PieceSketch,
) {
  const baseSvg = generatePieceSvg(piece, {
    showGrid,
    includeDimensions,
    showPointScales,
    showRulers,
    showCalibrationSquare: true,
    actualSize: true,
    diagramConfig,
  });
  const svg = injectSketchIntoSvg(baseSvg, sketch);
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `${piece.code.toLowerCase()}-pattern.svg`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}




export function CuttingPreviewPanel({
  measurements,
  pieces,
  settings,
  rules,
}: {
  measurements: MeasurementPoint[];
  pieces: PatternPiece[];
  settings: CuttingSettings;
  rules: DraftingRule[];
}) {
  const measurementFields = useMemo(() => {
    const seen = new Set<string>();
    return measurements.reduce<MeasurementField[]>((fields, point) => {
      const key = measurementVariableKey(point.name);
      if (!key || seen.has(key)) return fields;
      seen.add(key);
      fields.push({ key, name: point.name, nameMl: point.nameMl, unit: point.unit });
      return fields;
    }, []);
  }, [measurements]);
  const [showRulers, setShowRulers] = useState(true);
  const [showPointScales, setShowPointScales] = useState(true);
  const [expandedPiece, setExpandedPiece] = useState<{
    piece: CalculatedPiece;
    diagramConfig: PatternDiagramConfig;
    previewUrl: string;
    viewBox: { width: number; height: number };
  } | null>(null);
  const [popupZoom, setPopupZoom] = useState(1);

  const [sketchesByPieceId, setSketchesByPieceId] = useState<Record<string, PieceSketch>>({});
  const [sketchHistoryByPieceId, setSketchHistoryByPieceId] = useState<Record<string, PieceSketch[]>>({});
  const [sketchTool, setSketchTool] = useState<SketchTool>("select");
  const [sketchTextColor, setSketchTextColor] = useState<SketchColor>("red");
  const [selectedSketchId, setSelectedSketchId] = useState<string | null>(null);

  const openPiecePopup = (
    piece: CalculatedPiece,
    diagramConfig: PatternDiagramConfig,
    rawSvg: string,
    previewUrl: string,
  ) => {
    setPopupZoom(1);
    setSelectedSketchId(null);
    setSketchTool("select");
    setExpandedPiece({
      piece,
      diagramConfig,
      previewUrl,
      viewBox: parseSvgViewBox(rawSvg),
    });
  };

  const activePieceId = expandedPiece?.piece.pieceId ?? null;
  const activeSketch = activePieceId ? (sketchesByPieceId[activePieceId] ?? EMPTY_SKETCH) : EMPTY_SKETCH;
  const activeHistory = activePieceId ? (sketchHistoryByPieceId[activePieceId] ?? []) : [];
  const selectedLine = activeSketch.lines.find((l) => l.id === selectedSketchId) ?? null;

  const updateActiveSketch = (next: PieceSketch, recordHistory = false) => {
    if (!activePieceId) return;
    if (recordHistory) {
      const prev = sketchesByPieceId[activePieceId] ?? EMPTY_SKETCH;
      setSketchHistoryByPieceId((h) => ({
        ...h,
        [activePieceId]: [...(h[activePieceId] ?? []).slice(-29), prev],
      }));
    }
    setSketchesByPieceId((map) => ({ ...map, [activePieceId]: next }));
  };

  const handleUndoSketch = () => {
    if (!activePieceId || activeHistory.length === 0) return;
    const previous = activeHistory[activeHistory.length - 1] ?? EMPTY_SKETCH;
    setSketchHistoryByPieceId((h) => ({
      ...h,
      [activePieceId]: activeHistory.slice(0, -1),
    }));
    setSketchesByPieceId((map) => ({ ...map, [activePieceId]: previous }));
    setSelectedSketchId(null);
  };

  const handleStraightenSelected = () => {
    if (!selectedLine) return;
    updateActiveSketch(
      {
        ...activeSketch,
        lines: activeSketch.lines.map((line) => {
          if (line.id !== selectedLine.id) return line;
          const { cx: _cx, cy: _cy, ...straight } = line;
          return straight;
        }),
      },
      true,
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedSketchId) return;
    updateActiveSketch(
      {
        lines: activeSketch.lines.filter((l) => l.id !== selectedSketchId),
        texts: activeSketch.texts.filter((t) => t.id !== selectedSketchId),
      },
      true,
    );
    setSelectedSketchId(null);
  };

  const handleClearSketch = () => {
    if (!hasSketchContent(activeSketch)) return;
    updateActiveSketch(EMPTY_SKETCH, true);
    setSelectedSketchId(null);
  };


  
  const [fabricMode, setFabricMode] = useState<FabricMode>("open");
  const [materialWidthInput, setMaterialWidthInput] = useState<string>(() =>
    settings.easeUnit === "cm" ? "112" : "44",
  );
  const [materialLengthInput, setMaterialLengthInput] = useState<string>(() =>
    settings.easeUnit === "cm" ? "250" : "98",
  );
  const [cuttingGapInput, setCuttingGapInput] = useState<string>(() =>
    settings.easeUnit === "cm" ? "0.65" : "0.25",
  );
  const [oneWayPrint, setOneWayPrint] = useState(false);

  const diagramConfigsById = useMemo(() => {
    const map: Record<string, PatternDiagramConfig> = {};
    for (const piece of pieces) {
      map[piece.id] = piece.diagramConfig;
    }
    return map;
  }, [pieces]);

  
  const [sampleValues, setSampleValues] = useState<Record<string, number | null>>(() => {
    const values: Record<string, number | null> = {};
    const seen = new Set<string>();
    for (const point of measurements) {
      const key = measurementVariableKey(point.name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      values[key] = defaultSampleValue(point.name, point.unit);
    }
    return values;
  });
  const [outputUnit, setOutputUnit] = useState<AllowanceUnit>(settings.easeUnit);
 const [showGrid, setShowGrid] = useState(true);
  const [includeDimensions, setIncludeDimensions] = useState(true);

  const measurementUnit = measurementFields[0]?.unit ?? settings.easeUnit;
  const calculationMeasurements = useMemo(() => {
    const values: Record<string, number> = {};
    for (const field of measurementFields) {
      const value = sampleValues[field.key];
      if (value === null || value === undefined || !Number.isFinite(value)) continue;
      values[field.key] = convertUnit(value, field.unit, measurementUnit);
    }
    return values;
  }, [measurementFields, measurementUnit, sampleValues]);

  const result = useMemo(
    () =>
      calculateCuttingPlan({
        pieces,
        settings,
        rules,
        measurements: calculationMeasurements,
        measurementUnit,
        outputUnit,
      }),
    [calculationMeasurements, measurementUnit, outputUnit, pieces, rules, settings],
  );

  const layoutResult = useMemo(() => {
    const width = Number(materialWidthInput);
    const length = Number(materialLengthInput);
    const gap = Number(cuttingGapInput);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(length) || length <= 0) {
      return null;
    }
    return calculateMaterialLayout({
      pieces: result.pieces,
      materialWidth: width,
      materialLength: length,
      unit: outputUnit,
      fabricMode,
      gap: Number.isFinite(gap) && gap >= 0 ? gap : 0,
      oneWayPrint,
    });
  }, [cuttingGapInput, fabricMode, materialLengthInput, materialWidthInput, oneWayPrint, outputUnit, result.pieces]);


  return (
    <SectionCard
      title={bi("കട്ടിംഗ് പ്രിവ്യൂ", "Cutting Preview")}
      subtitle={bi(
        "സാമ്പിൾ അളവുകൾ ഉപയോഗിച്ച് തത്സമയം കണക്കാക്കി പാറ്റേൺ ഡയഗ്രങ്ങൾ പരിശോധിക്കുക. ഈ പ്രിവ്യൂ മാറ്റങ്ങൾ സേവ് ചെയ്യില്ല.",
        "Preview live calculations and pattern diagrams from sample measurements. Preview changes are not saved.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(15rem,0.65fr)]">
        <div className="min-w-0 rounded-xl border bg-background p-3">
          <div className="mb-3">
            <h4 className="font-semibold text-foreground">
              {bi("സാമ്പിൾ അളവുകൾ", "Sample Measurements")}
            </h4>
            <p className="text-xs text-muted-foreground">
              {bi("ശൂന്യമാക്കിയാൽ ആ വേരിയബിൾ ലഭ്യമല്ലെന്ന് കണക്കാക്കും.", "Clear a value to test a missing variable.")}
            </p>
          </div>
          {measurementFields.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {measurementFields.map((field) => (
                <Field
                  key={field.key}
                  htmlFor={`cut-preview-${field.key}`}
                  label={`${field.nameMl} (${field.name}) · ${field.key}`}
                >
                  <Input
                    id={`cut-preview-${field.key}`}
                    type="number"
                    step="0.25"
                    className="h-10"
                    value={sampleValues[field.key] ?? ""}
                    aria-label={`${field.nameMl} (${field.name})`}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const parsed = Number(raw);
                      setSampleValues((current) => ({
                        ...current,
                        [field.key]: raw.trim() === "" || !Number.isFinite(parsed) ? null : parsed,
                      }));
                    }}
                  />
                  <p className="text-xs text-muted-foreground">{field.unit}</p>
                </Field>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              {bi("അളവുകൾ ക്രമീകരിച്ചിട്ടില്ല.", "No measurement points configured.")}
            </p>
          )}
        </div>

        <div className="space-y-3 rounded-xl border bg-background p-3">
          <Field label={bi("ഔട്ട്പുട്ട് യൂണിറ്റ്", "Output Unit")} htmlFor="cut-preview-unit">
            <Select value={outputUnit} onValueChange={(value) => setOutputUnit(value as AllowanceUnit)}>
              <SelectTrigger id="cut-preview-unit" className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inch">Inch (ഇഞ്ച്)</SelectItem>
                <SelectItem value="cm">CM (സെന്റീമീറ്റർ)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
            <Label htmlFor="cut-preview-grid">{bi("ഗ്രിഡ് കാണിക്കുക", "Show SVG grid")}</Label>
            <Switch id="cut-preview-grid" checked={showGrid} onCheckedChange={setShowGrid} />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
            <Label htmlFor="cut-preview-dimensions">
              {bi("അളവുകൾ കാണിക്കുക", "Show dimension labels")}
            </Label>
            <Switch
              id="cut-preview-dimensions"
              checked={includeDimensions}
              onCheckedChange={setIncludeDimensions}
            />
          </div>
        </div>
      </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
            <Label htmlFor="cut-preview-rulers">
              {bi("സ്കെയിൽ റൂളർ കാണിക്കുക", "Rulers")}
            </Label>
            <Switch id="cut-preview-rulers" checked={showRulers} onCheckedChange={setShowRulers} />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
            <Label htmlFor="cut-preview-point-scales">
              {bi("പോയിന്റ് അളവുകൾ കാണിക്കുക", "Point Measurements")}
            </Label>
            <Switch
              id="cut-preview-point-scales"
              checked={showPointScales}
              onCheckedChange={setShowPointScales}
            />
          </div>

      {result.issues.length > 0 ? (
        <ul className="space-y-2" aria-label={bi("കണക്കുകൂട്ടൽ സന്ദേശങ്ങൾ", "Calculation messages")}>
          {result.issues.map((issue, index) => (
            <li
              key={`${issue.code}-${issue.pieceId ?? "all"}-${issue.ruleKey ?? ""}-${index}`}
              className={`rounded-lg border p-3 text-sm ${
                issue.severity === "error"
                  ? "border-destructive/40 bg-destructive/5 text-destructive"
                  : "border-amber-500/40 bg-amber-500/10 text-foreground"
              }`}
            >
              <Badge variant={issue.severity === "error" ? "destructive" : "outline"}>
                {issue.severity === "error"
                  ? bi("പിശക്", "Error")
                  : bi("മുന്നറിയിപ്പ്", "Warning")}
              </Badge>
              <span className="ml-2">{issue.ml} ({issue.en})</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div>
        <h4 className="mb-2 font-semibold text-foreground">
          {bi("പാറ്റേൺ കണക്കുകൂട്ടൽ", "Pattern Calculation")}
        </h4>
        {result.pieces.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-muted/70 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    {bi("പാറ്റേൺ പീസ്", "Pattern Piece")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    {bi("നെറ്റ് വീതി × നീളം", "Net W × L")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    {bi("കട്ട് വീതി × നീളം", "Cut W × L")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    {bi("മടക്ക് · എണ്ണം", "Fold · Quantity")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    {bi("റൂൾ ഫലങ്ങൾ", "Rule Results")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.pieces.map((calculatedPiece) => {
                  const fold = FOLD_REQUIREMENTS.find(
                    (item) => item.id === calculatedPiece.foldRequirement,
                  );
                  const pieceRules = rules
                    .filter((rule) => rule.pieceId === calculatedPiece.pieceId)
                    .sort((a, b) => a.sortOrder - b.sortOrder);

                  return (
                    <tr key={calculatedPiece.pieceId} className="align-top">
                      <th scope="row" className="min-w-44 px-3 py-3 font-medium">
                        <span className="block text-foreground">
                          {calculatedPiece.nameMl} <span className="text-muted-foreground">· {calculatedPiece.nameEn}</span>
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {calculatedPiece.code}
                        </span>
                      </th>
                      <td className="whitespace-nowrap px-3 py-3 text-foreground">
                        {formatDimension(calculatedPiece.netWidth, outputUnit)} ×<br />
                        {formatDimension(calculatedPiece.netLength, outputUnit)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-foreground">
                        {formatDimension(calculatedPiece.cutWidth, outputUnit)} ×<br />
                        {formatDimension(calculatedPiece.cutLength, outputUnit)}
                      </td>
                      <td className="px-3 py-3 text-foreground">
                        <span className="block">{fold ? bi(fold.ml, fold.en) : "—"}</span>
                        <span className="text-xs text-muted-foreground">
                          {bi("കട്ട് എണ്ണം", "Cut Qty")}: {calculatedPiece.cutQuantity}
                        </span>
                      </td>
                      <td className="min-w-64 px-3 py-3">
                        {pieceRules.length > 0 ? (
                          <ul className="space-y-2">
                            {pieceRules.map((rule) => {
                              const dimension = calculatedPiece.dimensions.find(
                                (item) => item.ruleKey === rule.ruleKey,
                              );
                              return (
                                <li key={rule.id} className="border-l-2 pl-2">
                                  <span className="block font-medium text-foreground">
                                    {rule.nameMl} <span className="text-muted-foreground">· {rule.nameEn}</span>
                                  </span>
                                  <span className="block font-mono text-xs text-muted-foreground">
                                    {rule.ruleKey}: {rule.expression}
                                  </span>
                                  {!rule.isEnabled ? (
                                    <span className="text-xs text-muted-foreground">
                                      {bi("നിർജ്ജീവം", "Disabled")}
                                    </span>
                                  ) : dimension?.error ? (
                                    <span className="text-xs text-destructive">
                                      {dimension.error.ml} ({dimension.error.en})
                                    </span>
                                  ) : dimension ? (
                                    <span className="text-xs font-semibold text-foreground">
                                      {dimension.formattedNet}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {bi("റൂളുകൾ ഇല്ല", "No rules")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
            {bi("പ്രിവ്യൂ ചെയ്യാൻ പാറ്റേൺ പീസുകൾ ചേർക്കുക.", "Add pattern pieces to see the calculation preview.")}
          </p>
        )}
        {result.pieces.length > 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {bi("കട്ട് അളവുകളിൽ സീം, ഹെം അലവൻസുകൾ ഉൾപ്പെടുന്നു.", "Cut dimensions include seam and hem allowances.")}
          </p>
        ) : null}
      </div>

            {result.pieces.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h4 className="font-semibold text-foreground">
                {bi("തുണി അളവ് അനുസരിച്ചുള്ള ലേഔട്ട്", "Material-Based Cutting Layout")}
              </h4>
              <p className="text-xs text-muted-foreground">
                {bi(
                  "ഈ അളവുകൾ പ്രിവ്യൂയ്ക്ക് മാത്രമാണ് (സേവ് ചെയ്യില്ല). എല്ലാവയും ഒരൊറ്റ തുണിയിൽ ഒതുങ്ങുന്നുണ്ടോ എന്നും പാഴാക്കൽ എത്രയെന്നും പരിശോധിക്കുക.",
                  "Preview-only inputs (not saved). Check whether all pieces fit on one cloth and estimate fabric wastage.",
                )}
              </p>
            </div>
            {layoutResult ? (
              <Badge variant={layoutResult.fitsAll ? "secondary" : "destructive"}>
                {layoutResult.fitsAll
                  ? bi("എല്ലാം ഒതുങ്ങുന്നു", "All pieces fit")
                  : bi(
                      `${layoutResult.totalOverflowCount} പീസുകൾ ഒതുങ്ങുന്നില്ല`,
                      `${layoutResult.totalOverflowCount} overflow`,
                    )}
              </Badge>
            ) : null}
          </div>

          <div className="grid gap-3 rounded-xl border bg-background p-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field
              label={bi(`തുണി വീതി (${outputUnit})`, `Material Width (${outputUnit})`)}
              htmlFor="cut-layout-width"
            >
              <Input
                id="cut-layout-width"
                type="number"
                step="0.5"
                min="1"
                className="h-10"
                value={materialWidthInput}
                onChange={(e) => setMaterialWidthInput(e.target.value)}
              />
            </Field>
            <Field
              label={bi(`തുണി നീളം (${outputUnit})`, `Material Length (${outputUnit})`)}
              htmlFor="cut-layout-length"
            >
              <Input
                id="cut-layout-length"
                type="number"
                step="0.5"
                min="1"
                className="h-10"
                value={materialLengthInput}
                onChange={(e) => setMaterialLengthInput(e.target.value)}
              />
            </Field>
            <Field label={bi("തുണി മോഡ്", "Fabric Mode")} htmlFor="cut-layout-mode">
              <Select value={fabricMode} onValueChange={(v) => setFabricMode(v as FabricMode)}>
                <SelectTrigger id="cut-layout-mode" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">{bi("തുറന്നത് (ഒറ്റ പാളി)", "Open (Single Layer)")}</SelectItem>
                  <SelectItem value="folded">{bi("മടക്കിയത് (ഇരട്ട പാളി)", "Folded (Double Layer)")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field
              label={bi(`കട്ടിംഗ് ഗ്യാപ്പ് (${outputUnit})`, `Cutting Gap (${outputUnit})`)}
              htmlFor="cut-layout-gap"
            >
              <Input
                id="cut-layout-gap"
                type="number"
                step="0.05"
                min="0"
                className="h-10"
                value={cuttingGapInput}
                onChange={(e) => setCuttingGapInput(e.target.value)}
              />
            </Field>
            <div className="flex items-center justify-between gap-2 self-end rounded-lg border px-3 py-2.5">
              <Label htmlFor="cut-layout-oneway" className="text-xs leading-tight">
                {bi("വൺ-വേ പ്രിന്റ്", "One-way print")}
              </Label>
              <Switch
                id="cut-layout-oneway"
                checked={oneWayPrint}
                onCheckedChange={setOneWayPrint}
              />
            </div>
          </div>

          {layoutResult?.sheets.map((sheet) => {
                        const layoutSvg = generateLayoutSvg(sheet, {
              showGrid,
              includeDimensions,
              showRulers,
              showCalibrationSquare: true,
              diagramConfigs: diagramConfigsById,
            });

            const layoutUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(layoutSvg)}`;

            return (
              <article key={sheet.group} className="space-y-3 rounded-xl border bg-background p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h5 className="font-semibold text-foreground">
                      {sheet.labelMl} <span className="text-muted-foreground">· {sheet.labelEn}</span>
                    </h5>
                    <p className="text-xs text-muted-foreground">
                      {bi("ഉപയോഗിച്ച നീളം", "Used")}: {formatCalculatedValue(sheet.usedLength)} {sheet.unit} ·{" "}
                      {bi("ബാക്കി", "Remaining")}: {formatCalculatedValue(sheet.remainingLength)} {sheet.unit} ·{" "}
                      {bi("ഉപയോഗം", "Utilization")}: {sheet.utilizationPercent.toFixed(1)}% ·{" "}
                      {bi("പാഴാക്കൽ", "Wastage")}: {sheet.wastagePercent.toFixed(1)}%
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                                       onClick={() =>
                      downloadLayoutSvg(
                        sheet,
                        showGrid,
                        includeDimensions,
                        showRulers,
                        diagramConfigsById,
                      )
                    }

                  >
                    <Download className="size-4" />{" "}
                    {bi("ലേഔട്ട് ഡൗൺലോഡ്", "Download Layout SVG")}
                  </Button>
                </div>
                <div className="flex min-h-64 items-center justify-center overflow-auto rounded-lg border bg-white p-2">
                  <img
                    src={layoutUrl}
                    alt={bi(sheet.labelMl, `${sheet.labelEn} cutting layout`)}
                    className="h-auto w-full max-w-3xl object-contain"
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

           {result.pieces.length > 0 ? (
        <div>
          <h4 className="mb-2 font-semibold text-foreground">
            {bi("SVG ഡയഗ്രങ്ങൾ", "SVG Diagrams")}
          </h4>
          <p className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
            {bi(
              "ഈ ആകൃതികൾ അളവുകളെ അടിസ്ഥാനമാക്കിയുള്ള ദൃശ്യ ഗൈഡുകളാണ്; പ്രൊഡക്ഷൻ കട്ടിംഗിന് മുമ്പ് പാറ്റേൺ വിദഗ്ധൻ സാമ്പിൾ തുണിയിൽ പരിശോധിക്കണം.",
              "These proportion-based shapes are visual guides, not production-validated patterns. A pattern expert must check fit on sample fabric before production cutting.",
            )}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {result.pieces.map((calculatedPiece) => {
              const diagramConfig =
                pieces.find((piece) => piece.id === calculatedPiece.pieceId)?.diagramConfig ?? {};
              const svg = generatePieceSvg(calculatedPiece, {
                showGrid,
                includeDimensions,
                showPointScales,
                showRulers,
                showCalibrationSquare: true,
                diagramConfig,
              });

              const pieceSketch = sketchesByPieceId[calculatedPiece.pieceId] ?? EMPTY_SKETCH;
const rawPreviewUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const previewUrl = hasSketchContent(pieceSketch)
  ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(injectSketchIntoSvg(svg, pieceSketch))}`
  : rawPreviewUrl;

              return (
                <article
                  key={calculatedPiece.pieceId}
                  className="min-w-0 rounded-xl border bg-background p-3"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h5 className="truncate font-semibold text-foreground">
                        {calculatedPiece.nameMl}{" "}
                        <span className="text-muted-foreground">· {calculatedPiece.nameEn}</span>
                      </h5>
                      <p className="font-mono text-xs text-muted-foreground">
                        {calculatedPiece.code}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="shrink-0"
                      aria-label={bi(
                        "SVG ഡൗൺലോഡ് ചെയ്യുക",
                        `Download SVG for ${calculatedPiece.code}`,
                      )}
                      onClick={() =>
                                               downloadPieceSvg(
                          calculatedPiece,
                          showGrid,
                          includeDimensions,
                          showPointScales,
                          showRulers,
                          diagramConfig,
                          pieceSketch,
                        )

                      }
                    >
                      <Download className="size-4" /> {bi("ഡൗൺലോഡ്", "Download SVG")}
                    </Button>
                  </div>

                  <button
                    type="button"
                                       onClick={() => openPiecePopup(calculatedPiece, diagramConfig, svg, rawPreviewUrl)}

                    aria-label={bi(
                      `${calculatedPiece.nameMl} ഡയഗ്രം വലുതാക്കി കാണുക`,
                      `Expand ${calculatedPiece.code} diagram`,
                    )}
                    className="group relative flex min-h-64 w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-lg border bg-white p-2 text-left transition-colors hover:border-primary/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <img
                      src={previewUrl}
                      alt={bi(calculatedPiece.nameMl, `${calculatedPiece.code} pattern diagram`)}
                      className="h-auto max-h-[34rem] w-full object-contain"
                    />
                    <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border bg-background/90 px-2 py-1 text-xs font-medium text-foreground shadow-sm opacity-90 transition-opacity group-hover:opacity-100">
                      <Maximize2 className="size-3.5" />
                      {bi("വലുതാക്കുക", "Expand")}
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      <Dialog
        open={expandedPiece !== null}
        onOpenChange={(open) => {
          if (!open) setExpandedPiece(null);
        }}
      >
        <DialogContent className="flex max-h-[92vh] max-w-5xl flex-col gap-3 p-4 sm:p-6">
          {expandedPiece ? (
            <>
              <DialogHeader className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <DialogTitle className="truncate">
                    {expandedPiece.piece.nameMl}{" "}
                    <span className="text-muted-foreground">· {expandedPiece.piece.nameEn}</span>
                  </DialogTitle>
                  <p className="font-mono text-xs text-muted-foreground">
                    {expandedPiece.piece.code} · {expandedPiece.piece.unit}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-md border bg-muted/40 p-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={bi("ചെറുതാക്കുക", "Zoom out")}
                      disabled={popupZoom <= 0.5}
                      onClick={() =>
                        setPopupZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                      }
                    >
                      <ZoomOut className="size-4" />
                    </Button>
                    <span className="min-w-12 text-center font-mono text-xs font-medium text-foreground">
                      {Math.round(popupZoom * 100)}%
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={bi("വലുതാക്കുക", "Zoom in")}
                      disabled={popupZoom >= 3}
                      onClick={() =>
                        setPopupZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
                      }
                    >
                      <ZoomIn className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={bi("സാധാരണ വലിപ്പം", "Reset zoom")}
                      onClick={() => setPopupZoom(1)}
                    >
                      <RotateCcw className="size-3.5" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                                       onClick={() =>
                      downloadPieceSvg(
                        expandedPiece.piece,
                        showGrid,
                        includeDimensions,
                        showPointScales,
                        showRulers,
                        expandedPiece.diagramConfig,
                        activeSketch,
                      )
                    }

                  >
                    <Download className="size-4" /> {bi("ഡൗൺലോഡ്", "Download SVG")}
                  </Button>
                </div>
              </DialogHeader>
              <SvgSketchToolbar
                tool={sketchTool}
                onToolChange={setSketchTool}
                textColor={sketchTextColor}
                onTextColorChange={setSketchTextColor}
                selectedLineIsCurved={Boolean(
                  selectedLine && (selectedLine.cx !== undefined || selectedLine.cy !== undefined),
                )}
                hasSelection={selectedSketchId !== null}
                canUndo={activeHistory.length > 0}
                hasAnySketch={hasSketchContent(activeSketch)}
                onStraightenSelected={handleStraightenSelected}
                onDeleteSelected={handleDeleteSelected}
                onUndo={handleUndoSketch}
                onClear={handleClearSketch}
              />

              <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-white p-4">
                <SvgSketchCanvas
                  previewUrl={expandedPiece.previewUrl}
                  alt={bi(
                    expandedPiece.piece.nameMl,
                    `${expandedPiece.piece.code} pattern diagram`,
                  )}
                  viewBox={expandedPiece.viewBox}
                  zoom={popupZoom}
                  tool={sketchTool}
                  textColor={sketchTextColor}
                  sketch={activeSketch}
                  selectedId={selectedSketchId}
                  onSelect={setSelectedSketchId}
                  onChange={updateActiveSketch}
                />
              </div>

              <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-white p-4">
                <img
                  src={expandedPiece.previewUrl}
                  alt={bi(
                    expandedPiece.piece.nameMl,
                    `${expandedPiece.piece.code} pattern diagram`,
                  )}
                  style={{ width: `${popupZoom * 100}%`, maxWidth: "none" }}
                  className="mx-auto block h-auto"
                />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
