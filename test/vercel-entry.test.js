import assert from "node:assert/strict";
import test from "node:test";
import app from "../index.js";

test("la entrada de Vercel exporta una aplicación Express", () => {
  assert.equal(typeof app, "function");
  assert.equal(typeof app.listen, "function");
});
