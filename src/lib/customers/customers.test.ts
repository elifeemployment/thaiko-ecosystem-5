import { describe, expect, it } from "vitest";
import { canManageCustomers } from "@/lib/roles";
import {
  filterCustomers,
  normalizeCustomerPhone,
  validateCustomerInput,
  type CustomerRecord,
  type PanchayathOption,
} from "./types"; 

const samplePanchayath: PanchayathOption = {
  id: "p1",
  name: "Kottakkal",
  district: "Malappuram",
  state: "Kerala",
  ward_count: 10,
};

const sampleCustomers: CustomerRecord[] = [
  {
    id: "c1",
    full_name: "Fathima K",
    phone: "9876543210",
    panchayath_id: "p1",
    ward_number: 4,
    address_note: null,
    created_by: "u1",
    created_at: "2026-12-29T00:00:00Z",
    updated_at: "2026-12-29T00:00:00Z",
  },
  {
    id: "c2",
    full_name: "Amina P",
    phone: "9123456789",
    panchayath_id: null,
    ward_number: null,
    address_note: null,
    created_by: "u2",
    created_at: "2026-12-29T00:00:00Z",
    updated_at: "2026-12-29T00:00:00Z",
  },
];

describe("customer permissions", () => {
  it("allows only super_admin and admin", () => {
    expect(canManageCustomers(["super_admin"])).toBe(true);
    expect(canManageCustomers(["admin"])).toBe(true);
    expect(canManageCustomers(["measurement_expert"])).toBe(false);
    expect(canManageCustomers(["fashion_designer"])).toBe(false);
    expect(canManageCustomers(["tailor"])).toBe(false);
    expect(canManageCustomers([])).toBe(false);
  });
});


describe("customer validation & filtering", () => {
  it("normalizes pasted mobile numbers", () => {
    expect(normalizeCustomerPhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizeCustomerPhone("09876543210")).toBe("9876543210");
  });

  it("rejects out-of-range wards", () => {
    const res = validateCustomerInput(
      {
        full_name: "Fathima",
        phone: "9876543210",
        panchayath_id: "p1",
        ward_number: 11,
        address_note: null,
      },
      samplePanchayath,
    );
    expect(res.ok).toBe(false);
  });

  it("filters by name or phone digits", () => {
    expect(filterCustomers(sampleCustomers, "fathima")).toHaveLength(1);
    expect(filterCustomers(sampleCustomers, "91234")).toHaveLength(1);
    expect(filterCustomers(sampleCustomers, "")).toHaveLength(2);
  });
});
