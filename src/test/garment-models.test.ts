import { describe, expect, it } from "vitest";

import {
  blankModel,
  canApproveGarmentModels,
  canManageGarmentModels,
  canPublishGarmentModels,
  duplicateModel,
  generateModelCode,
  publishIssues,
  publishModel,
  saveAsDraft,
  submitForApproval,
  type GarmentModel,
} from "@/lib/garment-models";

const NOW = "2026-12-27T00:00:00.000Z";

function ids() {
  let counter = 0;
  return () => `id-${++counter}`;
}

function completeModel(): GarmentModel {
  const model = blankModel([], NOW, ids());
  return {
    ...model,
    name: "Test Churidar",
    description: "A test model",
    images: { ...model.images, main: "data:image/jpeg;base64,x" },
    designParts: model.designParts.map((part) =>
      part.key === "neck" ? { ...part, designType: "Round Neck", designName: "Round Neck" } : part,
    ),
    production: { ...model.production, fabric: { ...model.production.fabric, mainFabric: "Cotton" } },
    pricing: {
      baseStitchingPrice: 500,
      additionalCharge: 0,
      isPaidModel: false,
      modelPurchaseCharge: 0,
      notes: "",
    },
  };
}



describe("who works with garment models", () => {
  it("lets super admins, admins and fashion designers manage, and only admins publish", () => {
    for (const role of ["super_admin", "admin"] as const) {
      expect(canManageGarmentModels([role])).toBe(true);
      expect(canPublishGarmentModels([role])).toBe(true);
    }
    expect(canManageGarmentModels(["fashion_designer"])).toBe(true);
    expect(canPublishGarmentModels(["fashion_designer"])).toBe(false);
  });

  it("keeps measurement experts and tailors out", () => {
    for (const role of ["measurement_expert", "tailor"] as const) {
      expect(canManageGarmentModels([role])).toBe(false);
      expect(canPublishGarmentModels([role])).toBe(false);
    }
  });
});

describe("model codes", () => {
  it("gives the next free number within the category", () => {
    expect(generateModelCode("churidar", ["THK-CHU-0001", "THK-CHU-0003", "THK-KUR-0009"])).toBe(
      "THK-CHU-0004",
    );
    expect(generateModelCode("blouse", [])).toBe("THK-BLO-0001");
  });
});

describe("publishing", () => {
  it("refuses a model with missing required details", () => {
    const model = blankModel([], NOW, ids());
    expect(publishIssues(model).length).toBeGreaterThan(0);
    expect(() => publishModel(model, NOW, "Admin", "")).toThrow();
  });

  it("creates the next version each time and records who published", () => {
    const first = publishModel(completeModel(), NOW, "Anjali", "First");
    expect(first.status).toBe("published");
    expect(first.publishedVersion).toBe(1);
    const second = publishModel(first, NOW, "Anjali", "Second");
    expect(second.publishedVersion).toBe(2);
    expect(second.history.map((entry) => entry.version)).toEqual([1, 2]);
    expect(second.history[1]?.by).toBe("Anjali");
  });

   it("starts a duplicate as an unpublished draft with its own code", () => {
    const newId = ids();
    const published = publishModel(
      { ...completeModel(), id: newId() },
      NOW,
      "Anjali",
      "",
    );
    const copy = duplicateModel(published, [published.code], NOW, newId);
    expect(copy.status).toBe("draft");
    expect(copy.publishedVersion).toBe(0);
    expect(copy.history).toEqual([]);
    expect(copy.code).toBe("THK-CHU-0002");
       expect(copy.id).not.toBe(published.id);
  });
});

describe("approval", () => {
  it("lets only super admins and admins approve", () => {
    expect(canApproveGarmentModels(["super_admin"])).toBe(true);
    expect(canApproveGarmentModels(["admin"])).toBe(true);
    expect(canApproveGarmentModels(["fashion_designer"])).toBe(false);
  });

  it("moves a complete model from draft to pending approval to published", () => {
    const draft = saveAsDraft(completeModel(), NOW);
    expect(draft.status).toBe("draft");
    const pending = submitForApproval(draft, NOW);
    expect(pending.status).toBe("pending_approval");
    expect(pending.publishedVersion).toBe(0);
    const approved = publishModel(pending, NOW, "Admin", "Approved");
    expect(approved.status).toBe("published");
    expect(approved.publishedVersion).toBe(1);
  });

  it("refuses to send an incomplete model for approval", () => {
    expect(() => submitForApproval(blankModel([], NOW, ids()), NOW)).toThrow();
  });
});
