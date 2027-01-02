// Garment model data shapes and rules. Plain data only, so the same shapes can
// move to database tables later without changing the screens.
import type { AppRole } from "./roles";

export const CATEGORIES = [
  { id: "churidar", en: "Churidar", ml: "ചുരിദാർ", codePrefix: "CHU" },
  { id: "kurti", en: "Kurti", ml: "കുർത്തി", codePrefix: "KUR" },
  { id: "blouse", en: "Blouse", ml: "ബ്ലൗസ്", codePrefix: "BLO" },
  { id: "shirt", en: "Shirt", ml: "ഷർട്ട്", codePrefix: "SHI" },
  { id: "pant", en: "Pant", ml: "പാന്റ്", codePrefix: "PAN" },
  { id: "nighty", en: "Nighty", ml: "നൈറ്റി", codePrefix: "NIG" },
  { id: "others", en: "Others", ml: "മറ്റുള്ളവ", codePrefix: "OTH" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryOf(id: string) {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0];
}

export const STATUSES = [
  { id: "draft", en: "Draft", ml: "ഡ്രാഫ്റ്റ്" },
  { id: "pending_approval", en: "Pending Approval", ml: "അനുമതി കാത്തിരിക്കുന്നു" },
  { id: "published", en: "Published", ml: "പ്രസിദ്ധീകരിച്ചു" },
] as const;

export type ModelStatus = (typeof STATUSES)[number]["id"];

export function statusOf(id: string) {
  return STATUSES.find((status) => status.id === id) ?? STATUSES[0];
}

export const GENDERS = [
  { id: "women", en: "Women", ml: "സ്ത്രീകൾ" },
  { id: "men", en: "Men", ml: "പുരുഷന്മാർ" },
  { id: "girls", en: "Girls", ml: "പെൺകുട്ടികൾ" },
  { id: "boys", en: "Boys", ml: "ആൺകുട്ടികൾ" },
  { id: "unisex", en: "Unisex", ml: "എല്ലാവർക്കും" },
] as const;

export const AGE_GROUPS = [
  { id: "adult", en: "Adult", ml: "മുതിർന്നവർ" },
  { id: "teen", en: "Teen", ml: "കൗമാരക്കാർ" },
  { id: "kids", en: "Kids", ml: "കുട്ടികൾ" },
  { id: "all", en: "All ages", ml: "എല്ലാ പ്രായക്കാർക്കും" },
] as const;

export const CUSTOM_DESIGN = "Custom";

export const DESIGN_SECTIONS = [
  {
    key: "neck",
    en: "Neck Design",
    ml: "കഴുത്ത് ഡിസൈൻ",
    options: ["Round Neck", "V Neck", "Boat Neck", "Square Neck", "Collar Neck", CUSTOM_DESIGN],
  },
  {
    key: "sleeve",
    en: "Sleeve Design",
    ml: "കൈ ഡിസൈൻ",
    options: ["Sleeveless", "Short Sleeve", "3/4 Sleeve", "Full Sleeve", "Bell Sleeve", CUSTOM_DESIGN],
  },
  {
    key: "body",
    en: "Body Design",
    ml: "ബോഡി ഡിസൈൻ",
    options: ["Straight Cut", "Anarkali", "A-Line", "Umbrella", "Princess Cut", CUSTOM_DESIGN],
  },
  {
    key: "bottom",
    en: "Bottom Design",
    ml: "ബോട്ടം ഡിസൈൻ",
    options: ["Straight Pant", "Churidar Pant", "Palazzo", "Salwar", CUSTOM_DESIGN],
  },
] as const;

export type DesignPartKey = (typeof DESIGN_SECTIONS)[number]["key"];

export type DesignPart = {
  key: DesignPartKey;
  designType: string;
  designName: string;
  referenceImage: string;
  description: string;
  notes: string;
};

export const BODY_AREAS = ["Upper body", "Arm", "Neck", "Lower body", "Full length"] as const;
export type MeasurementUnit = "cm" | "inch";

/** One configurable point of a model's own measurement template. Sequence is its place in the list. */
export type MeasurementPoint = {
  id: string;
  name: string;
  nameMl: string;
  bodyArea: string;
  unit: MeasurementUnit;
  required: boolean;
  instructionEn: string;
  instructionMl: string;
  referenceImage: string;
  videoUrl: string;
};

export type ModelImages = { main: string; front: string; back: string; side: string };

export type Production = {
  fabric: {
    mainFabric: string;
    liningRequired: boolean;
    liningType: string;
    fabricDirection: string;
    notes: string;
  };
  cutting: { notes: string; seamAllowance: string; special: string };
  stitching: {
    neckFinishing: string;
    sleeveFinishing: string;
    sideStitching: string;
    bottomFinishing: string;
    special: string;
  };
  attachments: string[];
  additionalNotes: string;
};

export type ModelPricing = {
  baseStitchingPrice: number | null;
  additionalCharge: number;
  isPaidModel: boolean;
  modelPurchaseCharge: number;
  notes: string;
};

export function blankPricing(): ModelPricing {
  return {
    baseStitchingPrice: null,
    additionalCharge: 0,
    isPaidModel: false,
    modelPurchaseCharge: 0,
    notes: "",
  };
}

export function normalizeModelPricing(raw?: Partial<ModelPricing> | null): ModelPricing {
  const base =
    typeof raw?.baseStitchingPrice === "number" &&
    Number.isFinite(raw.baseStitchingPrice) &&
    raw.baseStitchingPrice >= 0
      ? raw.baseStitchingPrice
      : null;
  const additional =
    typeof raw?.additionalCharge === "number" &&
    Number.isFinite(raw.additionalCharge) &&
    raw.additionalCharge >= 0
      ? raw.additionalCharge
      : 0;
  const purchaseRaw =
    typeof raw?.modelPurchaseCharge === "number" &&
    Number.isFinite(raw.modelPurchaseCharge) &&
    raw.modelPurchaseCharge >= 0
      ? raw.modelPurchaseCharge
      : 0;
  const isPaidModel = raw?.isPaidModel === true || purchaseRaw > 0;
  return {
    baseStitchingPrice: base,
    additionalCharge: additional,
    isPaidModel,
    modelPurchaseCharge: isPaidModel ? purchaseRaw : 0,
    notes: typeof raw?.notes === "string" ? raw.notes : "",
  };
}


export type VersionEntry = {
  version: number;
  date: string;
  by: string;
  note: string;
  snapshot?: Omit<GarmentModel, "history">;
};


export type GarmentModel = {
  id: string;
  code: string;
  name: string;
    category: CategoryId;
  subcategory?: string;

  
  description: string;
  gender: string;
  ageGroup: string;
  images: ModelImages;
  technicalSketch: string;
  designParts: DesignPart[];
  measurements: MeasurementPoint[];
  production: Production;
  status: ModelStatus;
 returnReason?: string;
  publishedVersion: number;
  history: VersionEntry[];
  createdAt: string;
  updatedAt: string;
    createdBy?: string | null;
  pricing?: ModelPricing;

};

/** Admins and fashion designers work with garment models. */
export function canManageGarmentModels(roles: readonly AppRole[]): boolean {
  return roles.includes("super_admin") || roles.includes("admin") || roles.includes("fashion_designer");
}

/** Only super admins and admins can publish directly; fashion designers submit for approval. */
export function canPublishGarmentModels(roles: readonly AppRole[]): boolean {
  return roles.includes("super_admin") || roles.includes("admin");
}
/** Managers plus measurement experts and tailors can view published garment models. */
export function canViewGarmentModels(roles: readonly AppRole[]): boolean {
  return (
    canManageGarmentModels(roles) ||
    roles.includes("measurement_expert") ||
    roles.includes("tailor")
  );
}


/** Admins approve models that were sent for approval; approving publishes them. */
export function canApproveGarmentModels(roles: readonly AppRole[]): boolean {
  return roles.includes("super_admin") || roles.includes("admin");
}


/** Next free code for a category, such as THK-CHU-0004. */canApproveGarmentModels
/** Next free code for a category, such as THK-CHU-0004. */
export function generateModelCode(category: CategoryId, existingCodes: readonly string[]): string {

  const prefix = `THK-${categoryOf(category).codePrefix}-`;
  const highest = existingCodes
    .filter((code) => code.startsWith(prefix))
    .map((code) => Number(code.slice(prefix.length)))
    .filter((value) => Number.isInteger(value))
    .reduce((max, value) => Math.max(max, value), 0);
  return `${prefix}${String(highest + 1).padStart(4, "0")}`;
}
/** Admins, fashion designers, measurement experts and tailors can create their own models. */
export function canCreateGarmentModels(roles: readonly AppRole[]): boolean {
  return (
    canManageGarmentModels(roles) ||
    roles.includes("measurement_expert") ||
    roles.includes("tailor")
  );
}

/** Check if the signed-in user can edit/delete a specific garment model. */
export function canEditGarmentModel(
  roles: readonly AppRole[],
  model: Pick<GarmentModel, "status" | "createdBy">,
  userId: string,
): boolean {
  if (roles.includes("super_admin") || roles.includes("admin")) return true;
  if (model.status === "published") return false;
  if (roles.includes("fashion_designer")) {
    return !model.createdBy || model.createdBy === userId;
  }
  if (roles.includes("measurement_expert") || roles.includes("tailor")) {
    return model.createdBy === userId;
  }
  return false;
}


const CHURIDAR_POINTS: Omit<MeasurementPoint, "id" | "unit" | "referenceImage" | "videoUrl">[] = [
  {
    name: "Shoulder",
    nameMl: "തോൾ",
    bodyArea: "Upper body",
    required: true,
    instructionEn: "Measure straight across the back from one shoulder tip to the other.",
    instructionMl: "പിന്നിൽ ഒരു തോളറ്റം മുതൽ മറ്റേ തോളറ്റം വരെ നേരെ അളക്കുക.",
  },
  {
    name: "Bust",
    nameMl: "മാറ്",
    bodyArea: "Upper body",
    required: true,
    instructionEn: "Measure around the fullest part of the bust, keeping the tape level.",
    instructionMl: "മാറിന്റെ ഏറ്റവും വീതിയുള്ള ഭാഗത്ത് ടേപ്പ് നിരപ്പായി പിടിച്ച് ചുറ്റളവ് എടുക്കുക.",
  },
  {
    name: "Waist",
    nameMl: "അര",
    bodyArea: "Upper body",
    required: true,
    instructionEn: "Measure around the natural waistline, the narrowest part of the torso.",
    instructionMl: "അരയുടെ ഏറ്റവും ഇടുങ്ങിയ ഭാഗത്ത് ചുറ്റളവ് എടുക്കുക.",
  },
  {
    name: "Hip",
    nameMl: "ഇടുപ്പ്",
    bodyArea: "Lower body",
    required: true,
    instructionEn: "Measure around the fullest part of the hips.",
    instructionMl: "ഇടുപ്പിന്റെ ഏറ്റവും വീതിയുള്ള ഭാഗത്ത് ചുറ്റളവ് എടുക്കുക.",
  },
  {
    name: "Armhole",
    nameMl: "കൈക്കുഴി",
    bodyArea: "Arm",
    required: true,
    instructionEn: "Measure around the armhole, over the shoulder tip and under the arm.",
    instructionMl: "തോളറ്റത്തിനു മുകളിലൂടെയും കക്ഷത്തിനു താഴെയൂടെയും ചുറ്റി അളക്കുക.",
  },
  {
    name: "Sleeve Length",
    nameMl: "കൈ നീളം",
    bodyArea: "Arm",
    required: true,
    instructionEn: "Measure from the shoulder tip down to where the sleeve should end.",
    instructionMl: "തോളറ്റം മുതൽ കൈ അവസാനിക്കേണ്ട സ്ഥലം വരെ അളക്കുക.",
  },
  {
    name: "Sleeve Round",
    nameMl: "കൈ ചുറ്റളവ്",
    bodyArea: "Arm",
    required: true,
    instructionEn: "Measure around the arm at the point where the sleeve ends.",
    instructionMl: "കൈ അവസാനിക്കുന്ന സ്ഥലത്ത് കൈയുടെ ചുറ്റളവ് എടുക്കുക.",
  },
  {
    name: "Neck Width",
    nameMl: "കഴുത്ത് വീതി",
    bodyArea: "Neck",
    required: true,
    instructionEn: "Measure the neck opening from one side to the other across the front.",
    instructionMl: "കഴുത്ത് തുറപ്പിന്റെ ഒരു വശം മുതൽ മറ്റേ വശം വരെ അളക്കുക.",
  },
  {
    name: "Front Neck Depth",
    nameMl: "മുൻ കഴുത്ത് ആഴം",
    bodyArea: "Neck",
    required: true,
    instructionEn: "Measure from the shoulder-neck point straight down to the front neckline.",
    instructionMl: "തോളും കഴുത്തും ചേരുന്നിടത്തു നിന്ന് മുൻ കഴുത്തിന്റെ താഴെ വരെ അളക്കുക.",
  },
  {
    name: "Back Neck Depth",
    nameMl: "പിൻ കഴുത്ത് ആഴം",
    bodyArea: "Neck",
    required: false,
    instructionEn: "Measure from the shoulder-neck point straight down to the back neckline.",
    instructionMl: "തോളും കഴുത്തും ചേരുന്നിടത്തു നിന്ന് പിൻ കഴുത്തിന്റെ താഴെ വരെ അളക്കുക.",
  },
  {
    name: "Dress Length",
    nameMl: "ടോപ്പ് നീളം",
    bodyArea: "Full length",
    required: true,
    instructionEn: "Measure from the shoulder-neck point down to the required top length.",
    instructionMl: "തോളും കഴുത്തും ചേരുന്നിടത്തു നിന്ന് ടോപ്പിന്റെ ആവശ്യമായ നീളം വരെ അളക്കുക.",
  },
  {
    name: "Bottom Length",
    nameMl: "ബോട്ടം നീളം",
    bodyArea: "Lower body",
    required: true,
    instructionEn: "Measure from the waist down the side of the leg to the ankle.",
    instructionMl: "അര മുതൽ കാലിന്റെ വശത്തുകൂടി കണങ്കാൽ വരെ അളക്കുക.",
  },
  {
    name: "Bottom Waist",
    nameMl: "ബോട്ടം അര",
    bodyArea: "Lower body",
    required: true,
    instructionEn: "Measure around the waist where the bottom will be worn.",
    instructionMl: "ബോട്ടം ധരിക്കുന്ന സ്ഥലത്ത് അരയുടെ ചുറ്റളവ് എടുക്കുക.",
  },
  {
    name: "Bottom Hip",
    nameMl: "ബോട്ടം ഇടുപ്പ്",
    bodyArea: "Lower body",
    required: false,
    instructionEn: "Measure around the hips over the bottom-wear line.",
    instructionMl: "ബോട്ടത്തിന്റെ ഇടുപ്പ് ഭാഗത്ത് ചുറ്റളവ് എടുക്കുക.",
  },
];

/** A fresh, fully editable copy of the sample Churidar template. */
export function churidarMeasurementTemplate(newId: () => string): MeasurementPoint[] {
  return CHURIDAR_POINTS.map((point) => ({
    ...point,
    id: newId(),
    unit: "inch",
    referenceImage: "",
    videoUrl: "",
  }));
}

export function blankMeasurementPoint(newId: () => string): MeasurementPoint {
  return {
    id: newId(),
    name: "",
    nameMl: "",
    bodyArea: BODY_AREAS[0],
    unit: "inch",
    required: true,
    instructionEn: "",
    instructionMl: "",
    referenceImage: "",
    videoUrl: "",
  };
}

export function blankProduction(): Production {
  return {
    fabric: { mainFabric: "", liningRequired: false, liningType: "", fabricDirection: "", notes: "" },
    cutting: { notes: "", seamAllowance: "", special: "" },
    stitching: {
      neckFinishing: "",
      sleeveFinishing: "",
      sideStitching: "",
      bottomFinishing: "",
      special: "",
    },
    attachments: [],
    additionalNotes: "",
  };
}

export function blankDesignParts(): DesignPart[] {
  return DESIGN_SECTIONS.map((section) => ({
    key: section.key,
    designType: "",
    designName: "",
    referenceImage: "",
    description: "",
    notes: "",
  }));
}

/** A new model starts as a Churidar draft with the sample measurement template. */
export function blankModel(
  existingCodes: readonly string[],
  now: string,
  newId: () => string,
): GarmentModel {
  return {
    id: newId(),
    code: generateModelCode("churidar", existingCodes),
    name: "",
    category: "churidar",
    description: "",
    gender: "women",
    ageGroup: "adult",
    images: { main: "", front: "", back: "", side: "" },
    technicalSketch: "",
    designParts: blankDesignParts(),
    measurements: churidarMeasurementTemplate(newId),
    production: blankProduction(),
    pricing: blankPricing(),
    status: "draft",
    publishedVersion: 0,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
}


/** Moves one item of a list to a new place; the list order is the measurement sequence. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length || from === to) return next;
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

export type WizardStep = 1 | 2 | 3 | 4;
export type Issue = { step: WizardStep; ml: string; en: string };

/** What is still missing in one step of the creator. */
export function stepIssues(model: GarmentModel, step: WizardStep): Issue[] {
  const issues: Issue[] = [];
  const add = (ml: string, en: string) => issues.push({ step, ml, en });

    if (step === 1) {
    if (!model.name.trim()) add("മോഡലിന്റെ പേര് നൽകുക", "Enter the model name");
    if (!model.description.trim()) add("വിവരണം നൽകുക", "Enter a description");
    if (!model.images.main) add("പ്രധാന ചിത്രം ചേർക്കുക", "Add the main model image");
    const basePrice = model.pricing?.baseStitchingPrice;
    if (basePrice == null || !Number.isFinite(basePrice) || basePrice < 0) {
      add("തയ്യൽ നിരക്ക് നൽകുക", "Enter the base stitching price");
    }
  }

  if (step === 2) {
    const chosen = model.designParts.filter((part) => part.designType);
    if (chosen.length === 0) add("ഒരു ഡിസൈൻ എങ്കിലും തിരഞ്ഞെടുക്കുക", "Choose at least one design option");
    for (const part of chosen) {
      if (part.designType === CUSTOM_DESIGN && !part.designName.trim()) {
        const section = DESIGN_SECTIONS.find((item) => item.key === part.key);
        add(
          `${section?.ml ?? ""}: കസ്റ്റം ഡിസൈനിന് പേര് നൽകുക`,
          `${section?.en ?? ""}: name the custom design`,
        );
      }
    }
  }
  if (step === 3) {
    if (model.measurements.length === 0) {
      add("ഒരു അളവ് എങ്കിലും ചേർക്കുക", "Add at least one measurement point");
    } else {
      if (!model.measurements.some((point) => point.required)) {
        add("ഒരു അളവ് എങ്കിലും നിർബന്ധമാക്കുക", "Mark at least one measurement as required");
      }
      if (model.measurements.some((point) => !point.name.trim() || !point.nameMl.trim())) {
        add(
          "എല്ലാ അളവുകൾക്കും ഇംഗ്ലീഷ്, മലയാളം പേരുകൾ നൽകുക",
          "Give every measurement an English and a Malayalam name",
        );
      }
    }
  }
  if (step === 4) {
    if (!model.production.fabric.mainFabric.trim()) add("പ്രധാന തുണി നൽകുക", "Enter the main fabric");
    if (model.production.fabric.liningRequired && !model.production.fabric.liningType.trim()) {
      add("ലൈനിംഗ് തരം നൽകുക", "Enter the lining type");
    }
  }
  return issues;
}

/** A model can be published or sent for approval only when this list is empty. */
export function publishIssues(model: GarmentModel): Issue[] {
  return ([1, 2, 3, 4] as const).flatMap((step) => stepIssues(model, step));
}

export function saveAsDraft(model: GarmentModel, now: string, returnReason?: string): GarmentModel {
  const trimmed = returnReason?.trim();
  const next: GarmentModel = { ...model, status: "draft", updatedAt: now };
  if (trimmed) {
    next.returnReason = trimmed;
  } else {
    delete next.returnReason;
  }
  return next;
}

export function submitForApproval(model: GarmentModel, now: string): GarmentModel {
  if (publishIssues(model).length > 0) throw new Error("Model is incomplete");
  const next: GarmentModel = { ...model, status: "pending_approval", updatedAt: now };
  delete next.returnReason;
  return next;
}


/**
 * Publishing creates the next version. Orders taken on an earlier version keep
 * that version; new orders use the latest published one.
 */
export function publishModel(model: GarmentModel, now: string, by: string, note: string): GarmentModel {
  if (publishIssues(model).length > 0) throw new Error("Model is incomplete");
  const version = model.publishedVersion + 1;
  const { history, returnReason: _returnReason, ...rest } = model;
  const publishedBase: Omit<GarmentModel, "history"> = {
    ...rest,
    status: "published",
    publishedVersion: version,
    updatedAt: now,
  };
  return {
    ...publishedBase,
    history: [
      ...history,
      {
        version,
        date: now,
        by,
        note: note.trim(),
        snapshot: structuredClone(publishedBase),
      },
    ],
  };
}


/** A copy starts again as an unpublished draft with its own code. */
export function duplicateModel(
  model: GarmentModel,
  existingCodes: readonly string[],
  now: string,
  newId: () => string,
): GarmentModel {
  return {
    ...model,
    id: newId(),
    code: generateModelCode(model.category, existingCodes),
    name: `${model.name} (Copy)`,
    images: { ...model.images },
    designParts: model.designParts.map((part) => ({ ...part })),
    measurements: model.measurements.map((point) => ({ ...point, id: newId() })),
    production: structuredClone(model.production),
    pricing: normalizeModelPricing(model.pricing),
    status: "draft",
    publishedVersion: 0,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
}


export function versionLabel(model: GarmentModel): string {
  if (model.publishedVersion === 0) return "v1";
  return model.status === "published" ? `v${model.publishedVersion}` : `v${model.publishedVersion + 1}`;
}
