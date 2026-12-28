/** @jest-environment node */
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase-admin";
import { getEquipmentReleaseMode } from "./release-mode-server";
import { requireEquipmentPage } from "./api-auth";
import {
  publicEquipmentCatalogResponse, requireEquipmentShop,
  requireEquipmentStaff, requireEquipmentPayment, requireEquipmentBackoffice,
} from "./api-auth";

jest.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_HTTP_ERROR_FALLBACK;404"); } }));
jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("@/lib/firebase-admin", () => ({
  adminAuth: { verifySessionCookie: jest.fn() },
  getFirestoreAdmin: jest.fn(() => ({})),
}));
jest.mock("./release-mode-server", () => ({ getEquipmentReleaseMode: jest.fn() }));
const mode = jest.mocked(getEquipmentReleaseMode);
const verify = jest.mocked(adminAuth.verifySessionCookie);

function session(role: string, verified = true) {
  jest.mocked(cookies).mockResolvedValue({
    get: () => ({ value: "test-session" }),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
  verify.mockResolvedValue({ uid: "test-user", role, email_verified: verified } as Awaited<ReturnType<typeof verify>>);
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(cookies).mockResolvedValue({ get: () => undefined } as unknown as Awaited<ReturnType<typeof cookies>>);
});

it("allows open public catalogue without an authentication check", async () => {
  mode.mockResolvedValue("open");
  expect(await publicEquipmentCatalogResponse()).toBeNull();
  expect(verify).not.toHaveBeenCalled();
});

it("denies public catalogue in preparation and disabled modes", async () => {
  mode.mockResolvedValue("preparation");
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
  session("player");
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
  session("admin", false);
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
  session("coach");
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
  session("treasurer");
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
  session("secretary");
  expect(await publicEquipmentCatalogResponse()).toBeNull();
  session("admin");
  expect(await publicEquipmentCatalogResponse()).toBeNull();
  mode.mockResolvedValue("disabled");
  expect((await publicEquipmentCatalogResponse())?.status).toBe(404);
});

it("blocks all sales guards even for an authenticated admin in preparation", async () => {
  mode.mockResolvedValue("preparation");
  session("admin");
  for (const guard of [requireEquipmentShop, requireEquipmentStaff, requireEquipmentPayment, requireEquipmentBackoffice]) {
    const result = await guard();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(404);
  }
  expect((await requireEquipmentStaff("catalog")).ok).toBe(true);
  session("secretary");
  expect((await requireEquipmentStaff("catalog")).ok).toBe(true);
  session("coach");
  expect((await requireEquipmentStaff("catalog")).ok).toBe(false);
});

it("preserves staff-only write access, player checkout, and verified-session requirements when open", async () => {
  mode.mockResolvedValue("open");
  session("player");
  expect((await requireEquipmentShop()).ok).toBe(true);
  expect((await requireEquipmentStaff("catalog")).ok).toBe(false);
  session("admin", false);
  expect((await requireEquipmentShop()).ok).toBe(false);
});

it("rejects direct sales pages and catalogue pages independent of navigation", async () => {
  mode.mockResolvedValue("preparation");
  session("player");
  await expect(requireEquipmentPage("catalog")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  session("coach");
  await expect(requireEquipmentPage("catalog")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  session("admin");
  await expect(requireEquipmentPage("catalog")).resolves.toBeUndefined();
  await expect(requireEquipmentPage("sales")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  mode.mockResolvedValue("disabled");
  await expect(requireEquipmentPage("catalog")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
});
