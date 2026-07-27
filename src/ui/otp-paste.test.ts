import { expect, test } from "vitest";
import { digitsFrom } from "./otp-paste";

test("estrae le cifre da un incolla sporco", () => {
  // Gli utenti selezionano il codice insieme al testo che lo circonda.
  expect(digitsFrom("123456")).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(digitsFrom("123 456")).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(digitsFrom("Il tuo codice: 123456")).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("tronca a sei cifre", () => {
  expect(digitsFrom("12345678")).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("un incolla parziale restituisce solo quello che ha", () => {
  expect(digitsFrom("12")).toEqual(["1", "2"]);
  expect(digitsFrom("nessuna cifra")).toEqual([]);
});
