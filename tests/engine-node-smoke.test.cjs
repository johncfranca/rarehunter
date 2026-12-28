"use strict";

const assert = require("node:assert/strict");
const engine = require("../basededados/engine-node-adapter.cjs");

const cards = Array.from({ length: 40 }, (_, index) => ({
  Id: 1001 + index,
  Name: "Test Monster " + (index + 1),
  Type: index % 7,
  Attribute: index % 6,
  Level: 4,
  Attack: 700 + ((index * 137) % 1800),
  Defense: 500 + ((index * 113) % 1700),
  GuardianStarA: (index % 10) + 1,
  GuardianStarB: ((index + 4) % 10) + 1,
  Fusions: []
}));

engine.setCards(cards);
engine.setCardEffects({});
engine.setEnemyDeck(cards.slice(0, 30));
engine.profiles.account = { name: "AUTO DROP TEST", level: 1, hp: 8000 };
engine.profiles.opponent = { name: "NPC TEST", level: 1, hp: 8000 };
engine.initDuel();

assert.equal(engine.state.hand.length, 5, "O jogador deve comprar 5 cartas iniciais.");
assert.equal(engine.state.enemyHandCards.length, 5, "O NPC deve comprar 5 cartas iniciais.");
assert.equal(engine.state.activeSide, "player");
assert.equal(engine.state.turn, 1);

(async () => {
  const advanced = await engine.endTurn(true);
  assert.equal(advanced, true, "O motor deve avançar o turno sem DOM.");
  assert.equal(engine.state.activeSide, "player", "O turno do NPC deve terminar e devolver a vez ao jogador.");
  assert.ok(engine.state.npcDiagnostics.some(item => item.phase === "turn"), "A IA real do NPC deve executar uma decisão.");
  assert.ok(Object.keys(engine.state.field).some(zone => zone.startsWith("enemy-m-")), "O NPC deve conseguir invocar no campo de teste.");
  assert.equal(engine.state.duelEnded, false);
  process.stdout.write(JSON.stringify({
    ok: true,
    engine: "basededados/engine.js",
    playerOpeningHand: engine.state.hand.length,
    enemyOpeningHand: 5,
    npcSummoned: Object.keys(engine.state.field).filter(zone => zone.startsWith("enemy-m-")).length,
    activeSideAfterNpcTurn: engine.state.activeSide,
    turnCounter: engine.state.turn
  }, null, 2) + "\n");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
