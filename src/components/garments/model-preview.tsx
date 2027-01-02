import { useState } from "react";

import { MeasurementChecklist } from "@/components/garments/measurement-checklist";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { bi } from "@/lib/bilingual";
import {
  AGE_GROUPS,
  categoryOf,
  CUSTOM_DESIGN,
  DESIGN_SECTIONS,
  GENDERS,
  normalizeModelPricing,
  type DesignPart,
  type GarmentModel,
  type VersionEntry,
} from "@/lib/garment-models";


function designLabel(part: DesignPart): string {
  return part.designType === CUSTOM_DESIGN ? part.designName || CUSTOM_DESIGN : part.designType;
}

function Row({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null;
  return (
    <div className="grid gap-0.5 border-b py-2 last:border-b-0 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium whitespace-pre-line text-foreground">{value}</dd>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-background p-3">
      <h4 className="mb-1 font-semibold text-foreground">{title}</h4>
      {children}
    </section>
  );
}

const TAB_CLASS = "h-auto min-w-0 flex-col gap-0 px-1 py-1.5 whitespace-normal";

/** One model as the customer, the measurement expert and the tailor will each see it. */
export function ModelPreview({
  model,
  customerOnly = false,
}: {
  model: GarmentModel;
  customerOnly?: boolean;
}) {

  const [selectedVersion, setSelectedVersion] = useState<VersionEntry | null>(null);
  const shown: GarmentModel = selectedVersion?.snapshot
    ? { ...selectedVersion.snapshot, history: model.history }
    : model;
  const snapshots = [...model.history].reverse().filter((entry) => entry.snapshot);

  const category = categoryOf(shown.category);
  const gender = GENDERS.find((item) => item.id === shown.gender);
  const ageGroup = AGE_GROUPS.find((item) => item.id === shown.ageGroup);
  const chosenParts = shown.designParts.filter((part) => part.designType);
  const otherViews = [
    { src: shown.images.front, label: "Front view" },
    { src: shown.images.back, label: "Back view" },
    { src: shown.images.side, label: "Side view" },
  ].filter((image) => image.src);
  const { fabric, cutting, stitching, attachments, additionalNotes } = shown.production;
  const pricing = normalizeModelPricing(shown.pricing);


    return (
    <div className="space-y-3">
      {selectedVersion ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
          <span>
            {bi(
              `വേർഷൻ v${selectedVersion.version} (പഴയ സ്നാപ്ഷോട്ട്) കാണുന്നു`,
              `Viewing snapshot v${selectedVersion.version}`,
            )}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={() => setSelectedVersion(null)}>
            {bi("നിലവിലെ വേർഷനിലേക്ക് മടങ്ങുക", "Back to current")}
          </Button>
        </div>
      ) : null}

           <Tabs defaultValue="customer">
        {!customerOnly ? (
          <TabsList className="grid h-auto w-full grid-cols-4">
            <TabsTrigger value="customer" className={TAB_CLASS}>
              <span>ഉപഭോക്താവ്</span>
              <span className="text-xs font-normal">Customer</span>
            </TabsTrigger>
            <TabsTrigger value="expert" className={TAB_CLASS}>
              <span>അളവ് വിദഗ്ധൻ</span>
              <span className="text-xs font-normal">Measurement Expert</span>
            </TabsTrigger>
            <TabsTrigger value="tailor" className={TAB_CLASS}>
              <span>ടെയ്‌ലർ</span>
              <span className="text-xs font-normal">Tailor</span>
            </TabsTrigger>
            <TabsTrigger value="history" className={TAB_CLASS}>
              <span>ചരിത്രം</span>
              <span className="text-xs font-normal">History</span>
            </TabsTrigger>
          </TabsList>
        ) : null}


      <TabsContent value="customer" className="mt-4">
        <div className="grid gap-4 sm:grid-cols-[14rem_minmax(0,1fr)]">
          <div className="space-y-2">
            <div className="aspect-[3/4] overflow-hidden rounded-xl border bg-muted">
              {model.images.main ? (
                <img src={model.images.main} alt={model.name} className="size-full object-cover" />
              ) : (
                <p className="flex size-full items-center justify-center p-3 text-center text-sm text-muted-foreground">
                  ചിത്രം ഇല്ല · No image
                </p>
              )}
            </div>
            {otherViews.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {otherViews.map((image) => (
                  <img
                    key={image.label}
                    src={image.src}
                    alt={image.label}
                    loading="lazy"
                    className="aspect-[3/4] w-full rounded-lg border object-cover"
                  />
                ))}
              </div>
            ) : null}
          </div>
          <div className="min-w-0 space-y-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {category.ml} · {category.en} · {model.code}
              </p>
              <p className="text-xl font-bold text-foreground">
                {model.name || bi("പേരില്ല", "Untitled")}
              </p>
            </div>
            {model.description ? (
              <p className="text-sm whitespace-pre-line text-foreground">{model.description}</p>
            ) : null}
            <p className="text-sm text-muted-foreground">
              {gender ? `${gender.ml} · ${gender.en}` : ""}
              {gender && ageGroup ? " — " : ""}
              {ageGroup ? `${ageGroup.ml} · ${ageGroup.en}` : ""}
            </p>
            {chosenParts.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Design options">
                {chosenParts.map((part) => (
                  <li
                    key={part.key}
                    className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
                  >
                    {designLabel(part)}
                  </li>
                ))}
              </ul>
            ) : null}
                              {pricing.baseStitchingPrice != null || pricing.isPaidModel ? (
              <div className="space-y-1.5 rounded-xl border bg-muted/40 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pricing.isPaidModel && pricing.modelPurchaseCharge > 0
                        ? "bg-primary/15 text-primary"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {pricing.isPaidModel && pricing.modelPurchaseCharge > 0
                      ? `${bi("പെയ്ഡ് മോഡൽ", "Paid Model")}: ₹${pricing.modelPurchaseCharge.toFixed(2)}`
                      : bi("സൗജന്യ മോഡൽ (Free)", "Free Model")}
                  </span>
                </div>
                {pricing.baseStitchingPrice != null ? (
                  <>
                    <p className="font-semibold text-foreground">
                      {bi("തയ്യൽ നിരക്ക്", "Stitching Price")}: ₹
                      {(pricing.baseStitchingPrice + pricing.additionalCharge).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Base ₹{pricing.baseStitchingPrice.toFixed(2)}
                      {pricing.additionalCharge > 0
                        ? ` + Additional ₹${pricing.additionalCharge.toFixed(2)}`
                        : ""}
                      {pricing.isPaidModel && pricing.modelPurchaseCharge > 0
                        ? ` + Model ₹${pricing.modelPurchaseCharge.toFixed(2)}`
                        : ""}
                      {" · "}
                      {bi("കളക്ഷൻ ചാർജ് പ്രത്യേകം", "Collection charge separate")}
                    </p>
                  </>
                ) : null}
                {pricing.notes ? (
                  <p className="mt-1 text-xs text-muted-foreground">{pricing.notes}</p>
                ) : null}
              </div>
            ) : (
              <span className="inline-block rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                {bi("സൗജന്യ മോഡൽ (Free)", "Free Model")}
              </span>
            )}

          </div>
        </div>
      </TabsContent>
{!customerOnly ? (
  <>

              <TabsContent value="expert" className="mt-4 space-y-3">
        {(() => {
          const requiredCount = shown.measurements.filter((p) => p.required).length;
          const optionalCount = shown.measurements.length - requiredCount;
          return (
            <p className="text-sm text-muted-foreground">
              {requiredCount} നിർബന്ധം (Required), {optionalCount} ഐച്ഛികം (Optional) — ഈ ക്രമത്തിൽ
              എടുക്കുക.
            </p>
          );
        })()}
        <MeasurementChecklist points={shown.measurements} />
      </TabsContent>


      <TabsContent value="tailor" className="mt-4 space-y-3">
        {model.technicalSketch ? (
          <Block title={bi("ടെക്നിക്കൽ സ്കെച്ച്", "Technical Sketch")}>
            <img
              src={model.technicalSketch}
              alt="Technical sketch"
              loading="lazy"
              className="max-h-80 rounded-lg border object-contain"
            />
          </Block>
        ) : null}
        <Block title={bi("ഡിസൈൻ", "Design")}>
          {chosenParts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              ഡിസൈൻ തിരഞ്ഞെടുത്തിട്ടില്ല · No design options chosen
            </p>
          ) : (
            <ul className="space-y-3">
              {chosenParts.map((part) => {
                const section = DESIGN_SECTIONS.find((item) => item.key === part.key);
                return (
                  <li key={part.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-muted-foreground">
                        {section ? `${section.ml} · ${section.en}` : part.key}
                      </p>
                      <p className="font-medium text-foreground">{designLabel(part)}</p>
                      {part.description ? (
                        <p className="text-sm whitespace-pre-line text-foreground">{part.description}</p>
                      ) : null}
                      {part.notes ? (
                        <p className="text-sm whitespace-pre-line text-muted-foreground">{part.notes}</p>
                      ) : null}
                    </div>
                    {part.referenceImage ? (
                      <img
                        src={part.referenceImage}
                        alt={`${section?.en ?? part.key} reference`}
                        loading="lazy"
                        className="size-20 shrink-0 rounded-lg border object-cover"
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Block>
        <Block title={bi("തുണി", "Fabric")}>
          <dl>
            <Row label={bi("പ്രധാന തുണി", "Main Fabric")} value={fabric.mainFabric} />
            <Row
              label={bi("ലൈനിംഗ്", "Lining")}
              value={fabric.liningRequired ? fabric.liningType || "Required" : "വേണ്ട · Not required"}
            />
            <Row label={bi("തുണിയുടെ ദിശ", "Fabric Direction")} value={fabric.fabricDirection} />
            <Row label={bi("കുറിപ്പുകൾ", "Notes")} value={fabric.notes} />
          </dl>
        </Block>
        <Block title={bi("കട്ടിംഗ്", "Cutting")}>
          <dl>
            <Row label={bi("കട്ടിംഗ് കുറിപ്പുകൾ", "Cutting Notes")} value={cutting.notes} />
            <Row label={bi("സീം അലവൻസ്", "Seam Allowance")} value={cutting.seamAllowance} />
            <Row label={bi("പ്രത്യേക നിർദ്ദേശങ്ങൾ", "Special Instructions")} value={cutting.special} />
          </dl>
        </Block>
        <Block title={bi("തയ്യൽ", "Stitching")}>
          <dl>
            <Row label={bi("കഴുത്ത് ഫിനിഷിംഗ്", "Neck Finishing")} value={stitching.neckFinishing} />
            <Row label={bi("കൈ ഫിനിഷിംഗ്", "Sleeve Finishing")} value={stitching.sleeveFinishing} />
            <Row label={bi("വശത്തെ തയ്യൽ", "Side Stitching")} value={stitching.sideStitching} />
            <Row label={bi("ബോട്ടം ഫിനിഷിംഗ്", "Bottom Finishing")} value={stitching.bottomFinishing} />
            <Row label={bi("പ്രത്യേക നിർദ്ദേശങ്ങൾ", "Special Instructions")} value={stitching.special} />
            <Row label={bi("കൂടുതൽ കുറിപ്പുകൾ", "Additional Notes")} value={additionalNotes} />
          </dl>
        </Block>
        {attachments.length > 0 ? (
          <Block title={bi("അറ്റാച്ച്മെന്റുകൾ", "Attachments")}>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {attachments.map((src, index) => (
                <img
                  key={src.slice(-32) + String(index)}
                  src={src}
                  alt={`Attachment ${index + 1}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg border object-cover"
                />
              ))}
            </div>
          </Block>
        ) : null}
      </TabsContent>
                <TabsContent value="history" className="mt-4 space-y-3">
          {snapshots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              പബ്ലിഷ് ചെയ്ത പഴയ വേർഷൻ സ്നാപ്ഷോട്ടുകൾ ഇല്ല · No published version snapshots yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {snapshots.map((entry) => (
                <li
                  key={`${entry.version}-${entry.date}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background p-3"
                >
                  <div>
                    <p className="font-semibold text-foreground">v{entry.version}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(entry.date).toLocaleString()}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedVersion?.version === entry.version ? "default" : "outline"}
                    onClick={() => setSelectedVersion(entry)}
                  >
                    {bi("കാണുക", "View")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
          </>
      ) : null}
      </Tabs>

    </div>
  );
}
