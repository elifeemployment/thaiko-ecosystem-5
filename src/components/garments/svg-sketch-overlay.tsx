import {
  MousePointer2,
  Pencil,
  Spline,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bi } from "@/lib/bilingual";

export type SketchColor = "red" | "green";
export type SketchTool = "select" | "line-red" | "line-green" | "text";

export interface SketchLine {
  id: string;
  color: SketchColor;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Optional quadratic Bezier control point. When omitted, the line is straight. */
  cx?: number;
  cy?: number;
}

export interface SketchText {
  id: string;
  color: SketchColor;
  x: number;
  y: number;
  text: string;
}

export interface PieceSketch {
  lines: SketchLine[];
  texts: SketchText[];
}

export const EMPTY_SKETCH: PieceSketch = { lines: [], texts: [] };

const COLOR_HEX: Record<SketchColor, string> = {
  red: "#dc2626",
  green: "#16a34a",
};

function escapeXml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(1) : "0";
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function hasSketchContent(sketch: PieceSketch | undefined): boolean {
  return Boolean(sketch && (sketch.lines.length > 0 || sketch.texts.length > 0));
}

export function parseSvgViewBox(svg: string): { width: number; height: number } {
  const match = svg.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/i);
  const width = match?.[1] ? Number(match[1]) : 500;
  const height = match?.[2] ? Number(match[2]) : 500;
  return {
    width: Number.isFinite(width) && width > 0 ? width : 500,
    height: Number.isFinite(height) && height > 0 ? height : 500,
  };
}

/** Appends red/green sketch lines, curves, and text notes directly into an SVG string for download. */
export function injectSketchIntoSvg(svg: string, sketch: PieceSketch | undefined): string {
  if (!hasSketchContent(sketch) || !sketch) return svg;
  const closeIdx = svg.lastIndexOf("</svg>");
  if (closeIdx === -1) return svg;

  const parts: string[] = [`  <g data-layer="manual-sketch">`];

  for (const line of sketch.lines) {
    const stroke = COLOR_HEX[line.color];
    const d =
      line.cx !== undefined && line.cy !== undefined
        ? `M ${fmt(line.x1)} ${fmt(line.y1)} Q ${fmt(line.cx)} ${fmt(line.cy)} ${fmt(line.x2)} ${fmt(line.y2)}`
        : `M ${fmt(line.x1)} ${fmt(line.y1)} L ${fmt(line.x2)} ${fmt(line.y2)}`;
    parts.push(
      `    <path d="${d}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`,
    );
  }

  for (const item of sketch.texts) {
    const fill = COLOR_HEX[item.color];
    parts.push(
      `    <text x="${fmt(item.x)}" y="${fmt(item.y)}" font-family="sans-serif" font-size="11" font-weight="700" fill="${fill}">${escapeXml(item.text)}</text>`,
    );
  }

  parts.push(`  </g>`);
  return `${svg.slice(0, closeIdx)}${parts.join("\n")}\n${svg.slice(closeIdx)}`;
}

interface SvgSketchToolbarProps {
  tool: SketchTool;
  onToolChange: (tool: SketchTool) => void;
  textColor: SketchColor;
  onTextColorChange: (color: SketchColor) => void;
  selectedLineIsCurved: boolean;
  hasSelection: boolean;
  canUndo: boolean;
  hasAnySketch: boolean;
  onStraightenSelected: () => void;
  onDeleteSelected: () => void;
  onUndo: () => void;
  onClear: () => void;
}

export function SvgSketchToolbar({
  tool,
  onToolChange,
  textColor,
  onTextColorChange,
  selectedLineIsCurved,
  hasSelection,
  canUndo,
  hasAnySketch,
  onStraightenSelected,
  onDeleteSelected,
  onUndo,
  onClear,
}: SvgSketchToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2">
      <div className="flex flex-wrap items-center gap-1">
        <Button
          type="button"
          size="sm"
          variant={tool === "select" ? "default" : "outline"}
          className="h-8 gap-1.5"
          onClick={() => onToolChange("select")}
        >
          <MousePointer2 className="size-3.5" />
          {bi("തിരഞ്ഞെടുക്കുക / വളവ്", "Select / Curve")}
        </Button>

        <Button
          type="button"
          size="sm"
          variant={tool === "line-red" ? "default" : "outline"}
          className="h-8 gap-1.5"
          onClick={() => onToolChange("line-red")}
        >
          <Pencil className="size-3.5" style={{ color: tool === "line-red" ? "currentColor" : COLOR_HEX.red }} />
          {bi("ചുവപ്പ് വര", "Red Line")}
        </Button>

        <Button
          type="button"
          size="sm"
          variant={tool === "line-green" ? "default" : "outline"}
          className="h-8 gap-1.5"
          onClick={() => onToolChange("line-green")}
        >
          <Pencil className="size-3.5" style={{ color: tool === "line-green" ? "currentColor" : COLOR_HEX.green }} />
          {bi("പച്ച വര", "Green Line")}
        </Button>

        <Button
          type="button"
          size="sm"
          variant={tool === "text" ? "default" : "outline"}
          className="h-8 gap-1.5"
          onClick={() => onToolChange("text")}
        >
          <Type className="size-3.5" />
          {bi("ടെക്സ്റ്റ് ചേർക്കുക", "Add Text")}
        </Button>
      </div>

      {tool === "text" ? (
        <div className="flex items-center gap-1 border-l pl-2">
          <Button
            type="button"
            size="sm"
            variant={textColor === "red" ? "default" : "outline"}
            className="h-8 px-2 text-xs"
            onClick={() => onTextColorChange("red")}
          >
            <span
              className="mr-1 inline-block size-2.5 rounded-full"
              style={{ backgroundColor: COLOR_HEX.red }}
            />
            {bi("ചുവപ്പ്", "Red")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={textColor === "green" ? "default" : "outline"}
            className="h-8 px-2 text-xs"
            onClick={() => onTextColorChange("green")}
          >
            <span
              className="mr-1 inline-block size-2.5 rounded-full"
              style={{ backgroundColor: COLOR_HEX.green }}
            />
            {bi("പച്ച", "Green")}
          </Button>
        </div>
      ) : null}

      <div className="ml-auto flex flex-wrap items-center gap-1">
        {selectedLineIsCurved ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            onClick={onStraightenSelected}
          >
            <Spline className="size-3.5" />
            {bi("നേർവരയാക്കുക", "Straighten")}
          </Button>
        ) : null}
        {hasSelection ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1 text-destructive"
            onClick={onDeleteSelected}
          >
            <Trash2 className="size-3.5" />
            {bi("നീക്കം ചെയ്യുക", "Delete")}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 className="size-3.5" />
          {bi("പിന്നോട്ട്", "Undo")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 text-xs text-muted-foreground"
          disabled={!hasAnySketch}
          onClick={onClear}
        >
          {bi("എല്ലാം മായ്ക്കുക", "Clear")}
        </Button>
      </div>

      <p className="w-full text-xs text-muted-foreground">
        {tool === "select"
          ? bi(
              "ഒരു വരയിൽ ക്ലിക്ക് ചെയ്ത് നടുവിലെ പോയിന്റ് വലിച്ചാൽ വളവാക്കി മാറ്റാം. ടെക്സ്റ്റ് വലിച്ചു നീക്കാം.",
              "Click a line and drag its middle handle to bend it into a curve. Drag text notes to move them.",
            )
          : tool === "text"
            ? bi(
                "ഡയഗ്രത്തിൽ ടെക്സ്റ്റ് ചേർക്കേണ്ട സ്ഥലത്ത് ക്ലിക്ക് ചെയ്യുക.",
                "Click anywhere on the diagram to place a text note.",
              )
            : bi(
                "ആദ്യ പോയിന്റിൽ ക്ലിക്ക് ചെയ്യുക, തുടർന്ന് രണ്ടാമത്തെ പോയിന്റിൽ ക്ലിക്ക് ചെയ്ത് വര വരയ്ക്കുക.",
                "Click the start point, then click the end point to draw a line.",
              )}
      </p>
    </div>
  );
}

type DragState =
  | { kind: "line-curve"; id: string }
  | { kind: "line-p1"; id: string }
  | { kind: "line-p2"; id: string }
  | { kind: "text"; id: string; offsetX: number; offsetY: number };

interface SvgSketchCanvasProps {
  previewUrl: string;
  alt: string;
  viewBox: { width: number; height: number };
  zoom: number;
  tool: SketchTool;
  textColor: SketchColor;
  sketch: PieceSketch;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (next: PieceSketch, recordHistory?: boolean) => void;
}

export function SvgSketchCanvas({
  previewUrl,
  alt,
  viewBox,
  zoom,
  tool,
  textColor,
  sketch,
  selectedId,
  onSelect,
  onChange,
}: SvgSketchCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pendingStart, setPendingStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [pendingTextPos, setPendingTextPos] = useState<{ x: number; y: number } | null>(null);
  const [draftText, setDraftText] = useState("");

  const getSvgPoint = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const local = pt.matrixTransform(ctm.inverse());
    return {
      x: Math.max(0, Math.min(viewBox.width, Number(local.x.toFixed(1)))),
      y: Math.max(0, Math.min(viewBox.height, Number(local.y.toFixed(1)))),
    };
  };

  const handleBackgroundPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const pt = getSvgPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (tool === "line-red" || tool === "line-green") {
      const color: SketchColor = tool === "line-red" ? "red" : "green";
      if (!pendingStart) {
        setPendingStart(pt);
        setHoverPoint(pt);
      } else {
        const newLine: SketchLine = {
          id: makeId("line"),
          color,
          x1: pendingStart.x,
          y1: pendingStart.y,
          x2: pt.x,
          y2: pt.y,
        };
        onChange({ ...sketch, lines: [...sketch.lines, newLine] }, true);
        onSelect(newLine.id);
        setPendingStart(null);
        setHoverPoint(null);
      }
      return;
    }

    if (tool === "text") {
      setPendingTextPos(pt);
      setDraftText("");
      return;
    }

    if (e.target === svgRef.current) {
      onSelect(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getSvgPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (pendingStart && (tool === "line-red" || tool === "line-green")) {
      setHoverPoint(pt);
    }

    if (!drag) return;

    if (drag.kind === "line-curve") {
      onChange(
        {
          ...sketch,
          lines: sketch.lines.map((line) =>
            line.id === drag.id ? { ...line, cx: pt.x, cy: pt.y } : line,
          ),
        },
        false,
      );
      return;
    }

    if (drag.kind === "line-p1") {
      onChange(
        {
          ...sketch,
          lines: sketch.lines.map((line) =>
            line.id === drag.id ? { ...line, x1: pt.x, y1: pt.y } : line,
          ),
        },
        false,
      );
      return;
    }

    if (drag.kind === "line-p2") {
      onChange(
        {
          ...sketch,
          lines: sketch.lines.map((line) =>
            line.id === drag.id ? { ...line, x2: pt.x, y2: pt.y } : line,
          ),
        },
        false,
      );
      return;
    }

    if (drag.kind === "text") {
      onChange(
        {
          ...sketch,
          texts: sketch.texts.map((item) =>
            item.id === drag.id
              ? { ...item, x: pt.x - drag.offsetX, y: pt.y - drag.offsetY }
              : item,
          ),
        },
        false,
      );
    }
  };

  const handlePointerUp = () => {
    if (drag) setDrag(null);
  };

  const startHandleDrag = (e: React.PointerEvent, nextDrag: DragState) => {
    e.stopPropagation();
    onSelect(nextDrag.id);
    onChange(sketch, true); // snapshot before dragging so Undo restores pre-drag state
    setDrag(nextDrag);
  };

  const commitText = () => {
    const trimmed = draftText.trim();
    if (!pendingTextPos || !trimmed) {
      setPendingTextPos(null);
      setDraftText("");
      return;
    }
    const newText: SketchText = {
      id: makeId("text"),
      color: textColor,
      x: pendingTextPos.x,
      y: pendingTextPos.y,
      text: trimmed,
    };
    onChange({ ...sketch, texts: [...sketch.texts, newText] }, true);
    onSelect(newText.id);
    setPendingTextPos(null);
    setDraftText("");
  };

  const lineCursor =
    tool === "line-red" || tool === "line-green"
      ? "crosshair"
      : tool === "text"
        ? "text"
        : "default";

  return (
    <div className="flex flex-col gap-2">
      {pendingTextPos ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-background p-2 shadow-sm">
          <span
            className="inline-block size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: COLOR_HEX[textColor] }}
          />
          <Input
            autoFocus
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitText();
              if (e.key === "Escape") {
                setPendingTextPos(null);
                setDraftText("");
              }
            }}
            placeholder={bi("ടെക്സ്റ്റ് ടൈപ്പ് ചെയ്യുക...", "Type note text...")}
            className="h-8 flex-1"
          />
          <Button type="button" size="sm" className="h-8" onClick={commitText}>
            {bi("ചേർക്കുക", "Place")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => {
              setPendingTextPos(null);
              setDraftText("");
            }}
          >
            {bi("റദ്ദാക്കുക", "Cancel")}
          </Button>
        </div>
      ) : null}

      <div
        className="relative mx-auto block"
        style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
      >
        <img
          src={previewUrl}
          alt={alt}
          draggable={false}
          className="block h-auto w-full select-none"
        />

        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
          className="absolute inset-0 h-full w-full touch-none"
          style={{ cursor: lineCursor }}
          onPointerDown={handleBackgroundPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onContextMenu={(e) => {
            if (pendingStart) {
              e.preventDefault();
              setPendingStart(null);
              setHoverPoint(null);
            }
          }}
        >
          {/* Live preview while placing a point-to-point line */}
          {pendingStart && hoverPoint && (tool === "line-red" || tool === "line-green") ? (
            <g pointerEvents="none">
              <line
                x1={pendingStart.x}
                y1={pendingStart.y}
                x2={hoverPoint.x}
                y2={hoverPoint.y}
                stroke={tool === "line-red" ? COLOR_HEX.red : COLOR_HEX.green}
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              <circle
                cx={pendingStart.x}
                cy={pendingStart.y}
                r="4"
                fill={tool === "line-red" ? COLOR_HEX.red : COLOR_HEX.green}
              />
            </g>
          ) : null}

          {/* Saved lines & curves */}
          {sketch.lines.map((line) => {
            const stroke = COLOR_HEX[line.color];
            const isSelected = line.id === selectedId;
            const midX = line.cx ?? (line.x1 + line.x2) / 2;
            const midY = line.cy ?? (line.y1 + line.y2) / 2;
            const d =
              line.cx !== undefined && line.cy !== undefined
                ? `M ${line.x1} ${line.y1} Q ${line.cx} ${line.cy} ${line.x2} ${line.y2}`
                : `M ${line.x1} ${line.y1} L ${line.x2} ${line.y2}`;

            return (
              <g key={line.id}>
                {/* Wider invisible hit target for easy tapping/clicking */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                  style={{ cursor: tool === "select" ? "pointer" : lineCursor }}
                  onPointerDown={(e) => {
                    if (tool !== "select") return;
                    e.stopPropagation();
                    onSelect(line.id);
                  }}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isSelected ? "2.6" : "2"}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />

                {isSelected && tool === "select" ? (
                  <g>
                    {line.cx !== undefined && line.cy !== undefined ? (
                      <g pointerEvents="none" stroke={stroke} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.6">
                        <line x1={line.x1} y1={line.y1} x2={midX} y2={midY} />
                        <line x1={line.x2} y1={line.y2} x2={midX} y2={midY} />
                      </g>
                    ) : null}
                    <circle
                      cx={line.x1}
                      cy={line.y1}
                      r="5"
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth="2"
                      style={{ cursor: "grab" }}
                      onPointerDown={(e) => startHandleDrag(e, { kind: "line-p1", id: line.id })}
                    />
                    <circle
                      cx={line.x2}
                      cy={line.y2}
                      r="5"
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth="2"
                      style={{ cursor: "grab" }}
                      onPointerDown={(e) => startHandleDrag(e, { kind: "line-p2", id: line.id })}
                    />
                    {/* Curve control handle (drag to bend line into a curve) */}
                    <circle
                      cx={midX}
                      cy={midY}
                      r="6"
                      fill={stroke}
                      stroke="#ffffff"
                      strokeWidth="2"
                      style={{ cursor: "move" }}
                      onPointerDown={(e) => startHandleDrag(e, { kind: "line-curve", id: line.id })}
                    />
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Saved text notes */}
          {sketch.texts.map((item) => {
            const isSelected = item.id === selectedId;
            return (
              <text
                key={item.id}
                x={item.x}
                y={item.y}
                fontFamily="sans-serif"
                fontSize="11"
                fontWeight="700"
                fill={COLOR_HEX[item.color]}
                style={{
                  cursor: tool === "select" ? "move" : lineCursor,
                  userSelect: "none",
                  paintOrder: "stroke",
                }}
                stroke={isSelected ? "#0f172a" : "#ffffff"}
                strokeWidth={isSelected ? "1.2" : "2.5"}
                onPointerDown={(e) => {
                  if (tool !== "select") return;
                  const pt = getSvgPoint(e.clientX, e.clientY);
                  if (!pt) return;
                  startHandleDrag(e, {
                    kind: "text",
                    id: item.id,
                    offsetX: pt.x - item.x,
                    offsetY: pt.y - item.y,
                  });
                }}
              >
                {item.text}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
