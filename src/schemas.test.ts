import { expect, test } from "vitest";
import { emailSchema, otpSchema } from "./schemas";

test("emailSchema accetta un indirizzo valido e rifiuta il resto", () => {
  expect(emailSchema.safeParse("mario@example.com").success).toBe(true);
  expect(emailSchema.safeParse("mario").success).toBe(false);
  expect(emailSchema.safeParse("").success).toBe(false);
  expect(emailSchema.safeParse(null).success).toBe(false);
});

test("otpSchema ripulisce i separatori: gli utenti incollano il codice come lo vedono", () => {
  expect(otpSchema.parse("123456")).toBe("123456");
  expect(otpSchema.parse("123 456")).toBe("123456");
  expect(otpSchema.parse("12-34-56")).toBe("123456");
});

test("otpSchema rifiuta codici di lunghezza sbagliata o non numerici", () => {
  expect(otpSchema.safeParse("12345").success).toBe(false);
  expect(otpSchema.safeParse("1234567").success).toBe(false);
  expect(otpSchema.safeParse("abcdef").success).toBe(false);
  expect(otpSchema.safeParse(123456).success).toBe(false);
});
