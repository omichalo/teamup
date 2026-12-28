/** @jest-environment node */
import { getEquipmentReleaseMode } from "./release-mode-server";
import { getFirestoreAdmin } from "@/lib/firebase-admin";

jest.mock("@/lib/firebase-admin", () => ({ getFirestoreAdmin: jest.fn() }));

const get = jest.fn();
const doc = jest.fn(() => ({ get }));
const collection = jest.fn(() => ({ doc }));
const previousDefault = process.env.EQUIPMENT_SHOP_DEFAULT_MODE;

beforeEach(() => {
  jest.clearAllMocks();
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
