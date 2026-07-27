import { expect, test } from "vitest";
import { isNewUser } from "./user";

test("è nuovo chi non ha mai fatto un accesso precedente", () => {
  expect(isNewUser({ created_at: "2026-07-27T10:00:00Z", last_sign_in_at: null })).toBe(true);
  expect(isNewUser({ created_at: "2026-07-27T10:00:00Z" })).toBe(true);
});

test("è nuovo chi accede entro pochi istanti dalla creazione dell'account", () => {
  expect(
    isNewUser({ created_at: "2026-07-27T10:00:00Z", last_sign_in_at: "2026-07-27T10:00:01Z" }),
  ).toBe(true);
});

test("non è nuovo chi era già registrato", () => {
  expect(
    isNewUser({ created_at: "2026-01-01T10:00:00Z", last_sign_in_at: "2026-07-27T10:00:00Z" }),
  ).toBe(false);
});

test("date illeggibili non devono far passare un utente per nuovo", () => {
  expect(isNewUser({ created_at: "boh", last_sign_in_at: "boh" })).toBe(false);
});
