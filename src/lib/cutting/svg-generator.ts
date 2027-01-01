import { formatCalculatedValue } from "./formula-parser";
import type { CalculatedPiece } from "./engine";
import type { DiagramSilhouette, PatternDiagramConfig, PieceType } from "./types";

export interface SvgOptions {
  /** Pixels per output unit (inch or cm) for the diagram body. */
  scalePxPerUnit?: number;
  maxWidthPx?: number;
  maxHeightPx?: number;
  paddingPx?: number;
  showGrid?: boolean;
  includeDimensions?: boolean;
  /** Lettered markers on the key measurement points, with a legend of their values. Default: true. */
  showPointScales?: boolean;
  /** Printable calibration square (1 inch or 5 cm) drawn at the diagram's scale. Default: true. */
  showCalibrationSquare?: boolean;
  /** Scale rulers along the top and left edge of the piece, in the piece's unit. Default: false. */
  showRulers?: boolean;
  /**
   * When true the SVG carries physical width/height (in / cm), so printing it at 100%
   * gives a true-size pattern. Use for downloads; on-screen previews stay in pixels.
   */
  actualSize?: boolean;
  diagramConfig?: PatternDiagramConfig | undefined;
}

export interface PointScale {
  /** Marker letter shown on the diagram and in the legend. */
  marker: string;
  labelEn: string;
  labelMl: string;
  /** Value in the piece's unit, or null when the piece has no calculated size. */
  value: number | null;
  /** "rule" = taken from a drafting rule, "net" = the piece's calculated size, "guide" = proportional estimate. */
  source: "rule" | "net" | "guide";
  /** Marker position in SVG pixels. */
  x: number;
  y: number;
}

type ResolvedSilhouette = Exclude<DiagramSilhouette, "auto">;

interface Point {
  x: number;
  y: number;
}

interface AllowanceLabel {
  x: number;
  y: number;
  text: string;
  rotate?: number;
  anchor?: "start" | "middle" | "end";
}

interface CenterLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  labelX?: number;
  labelY?: number;
  labelAnchor?: "start" | "middle" | "end";
}

interface ShapeGeometry {
  silhouette: ResolvedSilhouette;
  stitchPath: string;
  cutPath: string;
  notches: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  centerLines: CenterLine[];
  allowanceLabels: AllowanceLabel[];
  /** Optional vertical span for the left-edge fold line and bracket. */
  foldSpan?: { top: number; bottom: number };
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function fmt(n: number): string {
  return n.toFixed(1);
}

function foldLabel(fold: CalculatedPiece["foldRequirement"]): string | null {
  switch (fold) {
    case "center_fold":
      return "FOLD / മടക്ക് (Center)";
    case "bias_fold":
      return "FOLD / മടക്ക് (Bias)";
    case "edge_fold":
      return "FOLD / മടക്ക് (Edge)";
    case "none":
    default:
      return null;
  }
}

export function resolveSilhouette(
  pieceType: PieceType,
  configured?: DiagramSilhouette,
): ResolvedSilhouette {
  if (configured && configured !== "auto") return configured;

  switch (pieceType) {
    case "front_body":
    case "back_body":
    case "lining":
      return "bodice";
    case "sleeve_left":
    case "sleeve_right":
      return "sleeve";
    case "bottom":
      return "bottom";
    case "front_neck":
    case "back_neck":
    case "cuff":
    case "collar":
    case "custom":
    default:
      return "rectangle";
  }
}

function tickAt(p: Point, dx: number, dy: number, len = 6) {
  const mag = Math.hypot(dx, dy) || 1;
  const nx = dx / mag;
  const ny = dy / mag;
  return { x1: p.x, y1: p.y, x2: p.x + nx * len, y2: p.y + ny * len };
}

function cubicAt(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t2 * t * p3.x,
    y: u2 * u * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t2 * t * p3.y,
  };
}

function cubicTangent(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  return {
    x:
      3 * u * u * (p1.x - p0.x) +
      6 * u * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x),
    y:
      3 * u * u * (p1.y - p0.y) +
      6 * u * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y),
  };
}

/** Outward perpendicular notch placed directly on a cubic Bézier curve. */
function notchOnCubic(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number,
  side: 1 | -1,
  len = 6,
) {
  const p = cubicAt(p0, p1, p2, p3, t);
  const tan = cubicTangent(p0, p1, p2, p3, t);
  // Rotate tangent 90° to get normal; side flips inward/outward
  return tickAt(p, tan.y * side, -tan.x * side, len);
}

function buildRectangleGeometry(
  x: number,
  y: number,
  w: number,
  h: number,
  ox: number,
  oy: number,
  ow: number,
  oh: number,
  seamText: string,
  hemText: string,
  isFolded: boolean,
): ShapeGeometry {
  const stitchPath = `M ${fmt(x)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y + h)} L ${fmt(x)} ${fmt(y + h)} Z`;
  const cutPath = `M ${fmt(ox)} ${fmt(oy)} L ${fmt(ox + ow)} ${fmt(oy)} L ${fmt(ox + ow)} ${fmt(oy + oh)} L ${fmt(ox)} ${fmt(oy + oh)} Z`;

  return {
    silhouette: "rectangle",
    stitchPath,
    cutPath,
    notches: isFolded
      ? [
          tickAt({ x: x + w, y: y + h * 0.5 }, 1, 0),
          tickAt({ x: x + w * 0.5, y: y + h }, 0, 1),
        ]
      : [
          tickAt({ x, y: y + h * 0.5 }, -1, 0),
          tickAt({ x: x + w, y: y + h * 0.5 }, 1, 0),
        ],
    centerLines: [],
    allowanceLabels: [
      { x: ox + ow / 2, y: oy - 6, text: seamText },
      { x: x + w / 2, y: y + h - 5, text: hemText },
    ],
    foldSpan: { top: oy, bottom: oy + oh },
  };
}

function buildBodiceGeometry(
  x: number,
  y: number,
  w: number,
  h: number,
  sideLeft: number,
  sideRight: number,
  topSeam: number,
  bottomHem: number,
  pieceType: PieceType,
  seamText: string,
  hemText: string,
  isFolded: boolean,
): ShapeGeometry {
  const isBack = pieceType === "back_body";
  const neckW = w * 0.3;
  const neckDepth = h * (isBack ? 0.045 : 0.095);
  const shoulderEnd: Point = { x: x + w * 0.74, y: y + h * 0.03 };
  const armholeY = y + h * 0.24;
  const underarm: Point = { x: x + w, y: armholeY };
  const waistY = y + h * 0.48;
  const waistX = x + w * 0.9;
  const hipY = y + h * 0.72;
  const hipX = x + w;
  const hemY = y + h;
  const hemX = x + w * 0.98;

  // Armhole cubic control points: drop cleanly from shoulder tip, then curve into underarm
  const armC1: Point = {
    x: shoulderEnd.x - w * (isBack ? 0.005 : 0.025),
    y: shoulderEnd.y + (armholeY - shoulderEnd.y) * 0.6,
  };
  const armC2: Point = {
    x: x + w * 0.79,
    y: armholeY,
  };

  const stitchPath = [
    `M ${fmt(x)} ${fmt(y + neckDepth)}`,
    // Neckline curve
    `Q ${fmt(x + neckW * 0.78)} ${fmt(y + neckDepth * 0.95)} ${fmt(x + neckW)} ${fmt(y)}`,
    // Shoulder slope
    `L ${fmt(shoulderEnd.x)} ${fmt(shoulderEnd.y)}`,
    // Armhole curve
    `C ${fmt(armC1.x)} ${fmt(armC1.y)} ${fmt(armC2.x)} ${fmt(armC2.y)} ${fmt(underarm.x)} ${fmt(underarm.y)}`,
    // Waist inward taper
    `Q ${fmt(x + w * 0.94)} ${fmt((armholeY + waistY) / 2)} ${fmt(waistX)} ${fmt(waistY)}`,
    // Hip curve
    `Q ${fmt(x + w * 0.99)} ${fmt((waistY + hipY) / 2)} ${fmt(hipX)} ${fmt(hipY)}`,
    // Side to hem
    `L ${fmt(hemX)} ${fmt(hemY)}`,
    // Hem line back to fold/center
    `L ${fmt(x)} ${fmt(hemY)}`,
    "Z",
  ].join(" ");

  const ox = x - sideLeft;
  const oy = y - topSeam;
  const foldTop = y + neckDepth - topSeam;

  const cutPath = [
    `M ${fmt(ox)} ${fmt(foldTop)}`,
    `Q ${fmt(x + neckW * 0.78 + sideRight * 0.25)} ${fmt(y + neckDepth * 0.95 - topSeam)} ${fmt(x + neckW)} ${fmt(oy)}`,
    `L ${fmt(shoulderEnd.x + sideRight * 0.55)} ${fmt(shoulderEnd.y - topSeam)}`,
    `C ${fmt(armC1.x + sideRight * 0.5)} ${fmt(armC1.y - topSeam * 0.35)} ${fmt(armC2.x + sideRight * 0.6)} ${fmt(armC2.y - topSeam * 0.75)} ${fmt(underarm.x + sideRight)} ${fmt(underarm.y - topSeam * 0.65)}`,
    `Q ${fmt(x + w * 0.94 + sideRight)} ${fmt((armholeY + waistY) / 2)} ${fmt(waistX + sideRight)} ${fmt(waistY)}`,
    `Q ${fmt(x + w * 0.99 + sideRight)} ${fmt((waistY + hipY) / 2)} ${fmt(hipX + sideRight)} ${fmt(hipY)}`,
    `L ${fmt(hemX + sideRight)} ${fmt(hemY + bottomHem)}`,
    `L ${fmt(ox)} ${fmt(hemY + bottomHem)}`,
    "Z",
  ].join(" ");

  const shoulderMidX = (x + neckW + shoulderEnd.x) / 2;
  const shoulderMidY = (y + shoulderEnd.y) / 2;
  const armholeNotch = notchOnCubic(
    shoulderEnd,
    armC1,
    armC2,
    underarm,
    isBack ? 0.52 : 0.56,
    1,
    6,
  );

  return {
    silhouette: "bodice",
    stitchPath,
    cutPath,
    notches: [
      tickAt({ x: x + neckW, y }, 0, -1),
      armholeNotch,
      tickAt({ x: waistX, y: waistY }, 1, 0),
      tickAt({ x: hipX, y: hipY }, 1, 0),
    ],
    centerLines: [
      {
        x1: x,
        y1: y + neckDepth,
        x2: x,
        y2: hemY,
        label: isBack ? "CB" : "CF",
        labelX: isFolded ? x + 8 : x - 8,
        labelY: y + neckDepth + 14,
        labelAnchor: isFolded ? "start" : "end",
      },
    ],
    allowanceLabels: [
      // Place shoulder SA cleanly above the cut line
      { x: shoulderMidX, y: shoulderMidY - topSeam - 6, text: seamText },
      // Side SA clear of waist curve
      { x: x + w + sideRight + 10, y: waistY, text: seamText, rotate: 90 },
      // Hem label neatly inside hem line
      { x: x + w * 0.5, y: hemY - 5, text: hemText },
    ],
    foldSpan: { top: foldTop, bottom: hemY + bottomHem },
  };
}

function buildSleeveGeometry(
  x: number,
  y: number,
  w: number,
  h: number,
  sideLeft: number,
  sideRight: number,
  topSeam: number,
  bottomHem: number,
  seamText: string,
  hemText: string,
): ShapeGeometry {
  const capH = h * 0.24;
  const wristHalf = w * 0.3;
  const midX = x + w / 2;
  const wristLeft = midX - wristHalf;
  const wristRight = midX + wristHalf;
  const hemY = y + h;

  const leftStart: Point = { x, y: y + capH };
  const leftC1: Point = { x: x + w * 0.14, y: y + capH * 0.96 };
  const leftC2: Point = { x: x + w * 0.24, y };
  const crown: Point = { x: midX, y };
  const rightC1: Point = { x: x + w * 0.76, y };
  const rightC2: Point = { x: x + w * 0.86, y: y + capH * 0.96 };
  const rightEnd: Point = { x: x + w, y: y + capH };

  const stitchPath = [
    `M ${fmt(leftStart.x)} ${fmt(leftStart.y)}`,
    `C ${fmt(leftC1.x)} ${fmt(leftC1.y)} ${fmt(leftC2.x)} ${fmt(leftC2.y)} ${fmt(crown.x)} ${fmt(crown.y)}`,
    `C ${fmt(rightC1.x)} ${fmt(rightC1.y)} ${fmt(rightC2.x)} ${fmt(rightC2.y)} ${fmt(rightEnd.x)} ${fmt(rightEnd.y)}`,
    `L ${fmt(wristRight)} ${fmt(hemY)}`,
    `L ${fmt(wristLeft)} ${fmt(hemY)}`,
    "Z",
  ].join(" ");

  const ox = x - sideLeft;
  const oy = y - topSeam;
  const cutPath = [
    `M ${fmt(ox)} ${fmt(y + capH - topSeam * 0.5)}`,
    `C ${fmt(leftC1.x - sideLeft * 0.5)} ${fmt(leftC1.y - topSeam)} ${fmt(leftC2.x - sideLeft * 0.3)} ${fmt(oy)} ${fmt(midX)} ${fmt(oy)}`,
    `C ${fmt(rightC1.x + sideRight * 0.3)} ${fmt(oy)} ${fmt(rightC2.x + sideRight * 0.5)} ${fmt(rightC2.y - topSeam)} ${fmt(rightEnd.x + sideRight)} ${fmt(rightEnd.y - topSeam * 0.5)}`,
    `L ${fmt(wristRight + sideRight)} ${fmt(hemY + bottomHem)}`,
    `L ${fmt(wristLeft - sideLeft)} ${fmt(hemY + bottomHem)}`,
    "Z",
  ].join(" ");

  return {
    silhouette: "sleeve",
    stitchPath,
    cutPath,
    notches: [
      tickAt(crown, 0, -1, 7),
      notchOnCubic(leftStart, leftC1, leftC2, crown, 0.52, -1, 6),
      notchOnCubic(crown, rightC1, rightC2, rightEnd, 0.46, -1, 6),
      notchOnCubic(crown, rightC1, rightC2, rightEnd, 0.54, -1, 6),
    ],
    centerLines: [
      {
        x1: midX,
        y1: y,
        x2: midX,
        y2: hemY,
        label: "CENTER",
        labelX: midX,
        labelY: y + capH * 0.72,
        labelAnchor: "middle",
      },
    ],
    allowanceLabels: [
      // Place SA above the crown cut line, clear of the stitch crown & CENTER text
      { x: midX, y: oy - 6, text: seamText },
      { x: midX, y: hemY - 5, text: hemText },
    ],
  };
}

function buildBottomGeometry(
  x: number,
  y: number,
  w: number,
  h: number,
  sideLeft: number,
  sideRight: number,
  topSeam: number,
  bottomHem: number,
  seamText: string,
  hemText: string,
): ShapeGeometry {
  const waistW = w * 0.74;
  const riseStartY = y + h * 0.1;
  const crotchY = y + h * 0.29;
  const crotchTipX = x + w;
  const kneeY = y + h * 0.62;
  const hemY = y + h;
  const ankleW = w * 0.56;
  const ankleLeft = x + w * 0.04;
  const ankleRight = ankleLeft + ankleW;
  const hipY = y + h * 0.2;

  const waistEndX = x + waistW;
  const crotchC1X = waistEndX;
  const crotchC1Y = crotchY - h * 0.04;
  const crotchC2X = waistEndX + (crotchTipX - waistEndX) * 0.35;
  const crotchC2Y = crotchY;

  const stitchPath = [
    `M ${fmt(x)} ${fmt(y)}`,
    // Waistline
    `L ${fmt(waistEndX)} ${fmt(y)}`,
    // Smooth hip-to-crotch J-curve
    `L ${fmt(waistEndX)} ${fmt(riseStartY)}`,
    `C ${fmt(crotchC1X)} ${fmt(crotchC1Y)} ${fmt(crotchC2X)} ${fmt(crotchC2Y)} ${fmt(crotchTipX)} ${fmt(crotchY)}`,
    // Inseam taper through knee to ankle
    `Q ${fmt(x + w * 0.78)} ${fmt((crotchY + kneeY) / 2)} ${fmt(ankleRight + w * 0.06)} ${fmt(kneeY)}`,
    `L ${fmt(ankleRight)} ${fmt(hemY)}`,
    // Ankle hem
    `L ${fmt(ankleLeft)} ${fmt(hemY)}`,
    // Outseam back to waist
    `L ${fmt(x)} ${fmt(hipY)}`,
    "Z",
  ].join(" ");

  const ox = x - sideLeft;
  const oy = y - topSeam;
  const cutPath = [
    `M ${fmt(ox)} ${fmt(oy)}`,
    `L ${fmt(waistEndX + sideRight)} ${fmt(oy)}`,
    `L ${fmt(waistEndX + sideRight)} ${fmt(riseStartY)}`,
    `C ${fmt(crotchC1X + sideRight)} ${fmt(crotchC1Y - topSeam * 0.3)} ${fmt(crotchC2X + sideRight)} ${fmt(crotchC2Y - topSeam * 0.5)} ${fmt(crotchTipX + sideRight)} ${fmt(crotchY)}`,
    `Q ${fmt(x + w * 0.78 + sideRight)} ${fmt((crotchY + kneeY) / 2)} ${fmt(ankleRight + w * 0.06 + sideRight)} ${fmt(kneeY)}`,
    `L ${fmt(ankleRight + sideRight)} ${fmt(hemY + bottomHem)}`,
    `L ${fmt(ankleLeft - sideLeft)} ${fmt(hemY + bottomHem)}`,
    `L ${fmt(ox)} ${fmt(hipY)}`,
    "Z",
  ].join(" ");

  const creaseTopX = x + waistW * 0.45;
  const creaseBotX = ankleLeft + ankleW * 0.5;
  const creaseLabelY = y + h * 0.16;
  const creaseT = (creaseLabelY - y) / Math.max(hemY - y, 1);
  const creaseLabelX = creaseTopX + (creaseBotX - creaseTopX) * creaseT + 6;

  return {
    silhouette: "bottom",
    stitchPath,
    cutPath,
    notches: [
      tickAt({ x: x + waistW * 0.5, y }, 0, -1),
      tickAt({ x, y: hipY }, -1, 0),
      tickAt({ x: ankleRight + w * 0.06, y: kneeY }, 1, 0),
    ],
    centerLines: [
      {
        x1: creaseTopX,
        y1: y,
        x2: creaseBotX,
        y2: hemY,
        label: "CREASE",
        labelX: creaseLabelX,
        labelY: creaseLabelY,
        labelAnchor: "start",
      },
    ],
    allowanceLabels: [
      // Place SA above the waistband cut line, well clear of CREASE
      { x: x + waistW * 0.5, y: oy - 6, text: seamText },
      { x: creaseBotX, y: hemY - 5, text: hemText },
    ],
  };
}

function buildGeometry(
  piece: CalculatedPiece,
  silhouette: ResolvedSilhouette,
  innerX: number,
  innerY: number,
  innerW: number,
  innerH: number,
  outerX: number,
  outerY: number,
  outerW: number,
  outerH: number,
  sideLeft: number,
  sideRight: number,
  topSeam: number,
  bottomHem: number,
): ShapeGeometry {
  const seamText = `SA ${formatCalculatedValue(piece.seamAllowance)} ${piece.unit}`;
  const hemText = `Hem ${formatCalculatedValue(piece.hemAllowance)} ${piece.unit}`;
  const isFolded = piece.foldRequirement !== "none";

  switch (silhouette) {
    case "bodice":
      return buildBodiceGeometry(
        innerX,
        innerY,
        innerW,
        innerH,
        sideLeft,
        sideRight,
        topSeam,
        bottomHem,
        piece.pieceType,
        seamText,
        hemText,
        isFolded,
      );
    case "sleeve":
      return buildSleeveGeometry(
        innerX,
        innerY,
        innerW,
        innerH,
        sideLeft,
        sideRight,
        topSeam,
        bottomHem,
        seamText,
        hemText,
      );
    case "bottom":
      return buildBottomGeometry(
        innerX,
        innerY,
        innerW,
        innerH,
        sideLeft,
        sideRight,
        topSeam,
        bottomHem,
        seamText,
        hemText,
      );
    case "rectangle":
    default:
      return buildRectangleGeometry(
        innerX,
        innerY,
        innerW,
        innerH,
        outerX,
        outerY,
        outerW,
        outerH,
        seamText,
        hemText,
        isFolded,
      );
  }
}

interface PointSpec {
  labelEn: string;
  labelMl: string;
  /** Position as a fraction of the net (stitch-line) box. */
  fx: number;
  fy: number;
  /** Guide value as a fraction of net width (w) and net length (l). */
  w?: number;
  l?: number;
  /** Diagonal guide value: hypot(w * netWidth, l * netLength). */
  diagonal?: boolean;
  /** Drafting-rule target that overrides the guide value when the model defines it. */
  target?: string;
  /** Fixed exact value (e.g. allowances). */
  exact?: number;
  /** True when the value is the piece's own calculated net size. */
  net?: boolean;
}

function pointSpecs(piece: CalculatedPiece, silhouette: ResolvedSilhouette): PointSpec[] {
  switch (silhouette) {
    case "bodice": {
      const neckDepth = piece.pieceType === "back_body" ? 0.045 : 0.095;
      return [
        { labelEn: "Neck width", labelMl: "കഴുത്ത് വീതി", fx: 0.3, fy: 0, w: 0.3, target: "neck_width" },
        { labelEn: "Neck depth", labelMl: "കഴുത്ത് ആഴം", fx: 0, fy: neckDepth, l: neckDepth, target: "neck_depth" },
        { labelEn: "Shoulder", labelMl: "ഷോൾഡർ", fx: 0.74, fy: 0.03, w: 0.44, l: 0.03, diagonal: true, target: "shoulder_width" },
        { labelEn: "Armhole depth", labelMl: "കൈക്കുഴി ആഴം", fx: 1, fy: 0.24, l: 0.24, target: "armhole_depth" },
        { labelEn: "Waist width", labelMl: "അരക്കെട്ട് വീതി", fx: 0.9, fy: 0.48, w: 0.9 },
        { labelEn: "Hip width", labelMl: "ഇടുപ്പ് വീതി", fx: 1, fy: 0.72, w: 1, net: true },
        { labelEn: "Total length", labelMl: "ആകെ നീളം", fx: 0.5, fy: 1, l: 1, net: true },
      ];
    }
    case "sleeve":
      return [
        { labelEn: "Cap height", labelMl: "ക്യാപ് ഉയരം", fx: 0, fy: 0.24, l: 0.24 },
        { labelEn: "Sleeve width", labelMl: "കൈ വീതി", fx: 1, fy: 0.24, w: 1, net: true },
        { labelEn: "Sleeve length", labelMl: "കൈ നീളം", fx: 0.5, fy: 1, l: 1, net: true },
        { labelEn: "Wrist opening", labelMl: "കൈ ഓപ്പണിംഗ്", fx: 0.8, fy: 1, w: 0.6 },
      ];
    case "bottom":
      return [
        { labelEn: "Waist", labelMl: "അരക്കെട്ട്", fx: 0.74, fy: 0, w: 0.74 },
        { labelEn: "Rise depth", labelMl: "റൈസ് ആഴം", fx: 1, fy: 0.29, l: 0.29 },
        { labelEn: "Knee width", labelMl: "മുട്ട് വീതി", fx: 0.66, fy: 0.62, w: 0.639 },
        { labelEn: "Bottom opening", labelMl: "ബോട്ടം ഓപ്പണിംഗ്", fx: 0.6, fy: 1, w: 0.56, target: "bottom_width" },
        { labelEn: "Total length", labelMl: "ആകെ നീളം", fx: 0.04, fy: 1, l: 1, net: true },
      ];
    case "rectangle":
    default:
      return [
        { labelEn: "Net width", labelMl: "നെറ്റ് വീതി", fx: 0.5, fy: 0, w: 1, net: true },
        { labelEn: "Net length", labelMl: "നെറ്റ് നീളം", fx: 1, fy: 0.3, l: 1, net: true },
        { labelEn: "Seam allowance", labelMl: "തയ്യൽ അലവൻസ്", fx: 0, fy: 0.3, exact: piece.seamAllowance },
        { labelEn: "Hem allowance", labelMl: "ഹെം അലവൻസ്", fx: 0.5, fy: 1, exact: piece.hemAllowance },
      ];
  }
}

/**
 * Key measurement points of a piece: where each marker sits on the drawn net shape
 * and the value it stands for. Values from drafting rules and the calculated net size
 * are exact; the rest follow the drawn proportions and are marked as guides.
 */
export function buildPointScales(
  piece: CalculatedPiece,
  silhouette: ResolvedSilhouette,
  box: { x: number; y: number; width: number; height: number },
): PointScale[] {
  const netW = piece.netWidth;
  const netL = piece.netLength;

  return pointSpecs(piece, silhouette).map((spec, index) => {
    const ruleValue = spec.target
      ? piece.dimensions.find((d) => d.targetDimension === spec.target && !d.error)?.netValue
      : undefined;

    let value: number | null;
    let source: PointScale["source"];
    if (ruleValue !== undefined) {
      value = ruleValue;
      source = "rule";
    } else if (spec.exact !== undefined) {
      value = spec.exact;
      source = "net";
    } else {
      const wPart = spec.w !== undefined ? (netW === null ? null : spec.w * netW) : 0;
      const lPart = spec.l !== undefined ? (netL === null ? null : spec.l * netL) : 0;
      if (wPart === null || lPart === null) value = null;
      else value = spec.diagonal ? Math.hypot(wPart, lPart) : wPart + lPart;
      source = spec.net ? "net" : "guide";
    }

    return {
      marker: String.fromCharCode(65 + index),
      labelEn: spec.labelEn,
      labelMl: spec.labelMl,
      value,
      source,
      x: box.x + box.width * spec.fx,
      y: box.y + box.height * spec.fy,
    };
  });
}

function physicalSize(px: number, scale: number, unit: CalculatedPiece["unit"]): string {
  return `${(px / scale).toFixed(3)}${unit === "inch" ? "in" : "cm"}`;
}

/** Smallest step from the candidates that is at least `minPx` wide at this scale. */
function rulerStep(scale: number, minPx: number, candidates: number[]): number {
  for (const step of candidates) {
    if (step * scale >= minPx) return step;
  }
  return candidates[candidates.length - 1] ?? 1;
}

/**
 * Top and left scale rulers for a single piece. Zero is the piece's top-left cut corner,
 * so a tick at N is N units (inch or cm) across or down the cut piece.
 */
function buildPieceRulers(
  unit: string,
  scale: number,
  outerX: number,
  outerY: number,
  outerW: number,
  outerH: number,
  padding: number,
  depth: number,
): string[] {
  const minor = rulerStep(scale, 4, [1, 2, 5, 10, 20, 50]);
  const major = Math.max(rulerStep(scale, 24, [1, 2, 5, 10, 20, 50, 100]), minor);
  const mid = major / 2;
  const hasMid = Number.isInteger(mid / minor) && mid > minor;
  const topY = outerY - padding + 2;
  const leftX = outerX - padding + 2;
  const topEdge = topY + depth;
  const leftEdge = leftX + depth;
  const out: string[] = [
    `<g data-layer="piece-rulers" data-unit="${unit}" font-family="sans-serif">`,
    `<g data-layer="ruler-top">`,
    `<rect x="${fmt(outerX)}" y="${fmt(topY)}" width="${fmt(outerW)}" height="${depth}" fill="#f1f5f9" stroke="#94a3b8" stroke-width="0.8" />`,
  ];
  for (let u = 0; u * scale <= outerW + 0.5; u += minor) {
    const isMajor = u % major === 0;
    const isMid = !isMajor && hasMid && u % mid === 0;
    const tick = isMajor ? 9 : isMid ? 6 : 3.5;
    const x = outerX + u * scale;
    out.push(
      `<line x1="${fmt(x)}" y1="${fmt(topEdge - tick)}" x2="${fmt(x)}" y2="${fmt(topEdge)}" stroke="${isMajor ? "#0f172a" : "#64748b"}" stroke-width="${isMajor ? "0.9" : "0.6"}" />`,
    );
    if (isMajor) {
      out.push(
        `<text x="${fmt(x + (u === 0 ? 1.5 : 0))}" y="${fmt(topY + 8)}" font-size="7.5" font-weight="600" fill="#0f172a" text-anchor="${u === 0 ? "start" : "middle"}">${u}</text>`,
      );
    }
  }
  out.push(
    `<text x="${fmt(outerX + outerW + 4)}" y="${fmt(topY + 12)}" font-size="7.5" font-weight="700" fill="#475569">${unit}</text>`,
    `</g>`,
    `<g data-layer="ruler-left">`,
    `<rect x="${fmt(leftX)}" y="${fmt(outerY)}" width="${depth}" height="${fmt(outerH)}" fill="#f1f5f9" stroke="#94a3b8" stroke-width="0.8" />`,
  );
  for (let u = 0; u * scale <= outerH + 0.5; u += minor) {
    const isMajor = u % major === 0;
    const isMid = !isMajor && hasMid && u % mid === 0;
    const tick = isMajor ? 9 : isMid ? 6 : 3.5;
    const y = outerY + u * scale;
    out.push(
      `<line x1="${fmt(leftEdge - tick)}" y1="${fmt(y)}" x2="${fmt(leftEdge)}" y2="${fmt(y)}" stroke="${isMajor ? "#0f172a" : "#64748b"}" stroke-width="${isMajor ? "0.9" : "0.6"}" />`,
    );
    if (isMajor) {
      out.push(
        `<text x="${fmt(leftX + 10)}" y="${fmt(y + (u === 0 ? 7 : 2.5))}" font-size="7" font-weight="600" fill="#0f172a" text-anchor="end">${u}</text>`,
      );
    }
  }
  out.push(
    `<text x="${fmt(leftX + depth / 2)}" y="${fmt(outerY + outerH + 10)}" font-size="7.5" font-weight="700" fill="#475569" text-anchor="middle">${unit}</text>`,
    `</g>`,
    `</g>`,
  );
  return out;
}

/**
 * Generates a deterministic SVG visual guide for a single calculated pattern piece.
 * Proportion-based shapes are guides only; a pattern expert must verify fit on sample fabric.
 */
export function generatePieceSvg(piece: CalculatedPiece, options: SvgOptions = {}): string {
  const showRulers = options.showRulers ?? false;
  // Rulers sit in an extra margin outside the labels that surround the piece.
  const rulerDepth = showRulers ? 20 : 0;
  const padding = (options.paddingPx ?? 56) + rulerDepth;
  const maxW = options.maxWidthPx ?? 420;
  const maxH = options.maxHeightPx ?? 480;
  const showGrid = options.showGrid ?? false;
  const includeDimensions = options.includeDimensions ?? true;
  const showNotches = options.diagramConfig?.showNotches ?? true;
  const showAllowances = options.diagramConfig?.showAllowances ?? true;
  const showPointScales = options.showPointScales ?? true;
  const showCalibrationSquare = options.showCalibrationSquare ?? true;
  const actualSize = options.actualSize ?? false;
  const silhouette = resolveSilhouette(piece.pieceType, options.diagramConfig?.silhouette);

  const fallbackW = piece.unit === "inch" ? 12 : 30;
  const fallbackL = piece.unit === "inch" ? 20 : 50;

  const cutW = Math.max(piece.cutWidth ?? piece.netWidth ?? fallbackW, 1);
  const cutL = Math.max(piece.cutLength ?? piece.netLength ?? fallbackL, 1);

  const fitScale = Math.min((maxW - padding * 2) / cutW, (maxH - padding * 2) / cutL);
  const scale = options.scalePxPerUnit
    ? Math.min(options.scalePxPerUnit, fitScale)
    : fitScale;

  const outerW = cutW * scale;
  const outerH = cutL * scale;

  const sideLeft = piece.foldRequirement === "none" ? piece.seamAllowance * scale : 0;
  const sideRight = piece.seamAllowance * scale;
  const topSeam = piece.seamAllowance * scale;
  const bottomHem = piece.hemAllowance * scale;

  // Ensure the canvas is wide enough for the footer and piece labels even on tall/narrow pieces
  const minCanvasW = 320;
  const canvasW = Math.max(Math.ceil(outerW + padding * 2), minCanvasW);

  // Center the piece horizontally inside the canvas
  const outerX = Math.round((canvasW - outerW) / 2);
  const outerY = padding;

  const innerX = outerX + sideLeft;
  const innerY = outerY + topSeam;
  const innerW = Math.max(outerW - sideLeft - sideRight, 4);
  const innerH = Math.max(outerH - topSeam - bottomHem, 4);

  const pointScales = showPointScales
    ? buildPointScales(piece, silhouette, { x: innerX, y: innerY, width: innerW, height: innerH })
    : [];

  // Extra band under the piece: point legend, then calibration square, then footer notes.
  const calUnits = piece.unit === "cm" ? 5 : 1;
  const calPx = calUnits * scale;
  const legendTop = outerY + outerH + 30;
  const legendH = pointScales.length > 0 ? 18 + pointScales.length * 12 : 0;
  const calTop = legendTop + legendH + (legendH > 0 ? 4 : 0);
  const calH = showCalibrationSquare ? Math.max(calPx, 24) + 10 : 0;
  const extraH = legendH + calH + (legendH > 0 ? 4 : 0);
  const canvasH = Math.ceil(outerH + padding * 2 + extraH + (extraH > 0 ? 22 : 0));

  const cx = innerX + innerW / 2;
  const cy = innerY + innerH / 2;
  const title = escapeXml(`${piece.code} — ${piece.nameEn || piece.pieceType}`);
  const titleMl = escapeXml(piece.nameMl);
  const foldText = foldLabel(piece.foldRequirement);

  const geometry = buildGeometry(
    piece,
    silhouette,
    innerX,
    innerY,
    innerW,
    innerH,
    outerX,
    outerY,
    outerW,
    outerH,
    sideLeft,
    sideRight,
    topSeam,
    bottomHem,
  );

  const grainAngle =
    piece.grainline === "cross" ? 90 : piece.grainline === "bias" ? 45 : 0;
  const grainHalf = Math.max(Math.min(innerW, innerH) * 0.16, 14);

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasW} ${canvasH}" width="${actualSize ? physicalSize(canvasW, scale, piece.unit) : canvasW}" height="${actualSize ? physicalSize(canvasH, scale, piece.unit) : canvasH}" role="img" aria-label="${title}" data-silhouette="${silhouette}" data-actual-size="${actualSize}">`,
    `<rect x="0" y="0" width="${canvasW}" height="${canvasH}" fill="#ffffff" />`,
  ];

  if (showGrid) {
    const step = Math.max(Math.round(scale), 16);
    parts.push(`<g data-layer="grid" stroke="#e5e7eb" stroke-width="0.5">`);
    for (let gx = 0; gx <= canvasW; gx += step) {
      parts.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${canvasH}" />`);
    }
    for (let gy = 0; gy <= canvasH; gy += step) {
      parts.push(`<line x1="0" y1="${gy}" x2="${canvasW}" y2="${gy}" />`);
    }
    parts.push(`</g>`);
  }

  if (showRulers) {
    parts.push(...buildPieceRulers(piece.unit, scale, outerX, outerY, outerW, outerH, padding, rulerDepth));
  }

  // Outer cut line (dashed, includes seam & hem allowances)
  parts.push(
    `<path data-layer="cut-line" d="${geometry.cutPath}" fill="#f8fafc" stroke="#1e293b" stroke-width="1.5" stroke-dasharray="6 4" />`,
  );

  // Inner net stitching line
  parts.push(
    `<path data-layer="stitch-line" d="${geometry.stitchPath}" fill="none" stroke="#0f172a" stroke-width="1.8" />`,
  );

  // Center/balance construction lines
  if (geometry.centerLines.length > 0) {
    parts.push(`<g data-layer="center-lines" stroke="#64748b" stroke-width="0.9" stroke-dasharray="4 3">`);
    for (const line of geometry.centerLines) {
      parts.push(
        `<line x1="${fmt(line.x1)}" y1="${fmt(line.y1)}" x2="${fmt(line.x2)}" y2="${fmt(line.y2)}" />`,
      );
      if (line.label) {
        const lx = line.labelX ?? (line.x1 + line.x2) / 2;
        const ly = line.labelY ?? line.y1 + 14;
        const anchor = line.labelAnchor ?? "middle";
        parts.push(
          `<text x="${fmt(lx)}" y="${fmt(ly)}" font-family="sans-serif" font-size="8" font-weight="600" fill="#475569" stroke="none" text-anchor="${anchor}">${escapeXml(line.label)}</text>`,
        );
      }
    }
    parts.push(`</g>`);
  }

  // Fold line & fold bracket markers along the piece's actual fold edge
  if (foldText) {
    const foldTop = geometry.foldSpan?.top ?? outerY;
    const foldBottom = geometry.foldSpan?.bottom ?? outerY + outerH;
    const bracketInset = Math.min(12, Math.max((foldBottom - foldTop) * 0.08, 4));
    const bracketTop = foldTop + bracketInset;
    const bracketBottom = foldBottom - bracketInset;
    const bx = outerX - 8;
    parts.push(
      `<g data-layer="fold-brackets">`,
      `<line x1="${fmt(outerX)}" y1="${fmt(foldTop)}" x2="${fmt(outerX)}" y2="${fmt(foldBottom)}" stroke="#0284c7" stroke-width="2.5" />`,
      `<polyline points="${fmt(outerX)},${fmt(bracketTop)} ${fmt(bx)},${fmt(bracketTop + 6)} ${fmt(bx)},${fmt(bracketBottom - 6)} ${fmt(outerX)},${fmt(bracketBottom)}" fill="none" stroke="#0284c7" stroke-width="1.2" />`,
      `<text x="${fmt(outerX - 16)}" y="${fmt((foldTop + foldBottom) / 2)}" font-family="sans-serif" font-size="9.5" fill="#0369a1" text-anchor="middle" transform="rotate(-90 ${fmt(outerX - 16)} ${fmt((foldTop + foldBottom) / 2)})">${escapeXml(foldText)}</text>`,
      `</g>`,
    );
  }

  // Notches
  if (showNotches && geometry.notches.length > 0) {
    parts.push(`<g data-layer="notches" stroke="#b91c1c" stroke-width="1.4">`);
    for (const notch of geometry.notches) {
      parts.push(
        `<line x1="${fmt(notch.x1)}" y1="${fmt(notch.y1)}" x2="${fmt(notch.x2)}" y2="${fmt(notch.y2)}" />`,
      );
    }
    parts.push(`</g>`);
  }

  // Grainline arrow positioned cleanly below the title block
  const grainY = Math.min(cy + grainHalf + 26, innerY + innerH - grainHalf - 34);
  parts.push(
    `<g data-layer="grainline" transform="translate(${fmt(cx)} ${fmt(grainY)}) rotate(${grainAngle})">`,
    `<line x1="0" y1="${fmt(-grainHalf)}" x2="0" y2="${fmt(grainHalf)}" stroke="#475569" stroke-width="1.2" />`,
    `<polygon points="0,${fmt(-grainHalf - 4)} -3.5,${fmt(-grainHalf + 3)} 3.5,${fmt(-grainHalf + 3)}" fill="#475569" />`,
    `<polygon points="0,${fmt(grainHalf + 4)} -3.5,${fmt(grainHalf - 3)} 3.5,${fmt(grainHalf - 3)}" fill="#475569" />`,
    `</g>`,
  );

  // Center piece labels (auto-fit font size for narrow pieces, centered on canvas)
  const labelSize = innerW < 110 ? 9.5 : 12;
  const labelCenterX = innerW < 110 ? canvasW / 2 : cx;
  const titleY = cy - 18;
  parts.push(
    `<text x="${fmt(labelCenterX)}" y="${fmt(titleY)}" font-family="sans-serif" font-size="${labelSize}" font-weight="700" fill="#0f172a" text-anchor="middle">${title}</text>`,
  );
  if (titleMl) {
    parts.push(
      `<text x="${fmt(labelCenterX)}" y="${fmt(titleY + 14)}" font-family="sans-serif" font-size="${Math.max(labelSize - 1, 8.5)}" fill="#334155" text-anchor="middle">${titleMl}</text>`,
    );
  }
  const qtyY = Math.min(grainY + grainHalf + 18, innerY + innerH - 18);
  parts.push(
    `<text x="${fmt(labelCenterX)}" y="${fmt(qtyY)}" font-family="sans-serif" font-size="9" fill="#475569" text-anchor="middle">Cut / എണ്ണം: ${piece.cutQuantity} • ${escapeXml(piece.fabricLayer)}</text>`,
  );

  // Seam & hem allowance labels
  if (showAllowances && geometry.allowanceLabels.length > 0) {
    parts.push(`<g data-layer="allowance-labels" font-family="sans-serif" font-size="8" fill="#475569">`);
    for (const lbl of geometry.allowanceLabels) {
      const anchor = lbl.anchor ?? "middle";
      const transform = lbl.rotate
        ? ` transform="rotate(${lbl.rotate} ${fmt(lbl.x)} ${fmt(lbl.y)})"`
        : "";
      parts.push(
        `<text x="${fmt(lbl.x)}" y="${fmt(lbl.y)}" text-anchor="${anchor}"${transform}>${escapeXml(lbl.text)}</text>`,
      );
    }
    parts.push(`</g>`);
  }

  // Dimension callouts (kept clear of top/side SA labels)
  if (includeDimensions) {
    const wLabel =
      piece.cutWidth !== null
        ? `Cut W: ${formatCalculatedValue(piece.cutWidth)} ${piece.unit}`
        : `Width: —`;
    const lLabel =
      piece.cutLength !== null
        ? `Cut L: ${formatCalculatedValue(piece.cutLength)} ${piece.unit}`
        : `Length: —`;
    const dimRightX = outerX + outerW + (showAllowances ? 26 : 16);

    parts.push(
      `<text x="${fmt(outerX + outerW / 2)}" y="${fmt(outerY - 22)}" font-family="sans-serif" font-size="11" fill="#0f172a" text-anchor="middle">${escapeXml(wLabel)}</text>`,
      `<text x="${fmt(dimRightX)}" y="${fmt(outerY + outerH / 2)}" font-family="sans-serif" font-size="11" fill="#0f172a" text-anchor="middle" transform="rotate(90 ${fmt(dimRightX)} ${fmt(outerY + outerH / 2)})">${escapeXml(lLabel)}</text>`,
    );
  }

  // Pattern point scale: lettered markers on the shape + legend with their values
  if (pointScales.length > 0) {
    parts.push(`<g data-layer="point-scales" font-family="sans-serif">`);
    for (const point of pointScales) {
      parts.push(
        `<g data-point="${point.marker}" data-source="${point.source}">`,
        `<circle cx="${fmt(point.x)}" cy="${fmt(point.y)}" r="6" fill="#ffffff" stroke="#0f766e" stroke-width="1.2" />`,
        `<text x="${fmt(point.x)}" y="${fmt(point.y + 2.8)}" font-size="8" font-weight="700" fill="#0f766e" text-anchor="middle">${point.marker}</text>`,
        `</g>`,
      );
    }
    const legendX = 16;
    parts.push(
      `<text x="${legendX}" y="${fmt(legendTop + 8)}" font-size="9" font-weight="700" fill="#0f766e">Point measurements / പോയിന്റ് അളവുകൾ (~ = guide)</text>`,
    );
    pointScales.forEach((point, index) => {
      const valueText =
        point.value === null
          ? "—"
          : `${point.source === "guide" ? "~" : ""}${formatCalculatedValue(point.value)} ${piece.unit}${point.source === "rule" ? " (rule)" : ""}`;
      parts.push(
        `<text x="${legendX}" y="${fmt(legendTop + 22 + index * 12)}" font-size="8.5" fill="#0f172a"><tspan font-weight="700" fill="#0f766e">${point.marker}</tspan> ${escapeXml(point.labelEn)} / ${escapeXml(point.labelMl)}: <tspan font-weight="700">${escapeXml(valueText)}</tspan></text>`,
      );
    });
    parts.push(`</g>`);
  }

  // Calibration square: exactly 1 inch / 5 cm at this diagram's scale
  if (showCalibrationSquare) {
    const calLabel = piece.unit === "cm" ? "5 cm × 5 cm" : "1 inch × 1 inch";
    const textX = 16 + calPx + 8;
    parts.push(
      `<g data-layer="calibration-square" data-size="${calUnits}" data-unit="${piece.unit}">`,
      `<rect x="16" y="${fmt(calTop)}" width="${fmt(calPx)}" height="${fmt(calPx)}" fill="#ffffff" stroke="#0f172a" stroke-width="1.2" />`,
      `<text x="${fmt(textX)}" y="${fmt(calTop + 9)}" font-family="sans-serif" font-size="8.5" font-weight="700" fill="#0f172a">Calibration / കാലിബ്രേഷൻ: ${calLabel}</text>`,
      `<text x="${fmt(textX)}" y="${fmt(calTop + 20)}" font-family="sans-serif" font-size="7.5" fill="#475569">${actualSize ? "Must measure exactly this size on the printed page" : "Drawn to this diagram's scale (screen preview is not actual size)"}</text>`,
      `</g>`,
    );
  }

  // Footer notes inside the SVG
  if (showCalibrationSquare || pointScales.length > 0) {
    parts.push(
      `<text x="${fmt(canvasW / 2)}" y="${fmt(canvasH - 32)}" font-family="sans-serif" font-size="7.5" font-weight="600" fill="#b45309" text-anchor="middle">Print the downloaded SVG at 100% Actual Size (Fit to Page OFF)</text>`,
      `<text x="${fmt(canvasW / 2)}" y="${fmt(canvasH - 21)}" font-family="sans-serif" font-size="7.5" font-weight="600" fill="#b45309" text-anchor="middle">Verify the calibration square with a physical ruler before cutting</text>`,
    );
  }
  parts.push(
    `<text x="${fmt(canvasW / 2)}" y="${fmt(canvasH - 10)}" font-family="sans-serif" font-size="8" fill="#64748b" text-anchor="middle">Visual guide only — verify fit on sample fabric before production cutting</text>`,
  );

  parts.push(`</svg>`);
  return parts.join("\n");
}
export interface PieceShapePaths {
  silhouette: ResolvedSilhouette;
  stitchPath: string;
  cutPath: string;
}

/**
 * Exposes the piece's exact proportional cut/stitch paths at a local (0, 0) origin
 * for reuse inside the combined material layout SVG.
 */
export function buildPieceShapePaths(
  piece: CalculatedPiece,
  options: {
    widthPx: number;
    heightPx: number;
    scalePxPerUnit: number;
    diagramConfig?: PatternDiagramConfig | undefined;
  },
): PieceShapePaths {
  const silhouette = resolveSilhouette(piece.pieceType, options.diagramConfig?.silhouette);
  const sideLeft = piece.foldRequirement === "none" ? piece.seamAllowance * options.scalePxPerUnit : 0;
  const sideRight = piece.seamAllowance * options.scalePxPerUnit;
  const topSeam = piece.seamAllowance * options.scalePxPerUnit;
  const bottomHem = piece.hemAllowance * options.scalePxPerUnit;

  const innerW = Math.max(options.widthPx - sideLeft - sideRight, 2);
  const innerH = Math.max(options.heightPx - topSeam - bottomHem, 2);

  const geometry = buildGeometry(
    piece,
    silhouette,
    sideLeft,
    topSeam,
    innerW,
    innerH,
    0,
    0,
    options.widthPx,
    options.heightPx,
    sideLeft,
    sideRight,
    topSeam,
    bottomHem,
  );

  return {
    silhouette,
    stitchPath: geometry.stitchPath,
    cutPath: geometry.cutPath,
  };
}

