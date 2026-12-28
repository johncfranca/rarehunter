"use strict";

// Executa o motor de duelo original em um contexto Node isolado por partida.
// Cada chamada cria estado, armazenamento e perfis próprios: duelos simultâneos
// não compartilham mão, campo, LP, deck ou cemitério.

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ENGINE_SOURCE = fs.readFileSync(path.join(__dirname, "engine.js"), "utf8");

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

function createDuelEngine(options = {}) {
  const context = {
    console,
    URLSearchParams,
    location: { search: String(options.search || "") },
    sessionStorage: createMemoryStorage(),
    localStorage: createMemoryStorage(),
    DUEL_PROFILES: {
      account: { name: "AUTO DROP", level: 1, hp: 8000 },
      opponent: { name: "NPC", level: 1, hp: 8000 },
      ...(options.profiles || {})
    }
  };
  context.window = context;

  vm.runInNewContext(ENGINE_SOURCE, context, {
    filename: "basededados/engine.js",
    timeout: 5000
  });

  if (!context.DuelEngine) {
    throw new Error("O motor original não inicializou DuelEngine no contexto Node.js.");
  }

  return context.DuelEngine;
}

module.exports = { createDuelEngine };
