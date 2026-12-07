import { USER_ROLES } from "@/lib/auth/roles";
import {
  canAccessExpenseClaim,
  canEditExpenseDraft,
  canManageExpenseClaim,
  isExpenseManager,
  isSelfManagedExpense,
} from "./access";

describe("expense access", () => {
  it("treats admin and treasurer as managers", () => {
    expect(isExpenseManager(USER_ROLES.ADMIN)).toBe(true);
    expect(isExpenseManager(USER_ROLES.TREASURER)).toBe(true);
    expect(isExpenseManager(USER_ROLES.SECRETARY)).toBe(false);
  });

  it("allows owner and managers to view submitted claims", () => {
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.PLAYER,
        uid: "u1",
        createdByUid: "u1",
        status: "submitted",
      })
    ).toBe(true);
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.TREASURER,
        uid: "t1",
        createdByUid: "u1",
        status: "submitted",
      })
    ).toBe(true);
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.PLAYER,
        uid: "u2",
        createdByUid: "u1",
        status: "submitted",
      })
    ).toBe(false);
  });

  it("hides other users drafts from managers", () => {
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.TREASURER,
        uid: "t1",
        createdByUid: "u1",
        status: "draft",
      })
    ).toBe(false);
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.ADMIN,
        uid: "a1",
        createdByUid: "u1",
        status: "draft",
      })
    ).toBe(false);
    expect(
      canAccessExpenseClaim({
        role: USER_ROLES.TREASURER,
        uid: "t1",
        createdByUid: "t1",
        status: "draft",
      })
    ).toBe(true);
  });

  it("allows a manager to treat their own claim (single validator)", () => {
    expect(canManageExpenseClaim({ role: USER_ROLES.TREASURER })).toBe(true);
    expect(
      isSelfManagedExpense({ uid: "t1", createdByUid: "t1" })
    ).toBe(true);
    expect(
      isSelfManagedExpense({ uid: "t1", createdByUid: "u1" })
    ).toBe(false);
  });

  it("allows draft edits only for owner", () => {
    expect(
      canEditExpenseDraft({
        role: USER_ROLES.PLAYER,
        uid: "u1",
        createdByUid: "u1",
        status: "draft",
      })
    ).toBe(true);
    expect(
      canEditExpenseDraft({
        role: USER_ROLES.ADMIN,
        uid: "a1",
        createdByUid: "u1",
        status: "draft",
      })
    ).toBe(false);
  });
});
