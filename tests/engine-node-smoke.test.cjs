"use strict";

const assert = require("node:assert/strict");
const { createDuelEngine } = require("../basededados/engine-node-adapter.cjs");

function makeCards() {
  return Array.from({ length: 40 }, (_, index) => ({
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
}

function configure(engine, cards) {
  engine.setCards(cards);
  engine.setCardEffects({});
  engine.setEnemyDeck(cards.slice(0, 30));
  engine.initDuel();
}

(async () => {
  const cards = makeCards();
  const first = createDuelEngine({
    profiles: {
      account: { name: "AUTO DROP A", level: 1, hp: 8000 },
      opponent: { name: "NPC A", level: 1, hp: 8000 }
    }
  });
  const second = createDuelEngine({
    profiles: {
      account: { name: "AUTO DROP B", level: 1, hp: 8000 },
      opponent: { name: "NPC B", level: 1, hp: 8000 }
    }
  });

  configure(first, cards);
  configure(second, cards);

  assert.equal(first.state.hand.length, 5, "A partida A deve comprar 5 cartas iniciais.");
  assert.equal(first.state.enemyHandCards.length, 5, "O NPC A deve comprar 5 cartas iniciais.");
  assert.equal(second.state.turn, 1);
  assert.equal(second.state.activeSide, "player");

  const advanced = await first.endTurn(true);
  assert.equal(advanced, true, "O motor deve avançar o turno sem DOM.");
  assert.equal(first.state.activeSide, "player", "O turno do NPC deve devolver a vez ao jogador.");
  assert.ok(first.state.npcDiagnostics.some(item => item.phase === "turn"), "A IA original do NPC deve executar.");
  assert.ok(Object.keys(first.state.field).some(zone => zone.startsWith("enemy-m-")), "O NPC deve invocar no campo.");
  assert.equal(first.state.duelEnded, false);

  // A segunda partida permanece intacta após a primeira avançar.
  assert.equal(second.state.turn, 1, "Partidas simultâneas não podem compartilhar contador de turno.");
  assert.equal(second.state.activeSide, "player");
  assert.equal(Object.keys(second.state.field).length, 0, "O campo da partida B deve permanecer independente.");

  process.stdout.write(JSON.stringify({
    ok: true,
    engine: "basededados/engine.js",
    isolatedDuelInstances: 2,
    playerOpeningHand: first.state.hand.length,
    enemyOpeningHand: 5,
    npcSummoned: Object.keys(first.state.field).filter(zone => zone.startsWith("enemy-m-")).length,
    activeSideAfterNpcTurn: first.state.activeSide,
    turnCounter: first.state.turn,
    secondDuelUnchanged: second.state.turn === 1 && Object.keys(second.state.field).length === 0
  }, null, 2) + "\n");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
