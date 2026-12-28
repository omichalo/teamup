/** @jest-environment node */
import { getEquipmentReleaseMode } from "./release-mode-server";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { isProductionFirebaseProject } from "@/lib/firebase-admin-project";
import { equipmentCapabilityAllowed, equipmentLinkVisible } from "./release-mode";

jest.mock("@/lib/firebase-admin", () => ({ getFirestoreAdmin: jest.fn() }));
jest.mock("@/lib/firebase-admin-project", () => ({ isProductionFirebaseProject: jest.fn() }));

const get = jest.fn();
const doc = jest.fn(() => ({ get }));
const collection = jest.fn(() => ({ doc }));
const previousDefault = process.env.EQUIPMENT_SHOP_DEFAULT_MODE;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(isProductionFirebaseProject).mockReturnValue(false);
  jest.mocked(getFirestoreAdmin).mockReturnValue({ collection } as unknown as ReturnType<typeof getFirestoreAdmin>);
  process.env.EQUIPMENT_SHOP_DEFAULT_MODE = "preparation";
});

afterAll(() => {
  if (previousDefault === undefined) delete process.env.EQUIPMENT_SHOP_DEFAULT_MODE;
  else process.env.EQUIPMENT_SHOP_DEFAULT_MODE = previousDefault;
});

it("uses the deployment default only for an absent document", async () => {
  get.mockResolvedValueOnce({ exists: false });
  expect(await getEquipmentReleaseMode()).toBe("preparation");
  expect(collection).toHaveBeenCalledWith("featureFlags");
  expect(doc).toHaveBeenCalledWith("equipmentShop");
});

it("reads the current override on each request", async () => {
  get.mockResolvedValueOnce({ exists: true, data: () => ({ mode: "open" }) })
    .mockResolvedValueOnce({ exists: true, data: () => ({ mode: "disabled" }) });
  expect(await getEquipmentReleaseMode()).toBe("open");
  expect(await getEquipmentReleaseMode()).toBe("disabled");
});

it("fails closed for missing, invalid or unreadable configuration", async () => {
  process.env.EQUIPMENT_SHOP_DEFAULT_MODE = "open";
  get.mockResolvedValueOnce({ exists: true, data: () => ({ mode: "typo" }) });
  expect(await getEquipmentReleaseMode()).toBe("disabled");
  get.mockResolvedValueOnce({ exists: true, data: () => ({}) });
  expect(await getEquipmentReleaseMode()).toBe("disabled");
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    get.mockRejectedValueOnce(new Error("unavailable"));
    expect(await getEquipmentReleaseMode()).toBe("disabled");
  } finally { log.mockRestore(); }
  delete process.env.EQUIPMENT_SHOP_DEFAULT_MODE;
  get.mockResolvedValueOnce({ exists: false });
  expect(await getEquipmentReleaseMode()).toBe("disabled");
});


it("caps an explicit production open flag at preparation, including direct API and menu capability", async () => {
  jest.mocked(isProductionFirebaseProject).mockReturnValue(true);
  get.mockResolvedValueOnce({ exists: true, data: () => ({ mode: "open" }) });
  const mode = await getEquipmentReleaseMode();
  expect(mode).toBe("preparation");
  expect(equipmentCapabilityAllowed(mode, "sales", "admin")).toBe(false);
  expect(equipmentCapabilityAllowed(mode, "catalog", "admin")).toBe(true);
  expect(equipmentCapabilityAllowed(mode, "catalog", "secretary")).toBe(true);
  expect(equipmentCapabilityAllowed(mode, "catalog", "coach")).toBe(false);
  expect(equipmentCapabilityAllowed(mode, "catalog", "treasurer")).toBe(false);
  expect(equipmentCapabilityAllowed(mode, "catalog", "player")).toBe(false);
  expect(equipmentLinkVisible("/club/materiel", mode, "player")).toBe(false);
  expect(equipmentLinkVisible("/club/materiel/panier", mode, "admin")).toBe(false);
});

it("caps a production open environment default even when the flag is absent", async () => {
  jest.mocked(isProductionFirebaseProject).mockReturnValue(true);
  process.env.EQUIPMENT_SHOP_DEFAULT_MODE = "open";
  get.mockResolvedValueOnce({ exists: false });
  expect(await getEquipmentReleaseMode()).toBe("preparation");
});

it.each(["disabled", "preparation"])("keeps production mode %s restrictive", async (mode) => {
  jest.mocked(isProductionFirebaseProject).mockReturnValue(true);
  get.mockResolvedValueOnce({ exists: true, data: () => ({ mode }) });
  expect(await getEquipmentReleaseMode()).toBe(mode);
});

it("fails closed if the effective Firebase project cannot be established", async () => {
  jest.mocked(isProductionFirebaseProject).mockImplementationOnce(() => { throw new Error("unknown project"); });
  get.mockResolvedValueOnce({ exists: true, data: () => ({ mode: "open" }) });
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  try { expect(await getEquipmentReleaseMode()).toBe("disabled"); }
  finally { log.mockRestore(); }
});
