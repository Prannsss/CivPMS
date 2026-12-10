import { describe, expect, it } from "vitest";
import { authPopupFeatures, authPopupResultPath, parseAuthPopupMessage } from "./auth-popup";

describe("parseAuthPopupMessage", () => {
  it("accepts a success and keeps a safe next path", () => {
    expect(parseAuthPopupMessage({ type: "civpms-auth-popup", ok: true, next: "/projects/1" }, "/onboarding")).toEqual({
      type: "civpms-auth-popup",
      ok: true,
      next: "/projects/1",
    });
  });

  it("replaces an unsafe next path with the fallback", () => {
    const parsed = parseAuthPopupMessage({ type: "civpms-auth-popup", ok: true, next: "//evil.example" }, "/onboarding");
    expect(parsed).toEqual({ type: "civpms-auth-popup", ok: true, next: "/onboarding" });
  });

  it("accepts an error and rejects anything else", () => {
    expect(parseAuthPopupMessage({ type: "civpms-auth-popup", ok: false, error: "oauth_failed" }, "/")).toEqual({
      type: "civpms-auth-popup",
      ok: false,
      error: "oauth_failed",
    });
    expect(parseAuthPopupMessage({ type: "other", ok: true, next: "/" }, "/")).toBeNull();
    expect(parseAuthPopupMessage("hello", "/")).toBeNull();
    expect(parseAuthPopupMessage({ type: "civpms-auth-popup", ok: false }, "/")).toBeNull();
  });
});

describe("authPopupFeatures", () => {
  it("centres a 500×640 window over the current one", () => {
    expect(authPopupFeatures({ x: 100, y: 50, width: 1500, height: 900 })).toBe(
      "popup=yes,width=500,height=640,left=600,top=180",
    );
  });

  it("never goes off-screen to the left or top", () => {
    expect(authPopupFeatures({ x: 0, y: 0, width: 360, height: 500 })).toBe("popup=yes,width=360,height=500,left=0,top=0");
  });
});

describe("authPopupResultPath", () => {
  it("encodes next or error", () => {
    expect(authPopupResultPath({ next: "/invite/abc?x=1" })).toBe("/auth/popup?next=%2Finvite%2Fabc%3Fx%3D1");
    expect(authPopupResultPath({ error: "oauth_failed" })).toBe("/auth/popup?error=oauth_failed");
  });
});
