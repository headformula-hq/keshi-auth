import { expect, test } from "vitest";
import { defineAuth, isProtectedPath } from "./config";

const paths = {
  signIn: "/login",
  afterSignIn: "/app",
  afterSignOut: "/",
  protected: ["/app", "/onboarding"],
};

test("defineAuth applica il callbackPath predefinito", () => {
  const auth = defineAuth({ appName: "Test", providers: ["otp"], paths });
  expect(auth.callbackPath).toBe("/auth/callback");
});

test("defineAuth rispetta un callbackPath esplicito", () => {
  const auth = defineAuth({
    appName: "Test",
    providers: ["otp"],
    paths,
    callbackPath: "/accesso/callback",
  });
  expect(auth.callbackPath).toBe("/accesso/callback");
});

test("una route protetta copre sé stessa e tutto ciò che le sta sotto", () => {
  expect(isProtectedPath("/app", paths.protected)).toBe(true);
  expect(isProtectedPath("/app/avvisi", paths.protected)).toBe(true);
  expect(isProtectedPath("/onboarding/brand/attesa", paths.protected)).toBe(true);
});

test("il prefisso non deve catturare route che iniziano allo stesso modo", () => {
  // Il bug classico di startsWith: "/app" non deve proteggere "/applicazioni".
  expect(isProtectedPath("/applicazioni", paths.protected)).toBe(false);
  expect(isProtectedPath("/appuntamenti", paths.protected)).toBe(false);
  expect(isProtectedPath("/", paths.protected)).toBe(false);
  expect(isProtectedPath("/login", paths.protected)).toBe(false);
});
