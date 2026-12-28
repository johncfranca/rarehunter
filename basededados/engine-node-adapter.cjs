"use strict";

// Adapter mínimo para executar o motor real do RARE HUNTER em Node.js.
// Não substitui regras nem implementa um segundo motor: apenas fornece
// os objetos de ambiente que o arquivo engine.js espera no navegador.

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(String(key)) ? values.get(String(key)) : null; },
    setItem(key, value) { values.set(String(key), String(value)); },
    removeItem(key) { values.delete(String(key)); },
    clear() { values.clear(); },
    key(index) { return [...values.keys()][index] ?? null; },
    get length() { return values.size; }
  };
}

if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.sessionStorage === "undefined") globalThis.sessionStorage = createMemoryStorage();
if (typeof globalThis.localStorage === "undefined") globalThis.localStorage = createMemoryStorage();
if (typeof globalThis.location === "undefined") globalThis.location = { search: "" };
if (!globalThis.DUEL_PROFILES) {
  globalThis.DUEL_PROFILES = {
    account: { name: "AUTO DROP TEST", level: 1, hp: 8000 },
    opponent: { name: "NPC TEST", level: 1, hp: 8000 }
  };
}

require("./engine.js");

if (!globalThis.DuelEngine) {
  throw new Error("O engine.js não inicializou DuelEngine no ambiente Node.js.");
}

module.exports = globalThis.DuelEngine;
