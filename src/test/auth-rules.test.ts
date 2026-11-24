import { describe, expect, it } from "vitest";
import { isEmail, isValidUsername, validateSignUpInput } from "@/lib/auth-types";

const base = { email: "a@b.co", username: "jaan_99", displayName: "Jaan", password: "12345678" };

describe("Estonic ID sign-up rules", () => {
  it("accepts usernames of 3-24 lowercase letters, digits or underscores", () => {
    expect(isValidUsername("abc")).toBe(true);
    expect(isValidUsername("a".repeat(24))).toBe(true);
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("a".repeat(25))).toBe(false);
    expect(isValidUsername("Jaan")).toBe(false);
    expect(isValidUsername("jaan-k")).toBe(false);
  });

  it("requires passwords of at least 8 characters", () => {
    expect(() => validateSignUpInput({ ...base, password: "1234567" })).toThrow(/at least 8/);
    expect(validateSignUpInput(base).password).toBe("12345678");
  });

  it("limits display names to 1-60 characters", () => {
    expect(() => validateSignUpInput({ ...base, displayName: "  " })).toThrow(/display name/);
    expect(() => validateSignUpInput({ ...base, displayName: "x".repeat(61) })).toThrow(/display name/);
  });

  it("normalizes email and username to lowercase", () => {
    const out = validateSignUpInput({ ...base, email: " A@B.CO ", username: " JAAN_99 " });
    expect(out.email).toBe("a@b.co");
    expect(out.username).toBe("jaan_99");
  });

  it("detects email vs username identifiers", () => {
    expect(isEmail("user@example.com")).toBe(true);
    expect(isEmail("jaan_99")).toBe(false);
  });
});
