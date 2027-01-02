import { useEffect, useState } from "react";

import { ImageUploader } from "@/components/garments/image-uploader";
import { Field, SectionCard } from "@/components/garments/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { bi } from "@/lib/bilingual";
import {
  AGE_GROUPS,
  CATEGORIES,
  GENDERS,
  generateModelCode,
  normalizeModelPricing,
  type CategoryId,
  type GarmentModel,
  type ModelImages,
} from "@/lib/garment-models";

interface CategoryOption {
  id: string;
  name_en: string;
  name_ml: string;
  code_prefix: string;
}

interface SubcategoryOption {
  id: string;
  name_en: string;
  name_ml: string;
}


const NONE_VALUE = "__none__";

const IMAGE_SLOTS: { key: keyof ModelImages; ml: string; en: string }[] = [
  { key: "main", ml: "പ്രധാന ചിത്രം", en: "Main Model Image" },
  { key: "front", ml: "മുൻവശം", en: "Front View" },
  { key: "back", ml: "പിൻവശം", en: "Back View" },
  { key: "side", ml: "വശം", en: "Side View" },
];

export function BasicInformationStep({
  model,
  onChange,
  otherCodes,
}: {
  model: GarmentModel;
  onChange: (model: GarmentModel) => void;
  /** Codes of every other model, used to pick the next free code. */
  otherCodes: readonly string[];
}) {
    const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>(
    CATEGORIES.map((c) => ({ id: c.id, name_en: c.en, name_ml: c.ml, code_prefix: c.codePrefix })),
  );
  const [subcategories, setSubcategories] = useState<SubcategoryOption[]>([]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error } = await supabase
        .from("garment_categories")
        .select("id, name_en, name_ml, code_prefix")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name_en", { ascending: true });
      if (!active || error || !data || data.length === 0) return;
      setCategoryOptions(data);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase
        .from("garment_subcategories")
        .select("id, name_en, name_ml")
        .eq("category_id", model.category)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name_en", { ascending: true });
      if (!active) return;
      setSubcategories(data ?? []);
    })();
    return () => {
      active = false;
    };
  }, [model.category]);


  function changeCategory(value: string) {
    const category = value as CategoryId;
    const selected = categoryOptions.find((item) => item.id === value);
    let code = model.code;
    if (model.publishedVersion === 0) {
      if (selected?.code_prefix) {
        const prefix = `THK-${selected.code_prefix}-`;
        const highest = otherCodes
          .filter((c) => c.startsWith(prefix))
          .map((c) => Number(c.slice(prefix.length)))
          .filter((v) => Number.isInteger(v))
          .reduce((max, v) => Math.max(max, v), 0);
        code = `${prefix}${String(highest + 1).padStart(4, "0")}`;
      } else {
        code = generateModelCode(category, otherCodes);
      }
    }
    onChange({ ...model, category, subcategory: "", code });
  }


  return (
    <div className="space-y-4">
      <SectionCard title={bi("അടിസ്ഥാന വിവരങ്ങൾ", "Basic Information")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={bi("വസ്ത്ര വിഭാഗം", "Garment Category")} htmlFor="model-category">
            <Select value={model.category} onValueChange={changeCategory}>
              <SelectTrigger id="model-category" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>

                {categoryOptions.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name_ml} · {category.name_en}
                  </SelectItem>
                ))}

                
           
              </SelectContent>
            </Select>
          </Field>
          <Field
            label={bi("മോഡൽ കോഡ്", "Model Code")}
            htmlFor="model-code"
            hint={bi("സ്വയം നൽകുന്നു", "Auto-generated")}
          >
            <Input id="model-code" readOnly value={model.code} className="h-11 bg-muted font-mono" />
          </Field>
        </div>

        <Field
          label={bi("സബ് വിഭാഗം", "Sub-category")}
          htmlFor="model-subcategory"
          {...(subcategories.length === 0
            ? { hint: bi("വിഭാഗങ്ങൾ പേജിൽ ചേർക്കാം", "Add in Categories page") }
            : {})}
        >
          <Select
            value={model.subcategory ? model.subcategory : NONE_VALUE}
            onValueChange={(value) =>
              onChange({ ...model, subcategory: value === NONE_VALUE ? "" : value })
            }
          >
            <SelectTrigger id="model-subcategory" className="h-11">
              <SelectValue placeholder={bi("തിരഞ്ഞെടുക്കുക", "Select sub-category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>
                {bi("ഒന്നുമില്ല", "None")}
              </SelectItem>
                          {subcategories.map((sub) => (
                <SelectItem key={sub.id} value={sub.id}>
                  {sub.name_ml} · {sub.name_en}
                </SelectItem>
              ))}

            </SelectContent>
          </Select>
        </Field>

        <Field label={bi("മോഡലിന്റെ പേര്", "Model Name")} htmlFor="model-name">
          <Input
            id="model-name"
            maxLength={120}
            className="h-11 text-base"
            value={model.name}
            onChange={(event) => onChange({ ...model, name: event.target.value })}
          />
        </Field>
        <Field label={bi("വിവരണം", "Description")} htmlFor="model-description">
          <Textarea
            id="model-description"
            rows={3}
            maxLength={600}
            value={model.description}
            onChange={(event) => onChange({ ...model, description: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={bi("ആർക്ക്", "Gender")} htmlFor="model-gender">
            <Select value={model.gender} onValueChange={(gender) => onChange({ ...model, gender })}>
              <SelectTrigger id="model-gender" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GENDERS.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.ml} · {item.en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={bi("പ്രായ വിഭാഗം", "Age Group")} htmlFor="model-age">
            <Select
              value={model.ageGroup}
              onValueChange={(ageGroup) => onChange({ ...model, ageGroup })}
            >
              <SelectTrigger id="model-age" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AGE_GROUPS.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.ml} · {item.en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </SectionCard>
           {(() => {
        const pricing = normalizeModelPricing(model.pricing);
        const perPieceTotal = (pricing.baseStitchingPrice ?? 0) + pricing.additionalCharge;
        const purchaseCharge = pricing.isPaidModel ? pricing.modelPurchaseCharge : 0;
        return (
          <SectionCard
            title={bi("തയ്യൽ നിരക്ക് & മോഡൽ ചാർജ്", "Stitching Pricing & Model Charge")}
            subtitle={bi(
              "കളക്ഷൻ / പിക്കപ്പ് നിരക്കുകൾ ഇതിൽ ഉൾപ്പെടുന്നില്ല; മോഡൽ ചാർജ് ബുക്കിംഗിന് ഒരിക്കൽ ചേർക്കും",
              "Collection charges are separate; paid model charge is added once per booking",
            )}
          >
            {/* Free / Paid Model Purchasing Charge */}
            <div className="space-y-3 rounded-xl border bg-muted/30 p-3.5">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-foreground">
                  {bi("മോഡൽ ഉപയോഗ നിരക്ക്", "Model Purchasing Type")}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...model,
                        pricing: {
                          ...pricing,
                          isPaidModel: false,
                          modelPurchaseCharge: 0,
                        },
                      })
                    }
                    className={`h-11 rounded-lg border px-3 text-sm font-medium transition ${
                      !pricing.isPaidModel
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {bi("സൗജന്യം (Free)", "Free")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...model,
                        pricing: {
                          ...pricing,
                          isPaidModel: true,
                        },
                      })
                    }
                    className={`h-11 rounded-lg border px-3 text-sm font-medium transition ${
                      pricing.isPaidModel
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {bi("പണമടച്ച് (Paid)", "Paid")}
                  </button>
                </div>
              </div>

              {pricing.isPaidModel ? (
                <Field
                  label={bi("മോഡൽ പർച്ചേസിംഗ് ചാർജ് (₹)", "Model Purchasing Charge (₹)")}
                  htmlFor="model-purchase-charge"
                  hint={bi(
                    "ഈ മോഡൽ ഉപയോഗിക്കുന്നതിന് തയ്യൽ നിരക്കിനൊപ്പം ഈ തുക ചേർക്കും. അഡ്മിന് പിന്നീട് മാറ്റാം.",
                    "Added once to the stitching total when this model is booked. Admins can edit later.",
                  )}
                >
                  <Input
                    id="model-purchase-charge"
                    type="number"
                    min={0}
                    step="1"
                    className="h-11 bg-background"
                    placeholder="ഉദാ: 150"
                    value={pricing.modelPurchaseCharge}
                    onChange={(event) => {
                      const parsed = Number(event.target.value);
                      onChange({
                        ...model,
                        pricing: {
                          ...pricing,
                          isPaidModel: true,
                          modelPurchaseCharge:
                            Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                        },
                      });
                    }}
                  />
                </Field>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {bi(
                    "ഈ മോഡൽ സൗജന്യമാണ് — തയ്യൽ നിരക്ക് മാത്രം ഈടാക്കും.",
                    "This model is free to use — only stitching charges apply.",
                  )}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={bi("അടിസ്ഥാന തയ്യൽ നിരക്ക് (₹)", "Base Stitching Price (₹)")}
                htmlFor="model-base-price"
              >
                <Input
                  id="model-base-price"
                  type="number"
                  min={0}
                  step="1"
                  className="h-11"
                  placeholder="ഉദാ: 650"
                  value={pricing.baseStitchingPrice ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    const parsed = raw === "" ? null : Number(raw);
                    onChange({
                      ...model,
                      pricing: {
                        ...pricing,
                        baseStitchingPrice:
                          parsed != null && Number.isFinite(parsed) && parsed >= 0 ? parsed : null,
                      },
                    });
                  }}
                />
              </Field>
              <Field
                label={bi("അധിക ചാർജ് (₹)", "Additional Charge (₹)")}
                htmlFor="model-additional-charge"
                hint={bi("ഐച്ഛികം (ഉദാ: ലൈനിംഗ് / ഹാൻഡ് വർക്ക്)", "Optional (e.g. lining / hand work)")}
              >
                <Input
                  id="model-additional-charge"
                  type="number"
                  min={0}
                  step="1"
                  className="h-11"
                  placeholder="0"
                  value={pricing.additionalCharge}
                  onChange={(event) => {
                    const parsed = Number(event.target.value);
                    onChange({
                      ...model,
                      pricing: {
                        ...pricing,
                        additionalCharge:
                          Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                      },
                    });
                  }}
                />
              </Field>
            </div>
            <Field label={bi("നിരക്ക് കുറിപ്പുകൾ", "Pricing Notes")} htmlFor="model-pricing-notes">
              <Textarea
                id="model-pricing-notes"
                rows={2}
                maxLength={300}
                value={pricing.notes}
                onChange={(event) =>
                  onChange({
                    ...model,
                    pricing: { ...pricing, notes: event.target.value },
                  })
                }
                placeholder="ഉദാ: ലൈനിംഗ് ഉൾപ്പെടെ / എക്സ്ട്രാ ഡിസൈൻ ചാർജ്"
              />
            </Field>
            <div className="space-y-1 rounded-xl border bg-muted/40 px-3 py-2 text-sm">
              <div>
                <span className="text-muted-foreground">
                  {bi("ഒരു വസ്ത്രത്തിനുള്ള തയ്യൽ നിരക്ക്", "Per-piece stitching rate")}:{" "}
                </span>
                <span className="font-semibold text-foreground">
                  {pricing.baseStitchingPrice != null
                    ? `₹${perPieceTotal.toFixed(2)}`
                    : bi("നൽകിയിട്ടില്ല", "Not set")}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">
                  {bi("മോഡൽ ചാർജ് (ഒരിക്കൽ)", "Model purchasing charge (once)")}:{" "}
                </span>
                <span className="font-semibold text-foreground">
                  {pricing.isPaidModel && purchaseCharge > 0
                    ? `₹${purchaseCharge.toFixed(2)}`
                    : bi("സൗജന്യം (Free)", "Free")}
                </span>
              </div>
            </div>
          </SectionCard>
        );
      })()}


      <SectionCard
        title={bi("ചിത്രങ്ങൾ", "Garment Photos")}
        subtitle={bi("പ്രധാന ചിത്രം നിർബന്ധമാണ്", "The main image is required")}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {IMAGE_SLOTS.map((slot) => (
            <ImageUploader
              key={slot.key}
              label={bi(slot.ml, slot.en)}
              value={model.images[slot.key]}
              onChange={(value) =>
                onChange({ ...model, images: { ...model.images, [slot.key]: value } })
              }
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
