(function (global) {
  "use strict";

  const MAX_HAND_SIZE = 5;
  const HEISHIN_HAND_SIZE = MAX_HAND_SIZE;
  const ENEMY_VISIBLE_HAND_SIZE = 5;
  const MAX_FUSION_CARDS = 5;

  const FALLBACK_CARDS = [
    { Id: 1, Name: "Blue-Eyes White Dragon", Type: 0, Attribute: 5, Level: 8, Attack: 3000, Defense: 2500, Fusions: [] },
    { Id: 2, Name: "Mystical Elf", Type: 1, Attribute: 5, Level: 4, Attack: 800, Defense: 2000, Fusions: [] },
    { Id: 3, Name: "Hitotsu-me Giant", Type: 4, Attribute: 4, Level: 4, Attack: 1200, Defense: 1000, Fusions: [] },
    { Id: 661, Name: "Crush Card", Type: 20, Attribute: 6, Level: 0, Attack: 0, Defense: 0, Fusions: [] },
    { Id: 682, Name: "Eatgaboon", Type: 21, Attribute: 7, Level: 0, Attack: 0, Defense: 0, Fusions: [] },
    { Id: 713, Name: "Meteor B. Dragon", Type: 0, Attribute: 4, Level: 8, Attack: 3500, Defense: 2000, Fusions: [] }
  ];

  const PLAYER_MON_ZONES = ["player-m-1", "player-m-2", "player-m-3", "player-m-4", "player-m-5"];
  const PLAYER_ST_ZONES = ["player-st-1", "player-st-2", "player-st-3", "player-st-4", "player-st-5"];
  const ENEMY_MON_ZONES = ["enemy-m-1", "enemy-m-2", "enemy-m-3", "enemy-m-4", "enemy-m-5"];
  const ENEMY_ST_ZONES = ["enemy-st-1", "enemy-st-2", "enemy-st-3", "enemy-st-4", "enemy-st-5"];

  const NUMERIC_TYPE_MAP = {
    0: "Dragon", 1: "Spellcaster", 2: "Zombie", 3: "Warrior",
    4: "Beast-Warrior", 5: "Beast", 6: "Winged Beast", 7: "Fiend",
    8: "Fairy", 9: "Insect", 10: "Dinosaur", 11: "Reptile",
    12: "Fish", 13: "Sea Serpent", 14: "Machine", 15: "Thunder",
    16: "Aqua", 17: "Pyro", 18: "Rock", 19: "Plant",
    20: "Magic", 21: "Trap", 22: "Ritual", 23: "Equip",
    24: "Besta Divina"
  };

  const NUMERIC_ATTRIBUTE_MAP = {
    0: "Light",
    1: "Dark",
    2: "Earth",
    3: "Water",
    4: "Fire",
    5: "Wind",
    6: "Magic/Equip/Ritual",
    7: "Trap",
    8: "Divine"
  };

  const MAGIC_TYPE_IDS = new Set([20]);
  const TRAP_TYPE_IDS = new Set([21]);
  const RITUAL_TYPE_IDS = new Set([22]);
  const EQUIP_TYPE_IDS = new Set([23]);
  const EQUIP_BONUS = 500;
  const EQUIP_COMPATIBILITY = new Map([
    [301, new Set([12, 15, 26, 27, 29, 33, 38, 41, 43, 64, 66, 78, 92, 93, 100, 110, 118, 120, 131, 133, 138, 147, 151, 156, 160, 161, 165, 166, 172, 185, 196, 199, 212, 224, 231, 235, 250, 252, 256, 262, 265, 266, 286, 290, 291, 293, 299, 352, 354, 362, 389, 399, 434, 456, 479, 502, 511, 553, 572, 601, 609, 701, 704])],
    [315, new Set([1, 4, 7, 10, 11, 31, 32, 37, 39, 46, 47, 51, 68, 69, 73, 76, 77, 79, 80, 81, 82, 87, 94, 97, 105, 122, 138, 168, 188, 200, 217, 222, 223, 294, 296, 298, 300, 353, 357, 358, 360, 380, 382, 383, 386, 409, 424, 425, 426, 427, 442, 443, 447, 448, 472, 497, 500, 502, 508, 509, 545, 552, 555, 561, 566, 568, 570, 571, 573, 603, 613, 705, 706, 711, 712, 713])]
  ]);

  let cardsById = new Map();
  let fusionLookup = new Map();
  let conditionalFusionRules = [];

  function toFiniteNumber(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v.trim());
      if (Number.isFinite(n)) return n;
    }
    return null;
  }

  function makePairKey(idA, idB) {
    const a = Number(idA);
    const b = Number(idB);
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }

  function rebuildCardIndexes(cardList) {
    cardsById = new Map();
    fusionLookup = new Map();

    for (const card of cardList) {
      const id = toFiniteNumber(card?.Id ?? card?.id);
      if (!card || id === null) continue;
      cardsById.set(id, card);
    }

    for (const card of cardList) {
      if (!card || !Array.isArray(card.Fusions)) continue;
      for (const f of card.Fusions) {
        if (!f || typeof f !== "object") continue;
        const c1 = toFiniteNumber(f._card1 ?? f.card1 ?? f.Card1 ?? f.a);
        const c2 = toFiniteNumber(f._card2 ?? f.card2 ?? f.Card2 ?? f.b);
        const res = toFiniteNumber(f._result ?? f.result ?? f.Result ?? card.Id);
        if (c1 !== null && c2 !== null && res !== null) {
          const pairKey = makePairKey(c1, c2);
          const results = fusionLookup.get(pairKey) || [];
          if (!results.includes(res)) results.push(res);
          fusionLookup.set(pairKey, results);
        }
      }
    }
  }

  function setFusionRules(rules) {
    conditionalFusionRules = Array.isArray(rules)
      ? rules.filter(rule => rule && Array.isArray(rule.materials) && rule.materials.length === 2 && Number.isFinite(toFiniteNumber(rule.resultId)))
      : [];
    return conditionalFusionRules.length;
  }

  function matchesFusionMaterial(card, condition) {
    if (!card || !condition || typeof condition !== "object") return false;
    const id = toFiniteNumber(card.Id ?? card.id);
    const type = toFiniteNumber(card.Type ?? card.CardType ?? card.type);
    const attribute = toFiniteNumber(card.Attribute ?? card.attribute);
    const atk = getCardAtk(card);
    if (condition.cardId != null && id !== toFiniteNumber(condition.cardId)) return false;
    if (condition.type != null && type !== toFiniteNumber(condition.type)) return false;
    if (condition.attribute != null && attribute !== toFiniteNumber(condition.attribute)) return false;
    if (condition.minAtk != null && atk < Number(condition.minAtk)) return false;
    if (condition.maxAtk != null && atk > Number(condition.maxAtk)) return false;
    if (condition.maxAtkExclusive != null && atk >= Number(condition.maxAtkExclusive)) return false;
    if (Array.isArray(condition.excludeTypes) && condition.excludeTypes.map(Number).includes(type)) return false;
    if (Array.isArray(condition.excludeAttributes) && condition.excludeAttributes.map(Number).includes(attribute)) return false;
    return true;
  }

  function getConditionalFusionCandidates(cardA, cardB) {
    if (!conditionalFusionRules.length) return [];
    const matches = conditionalFusionRules.map(rule => {
      const first = rule.materials[0], second = rule.materials[1];
      const direct = matchesFusionMaterial(cardA, first) && matchesFusionMaterial(cardB, second);
      const reverse = matchesFusionMaterial(cardA, second) && matchesFusionMaterial(cardB, first);
      if (!direct && !reverse) return null;
      const specificity = rule.materials.reduce((score, condition) =>
        score + (condition.cardId != null ? 1000 : condition.type != null ? 100 : condition.attribute != null ? 10 : 0), 0);
      return { rule, score: Number(rule.priority || 0) + specificity };
    }).filter(Boolean).sort((a,b) => b.score-a.score);
    if (!matches.length) return [];
    const highest = matches[0].score;
    const ids = [...new Set(matches.filter(item => item.score === highest).map(item => Number(item.rule.resultId)))];
    return ids.map(id => cardsById.get(id)).filter(Boolean);
  }

  function normalizeTypeLabel(card) {
    const raw = card?.Type ?? card?.CardType ?? card?.type;
    const num = toFiniteNumber(raw);
    if (num !== null) return NUMERIC_TYPE_MAP[num] || `Tipo ${num}`;
    return String(raw || "");
  }

  function normalizeAttributeLabel(card) {
    const raw = card?.Attribute ?? card?.attribute;
    const num = toFiniteNumber(raw);
    if (num !== null) return NUMERIC_ATTRIBUTE_MAP[num] || `Atributo ${num}`;
    return String(raw || "");
  }

  function getCardKind(card) {
    if (!card || typeof card !== "object") return "MONSTER";

    const numType = toFiniteNumber(card.Type ?? card.CardType ?? card.type);
    if (numType !== null) {
      if (TRAP_TYPE_IDS.has(numType)) return "TRAP";
      if (MAGIC_TYPE_IDS.has(numType)) return "MAGIC";
      if (RITUAL_TYPE_IDS.has(numType)) return "RITUAL";
      if (EQUIP_TYPE_IDS.has(numType)) return "EQUIP";
      return "MONSTER";
    }

    const rawType = normalizeTypeLabel(card).toLowerCase().trim();
    const rawCat = String(card.Category || card.category || "").toLowerCase().trim();
    const combined = `${rawType} ${rawCat}`;

    if (combined.includes("trap") || combined.includes("armadilha")) return "TRAP";
    if (/\b(equip|equipment|equipamento)\b/.test(combined)) return "EQUIP";
    if (/\b(spell|magic|magia|field|ritual)\b/.test(combined)) return "MAGIC";
    return "MONSTER";
  }

  function getCardAtk(card) {
    return toFiniteNumber(card?.Attack ?? card?.atk ?? card?.Atk) ?? 0;
  }

  function getCardDef(card) {
    return toFiniteNumber(card?.Defense ?? card?.def ?? card?.Def) ?? 0;
  }

  // Guardian Stars do Forbidden Memories: vantagem concede +500 e desvantagem -500 ATK/DEF.
  const GUARDIAN_STAR_CHAINS = [[8,9,10,7],[1,2,3,4,6,5]];
  function normalizeGuardianStar(value) {
    const n = toFiniteNumber(value);
    return n !== null && n >= 1 && n <= 10 ? n : null;
  }
  function chooseGuardianStar(card, preferred = null) {
    const a = normalizeGuardianStar(card?.GuardianStarA ?? card?.gsA);
    const b = normalizeGuardianStar(card?.GuardianStarB ?? card?.gsB);
    const p = normalizeGuardianStar(preferred);
    return p && (p === a || p === b) ? p : (a || b || null);
  }
  function guardianStarRelation(starA, starB) {
    const a = normalizeGuardianStar(starA), b = normalizeGuardianStar(starB);
    if (!a || !b || a === b) return 0;
    const chain = GUARDIAN_STAR_CHAINS.find(list => list.includes(a) && list.includes(b));
    if (!chain) return 0;
    const ia = chain.indexOf(a), ib = chain.indexOf(b);
    return (ia + 1) % chain.length === ib ? 1 : (ib + 1) % chain.length === ia ? -1 : 0;
  }
  function getGuardianBattleValues(attacker, defender) {
    const relation = guardianStarRelation(attacker?.guardianStar, defender?.guardianStar);
    return {
      relation,
      attackerAtk: Math.max(0, getCardAtk(attacker?.card) + relation * 500),
      defenderAtk: Math.max(0, getCardAtk(defender?.card) - relation * 500),
      defenderDef: Math.max(0, getCardDef(defender?.card) - relation * 500)
    };
  }

  function getEquipmentCompatibility(equipCardOrId, monsterCardOrId) {
    const equipId = typeof equipCardOrId === "object"
      ? toFiniteNumber(equipCardOrId?.Id ?? equipCardOrId?.id)
      : toFiniteNumber(equipCardOrId);
    const monster = typeof monsterCardOrId === "object"
      ? monsterCardOrId
      : cardsById.get(toFiniteNumber(monsterCardOrId));
    const monsterId = toFiniteNumber(monster?.Id ?? monster?.id ?? monsterCardOrId);
    if (equipId === null || monsterId === null || !monster) return false;
    if (equipId === 657 || equipId === 668) return true;
    // Dark Energy (303): fallback da IA caso effects.json ainda não tenha carregado.
    if (equipId === 303) {
      const type = toFiniteNumber(monster.Type ?? monster.CardType ?? monster.type);
      const attribute = toFiniteNumber(monster.Attribute ?? monster.attribute);
      return type === 7 || attribute === 1;
    }

    const entry = cardEffects[String(equipId)];
    const effect = Array.isArray(entry?.effects)
      ? entry.effects.find((item) => item?.trigger === "on_equip")
      : null;
    if (!effect) return EQUIP_COMPATIBILITY.get(equipId)?.has(monsterId) ?? false;

    const condition = effect.condition || {};
    if (condition.anyMonster === true) return true;
    if (Array.isArray(condition.monsterIds) && condition.monsterIds.includes(monsterId)) return true;

    const type = toFiniteNumber(monster.Type ?? monster.CardType ?? monster.type);
    const attribute = toFiniteNumber(monster.Attribute ?? monster.attribute);
    if (Array.isArray(condition.excludeAttributes) && condition.excludeAttributes.includes(attribute)) return false;
    const hasTypeRule = Array.isArray(condition.types) && condition.types.length > 0;
    const hasAttributeRule = Array.isArray(condition.attributes) && condition.attributes.length > 0;
    const typeMatch = hasTypeRule && condition.types.includes(type);
    const attributeMatch = hasAttributeRule && condition.attributes.includes(attribute);

    if (condition.matchAny === true) {
      return (hasTypeRule && typeMatch) || (hasAttributeRule && attributeMatch);
    }
    if (hasTypeRule && hasAttributeRule) return typeMatch && attributeMatch;
    if (hasTypeRule) return typeMatch;
    if (hasAttributeRule) return attributeMatch;
    return EQUIP_COMPATIBILITY.get(equipId)?.has(monsterId) ?? false;
  }

  function isSupportedEquipment(card) {
    const id = toFiniteNumber(card?.Id ?? card?.id);
    const entry = id === null ? null : cardEffects[String(id)];
    return Boolean(id !== null && ([303, 657, 668].includes(id) || EQUIP_COMPATIBILITY.has(id) ||
      (Array.isArray(entry?.effects) && entry.effects.some((effect) => effect?.trigger === "on_equip"))));
  }

  // Retorna o bônus de equipamento da IA mesmo quando o JSON de efeitos
  // ainda não terminou de carregar. Os dois equipamentos universais têm
  // valores conhecidos e não podem bloquear a invocação combinada do Heishin.
  function getEnemyEquipmentBoost(card) {
    const id = toFiniteNumber(card?.Id ?? card?.id);
    if (id === null || !isSupportedEquipment(card)) return null;
    const entry = cardEffects[String(id)];
    const effect = Array.isArray(entry?.effects)
      ? entry.effects.find((item) => item?.trigger === "on_equip" && item?.action === "equip_boost")
      : null;
    if (effect) {
      const atk = toFiniteNumber(effect.atk) ?? EQUIP_BONUS;
      const def = toFiniteNumber(effect.def) ?? EQUIP_BONUS;
      return atk > 0 ? { id, atk, def } : null;
    }
    if (id === 657) return { id, atk: 1000, def: 1000 };
    if (id === 668 || id === 303) return { id, atk: 500, def: 500 };
    return null;
  }

  function safeParse(raw) {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function loadProfiles() {
    const defaults = {
      account: { name: "[CBK] JOHN", level: 19, hp: 8000, avatar: "" },
      opponent: { name: "[CDZ] OPONENTE", level: 7, hp: 8000, avatar: "" }
    };

    const storageSources = [
      global.DUEL_PROFILES,
      safeParse(sessionStorage.getItem("ygo_fm_duel_profiles")),
      safeParse(localStorage.getItem("ygo_fm_duel_profiles")),
      safeParse(sessionStorage.getItem("account_profile")) ? { account: safeParse(sessionStorage.getItem("account_profile")) } : null,
      safeParse(localStorage.getItem("account_profile")) ? { account: safeParse(localStorage.getItem("account_profile")) } : null,
      safeParse(sessionStorage.getItem("opponent_profile")) ? { opponent: safeParse(sessionStorage.getItem("opponent_profile")) } : null,
      safeParse(localStorage.getItem("opponent_profile")) ? { opponent: safeParse(localStorage.getItem("opponent_profile")) } : null
    ];

    let account = { ...defaults.account };
    let opponent = { ...defaults.opponent };

    for (const src of storageSources) {
      if (!src || typeof src !== "object") continue;
      if (src.account && typeof src.account === "object") {
        account = {
          name: src.account.name || src.account.displayName || account.name,
          level: toFiniteNumber(src.account.level) ?? account.level,
          hp: toFiniteNumber(src.account.hp ?? src.account.lp) ?? account.hp,
          avatar: src.account.avatar || src.account.photo || account.avatar
        };
      }
      if (src.opponent && typeof src.opponent === "object") {
        opponent = {
          name: src.opponent.name || src.opponent.displayName || opponent.name,
          level: toFiniteNumber(src.opponent.level) ?? opponent.level,
          hp: toFiniteNumber(src.opponent.hp ?? src.opponent.lp) ?? opponent.hp,
          avatar: src.opponent.avatar || src.opponent.photo || opponent.avatar,
          terrainId: toFiniteNumber(src.opponent.terrainId) ?? opponent.terrainId ?? null
        };
      }
    }

    const params = new URLSearchParams(global.location.search);
    if (params.get("playerName")) account.name = params.get("playerName");
    if (params.get("playerLv")) account.level = toFiniteNumber(params.get("playerLv")) ?? account.level;
    if (params.get("playerAvatar")) account.avatar = params.get("playerAvatar");
    if (params.get("enemyName")) opponent.name = params.get("enemyName");
    if (params.get("enemyLv")) opponent.level = toFiniteNumber(params.get("enemyLv")) ?? opponent.level;
    if (params.get("enemyAvatar")) opponent.avatar = params.get("enemyAvatar");

    return { account, opponent };
  }

  const profiles = loadProfiles();

  const state = {
    cards: [...FALLBACK_CARDS],
    deck: [],
    hand: [],
    enemyHand: 5,
    enemyHandCards: [],
    npcDiagnostics: [],
    enemyHandDisplayCount: 0,
    enemyDeckDisplayBonus: 0,
    enemyDrawPile: [],
    configuredEnemyDeck: [],
    onEnemyAction: null,
    enemyDeck: 30,
    enemyGy: [],
    playerGy: [],
    field: {},
    activeTerrainId: null,
    enemyAttackLockTurns: 0,
    selectedHand: null,
    pendingPlacement: null,
    fusionModeActive: false,
    fusionSelection: [],
    fusionChainIdx: null,
    fusionStepCount: 0,
    selectedAttackerZone: null,
    playedCardThisTurn: false,
    monsterPlayedThisTurn: false,
    magicPlayedThisTurn: false,
    turn: 1,
    activeSide: "player",
    duelEnded: false,
    winner: null,
    playerMaxLp: profiles.account.hp || 8000,
    playerLp: profiles.account.hp || 8000,
    enemyMaxLp: profiles.opponent.hp || 8000,
    enemyLp: profiles.opponent.hp || 8000,
    lpFeedback: null,
    animFeedback: null,
    lastEvent: { type: "info", message: "Turno 1 (Jogador): jogue 1 carta da mão para poder passar o turno." },
    duelLog: [{ type: "info", message: "Turno 1 (Jogador): jogue 1 carta da mão para poder passar o turno.", turn: 1, side: "player" }]
  };

  rebuildCardIndexes(state.cards);

  let lpSeq = 1;
  let animSeq = 1;

  function isHeishinOpponent() {
    return String(profiles.opponent.name || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().includes("heishin");
  }

  function updateEnemyHandDisplay() {
    state.enemyHand = isHeishinOpponent()
      ? Math.min(ENEMY_VISIBLE_HAND_SIZE, state.enemyHandCards.length)
      : state.enemyHandCards.length;
  }

  function updateEnemyDeckDisplay() {
    state.enemyDeck = state.enemyDrawPile.length + (isHeishinOpponent() ? state.enemyDeckDisplayBonus : 0);
  }

  // Reabastece a mão inimiga até 5. Se o monte acabar durante a compra,
  // embaralha o cemitério inimigo e continua, sem criar cópias de cartas.
  function refillEnemyHandUpToMax() {
    let drawnCount = 0;
    while (!state.duelEnded && state.enemyHandCards.length < MAX_HAND_SIZE) {
      if (state.enemyDrawPile.length === 0) {
        if (!state.enemyGy.length) break;
        state.enemyDrawPile = [...state.enemyGy];
        state.enemyGy = [];
        for (let i = state.enemyDrawPile.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [state.enemyDrawPile[i], state.enemyDrawPile[j]] = [state.enemyDrawPile[j], state.enemyDrawPile[i]];
        }
      }
      const next = state.enemyDrawPile.pop();
      if (!next) break;
      state.enemyHandCards.push(next);
      drawnCount++;
    }
    updateEnemyHandDisplay();
    updateEnemyDeckDisplay();
    return drawnCount;
  }

  function setEvent(type, message, side = state.activeSide || "player") {
    const event = { type, message, turn: Number(state.turn) || 1, side };
    state.lastEvent = event;
    if (!Array.isArray(state.duelLog)) state.duelLog = [];
    state.duelLog.push(event);
    return state.lastEvent;
  }

  function pushAnimFeedback(payload) {
    state.animFeedback = { ...payload, seq: animSeq++ };
  }

  function sendToGraveyard(side, card) {
    if (!card) return;
    if (side === "enemy") state.enemyGy.push(card);
    else state.playerGy.push(card);

    // Efeitos contínuos que dependem do cemitério devem atualizar no mesmo evento
    // em que a carta chega ao cemitério, sem esperar outra interação do jogador.
    recalculateAllMonsterStats();
  }

  function pushLpFeedback(target, delta) {
    const num = Number(delta || 0);
    if (!num) return;
    state.lpFeedback = { target, delta: num, kind: num < 0 ? "damage" : "heal", seq: lpSeq++ };
  }

  function applyLpChange(target, rawDelta) {
    const delta = Number(rawDelta || 0);
    if (!delta) return;
    if (target === "player") {
      const next = Math.max(0, Math.min(state.playerMaxLp, state.playerLp + delta));
      const actual = next - state.playerLp;
      state.playerLp = next;
      if (actual !== 0) pushLpFeedback("player", actual);
    } else if (target === "enemy") {
      const next = Math.max(0, Math.min(state.enemyMaxLp, state.enemyLp + delta));
      const actual = next - state.enemyLp;
      state.enemyLp = next;
      if (actual !== 0) pushLpFeedback("enemy", actual);
    }
    // Toda alteração de LP deve verificar o fim do duelo imediatamente,
    // inclusive queimaduras e efeitos contínuos que não passam pelo combate.
    checkVictory();
  }

  function getEnemyMonsters() {
    return ENEMY_MON_ZONES.filter((z) => Boolean(state.field[z]));
  }

  function getPlayerMonsters() {
    return PLAYER_MON_ZONES.filter((z) => Boolean(state.field[z]));
  }

  function hasFreePlayerMonsterZone() {
    return PLAYER_MON_ZONES.some((z) => !state.field[z]);
  }

  function hasFreePlayerStZone() {
    return PLAYER_ST_ZONES.some((z) => !state.field[z]);
  }

  function hasAnyLegalHandPlay() {
    const freeMon = hasFreePlayerMonsterZone();
    const freeSt = hasFreePlayerStZone();
    const hasPlayerMonster = getPlayerMonsters().length > 0;
    return state.hand.some((card) => {
      const kind = getCardKind(card);
      if (kind === "MONSTER") return freeMon;
      if (kind === "EQUIP") return hasPlayerMonster && isSupportedEquipment(card);
      return freeSt;
    });
  }

  function destroyCardAt(zone) {
    const unit = state.field[zone];
    if (!unit) return;
    sendToGraveyard(zone.startsWith("player-") ? "player" : "enemy", unit.card);
    delete state.field[zone];
    recalculateAllMonsterStats();
  }

  // Resolve efeitos das magias instantâneas no momento da ativação.
  function resolvePlayerSpell(card) {
    const id = toFiniteNumber(card?.Id ?? card?.id);
    const supportedIds = new Set([
      320, 329, 336, 337, 338, 339, 340, 341, 342,
      343, 344, 345, 346, 347, 348, 349, 350,
      653, 655, 656, 660, 661, 662, 663, 664, 669, 672
    ]);
    if (!supportedIds.has(id)) return false;

    const finishSpell = (message, kind = "spell-activated", payload = {}) => {
      sendToGraveyard("player", card);
      setEvent(kind, message);
      pushAnimFeedback({ kind: "spell-resolved", card, effectId: id, ...payload });
      return true;
    };
    const destroyEnemyMonsters = predicate => {
      const zones = ENEMY_MON_ZONES.filter(zone => {
        const unit = state.field[zone];
        return unit?.card && getCardKind(unit.card) === "MONSTER" && predicate(unit.card, unit);
      });
      zones.forEach(destroyCardAt);
      return zones.length;
    };
    const destroyEnemyBackrow = () => {
      const zones = Object.keys(state.field).filter(zone =>
        zone.startsWith("enemy-") && !zone.startsWith("enemy-m-") && state.field[zone]?.card
      );
      zones.forEach(destroyCardAt);
      return zones.length;
    };
    if (id === 336) {
      const zones = Object.keys(state.field);
      let destroyed = 0;
      state.activeTerrainId = null;
      for (const zone of zones) {
        if (!state.field[zone]) continue;
        destroyCardAt(zone);
        destroyed++;
      }
      sendToGraveyard("player", card);
      setEvent("spell-activated", `Dark Hole destruiu todas as ${destroyed} cartas no campo!`);
      pushAnimFeedback({ kind: "spell-dark-hole", card, destroyed });
      return true;
    }

    if (id === 337) {
      const destroyed = destroyEnemyMonsters(() => true);
      return finishSpell(`Raigeki destruiu ${destroyed} monstro(s) do oponente!`, "spell-activated", { destroyed });
    }

    if (id === 320) {
      let changed = 0;
      for (const zone of ENEMY_MON_ZONES) {
        const unit = state.field[zone];
        if (!unit?.card || unit.position !== "DEF") continue;
        unit.position = "ATK";
        unit.faceDown = false;
        changed++;
      }
      return finishSpell(`Stop Defense colocou ${changed} monstro(s) adversário(s) em posição de ATK.`, "spell-activated", { changed });
    }

    if (id === 329) {
      const destroyed = destroyEnemyMonsters(monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 0);
      return finishSpell(`Dragon Capture Jar destruiu ${destroyed} Dragão(ões) do oponente.`, "spell-activated", { destroyed });
    }

    if ([338, 339, 340, 341, 342].includes(id)) {
      const amounts = { 338: 200, 339: 500, 340: 1000, 341: 2000, 342: 5000 };
      const amount = amounts[id];
      const before = state.playerLp;
      applyLpChange("player", amount);
      const recovered = state.playerLp - before;
      return finishSpell(`${card.Name} recuperou ${recovered.toLocaleString("pt-BR")} Pontos de Vida.`, "spell-heal", { amount: recovered });
    }

    if ([343, 344, 345, 346, 347].includes(id)) {
      const amounts = { 343: 50, 344: 100, 345: 200, 346: 500, 347: 1000 };
      const amount = amounts[id];
      applyLpChange("enemy", -amount);
      return finishSpell(`${card.Name} causou ${amount} de dano ao oponente.`, "spell-damage", { amount });
    }

    if (id === 655) {
      let affected = 0;
      for (const unit of Object.values(state.field)) {
        const monster = unit?.card;
        if (!monster || getCardKind(monster) !== "MONSTER" || !Number.isFinite(monster._rhBaseLevel) || !(toFiniteNumber(monster._rhLevelPenalty) > 0)) continue;
        monster._rhLevelPenalty = 0;
        monster.Level = monster.level = 0;
        monster._rhBaseLevel = 0;
        affected++;
      }
      return finishSpell(`Cursebreaker removeu a redução mágica e definiu o Nível de ${affected} monstro(s) afetado(s) como 0.`, "spell-activated", { affected });
    }

    if (id === 669) {
      let affected = 0;
      for (const zone of ENEMY_MON_ZONES) {
        const unit = state.field[zone];
        const monster = unit?.card;
        if (!monster || getCardKind(monster) !== "MONSTER") continue;
        if (!Number.isFinite(monster._rhBaseLevel)) monster._rhBaseLevel = toFiniteNumber(monster.Level ?? monster.level) ?? 0;
        const currentPenalty = toFiniteNumber(monster._rhLevelPenalty) ?? 0;
        const currentLevel = Math.max(0, monster._rhBaseLevel - currentPenalty);
        const nextLevel = Math.max(0, currentLevel - 2);
        monster._rhLevelPenalty = monster._rhBaseLevel - nextLevel;
        monster.Level = monster.level = nextLevel;
        affected++;
      }
      return finishSpell(`Shadow Spell reduziu o Nível de ${affected} monstro(s) adversário(s) em até 2.`, "spell-activated", { affected });
    }

    if (id === 349) {
      let affected = 0;
      for (const zone of ENEMY_MON_ZONES) {
        const unit = state.field[zone];
        if (!unit?.card) continue;
        unit.card._rhSpellbindingPenalty = (toFiniteNumber(unit.card._rhSpellbindingPenalty) ?? 0) + 500;
        recalculateMonsterStats(unit);
        affected++;
      }
      return finishSpell(`Spellbinding Circle reduziu o ATK de ${affected} monstro(s) adversário(s) em 500.`, "spell-activated", { affected });
    }

    if (id === 350) {
      let revealed = 0;
      for (const [zone, unit] of Object.entries(state.field)) {
        if (!zone.endsWith("-m-1") && !/-m-[1-5]$/.test(zone)) continue;
        if (!unit?.card) continue;
        if (unit.faceDown) revealed++;
        unit.faceDown = false;
      }
      return finishSpell(`Dark-piercing Light revelou os monstros dos dois lados do campo (${revealed} revelado(s)).`, "spell-activated", { revealed });
    }

    const removalRules = {
      653: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 3,
      656: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 2,
      660: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 14,
      661: monster => getCardAtk(monster) >= 1500,
      662: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 9,
      663: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 18,
      664: monster => Number(monster.Type ?? monster.CardType ?? monster.type) === 12
    };
    if (removalRules[id]) {
      const destroyed = destroyEnemyMonsters(removalRules[id]);
      return finishSpell(`${card.Name} destruiu ${destroyed} monstro(s) do oponente.`, "spell-activated", { destroyed });
    }

    if (id === 672) {
      const destroyed = destroyEnemyBackrow();
      return finishSpell(`Harpie's Feather Duster destruiu ${destroyed} carta(s) de Magia/Armadilha do oponente.`, "spell-activated", { destroyed });
    }

    if (id === 348) {
      let revealed = 0;
      for (const zone of ENEMY_MON_ZONES) {
        const unit = state.field[zone];
        if (!unit?.card) continue;
        if (unit.faceDown) revealed++;
        unit.faceDown = false;
      }
      state.enemyAttackLockTurns = Math.max(state.enemyAttackLockTurns || 0, 3);
      sendToGraveyard("player", card);
      setEvent("spell-activated", `Espadas da Luz Reveladora revelou ${revealed} monstro(s) e impediu ataques do oponente pelos próximos 3 turnos dele!`);
      pushAnimFeedback({ kind: "spell-revealing-light", card, revealed, turns: 3 });
      return true;
    }

    return false;
  }

  const PLAYER_TRAP_RULES = {
    681: { maxAtk: 500 }, 682: { maxAtk: 1000 }, 683: { maxAtk: 1500 },
    684: { maxAtk: 2000 }, 685: { maxAtk: 3000 }
  };

  function getArmedPlayerTrapIds() {
    return PLAYER_ST_ZONES.filter((zone) => {
      const unit = state.field[zone];
      return unit?.card && unit.faceDown && Number(unit.summonedTurn) < Number(state.turn);
    }).map((zone) => ({
      zone, unit: state.field[zone],
      id: toFiniteNumber(state.field[zone].card.Id ?? state.field[zone].card.id)
    }));
  }

  function activatePlayerTrap(zone, enemyZone, message) {
    const trapUnit = state.field[zone];
    if (!trapUnit?.card) return false;
    const trapCard = trapUnit.card;
    delete state.field[zone];
    sendToGraveyard("player", trapCard);
    pushAnimFeedback({ kind: "trap-activated", trapCard, targetCard: state.field[enemyZone]?.card || null, targetZone: enemyZone });
    setEvent("trap-activated", message || (trapCard.Name + " foi ativada!"));
    return true;
  }

  function resolvePlayerTrapOnEnemySummon(enemyZone) {
    const enemy = state.field[enemyZone];
    if (!enemy?.card) return false;
    const atk = getCardAtk(enemy.card);
    for (const trap of getArmedPlayerTrapIds()) {
      const rule = PLAYER_TRAP_RULES[trap.id];
      if (!rule || atk > rule.maxAtk) continue;
      const enemyName = enemy.card.Name;
      activatePlayerTrap(trap.zone, enemyZone, trap.unit.card.Name + " ativou e destruiu " + enemyName + " (" + atk + " ATK).");
      destroyCardAt(enemyZone);
      return true;
    }
    return false;
  }

  function resolvePlayerTrapOnEnemyAttack(enemyZone) {
    const enemy = state.field[enemyZone];
    if (!enemy?.card) return false;
    const trap = getArmedPlayerTrapIds().find((item) => item.id === 686);
    if (!trap) return false;
    const trapName = trap.unit.card.Name;
    activatePlayerTrap(trap.zone, enemyZone,
      trap.id === 686
        ? trapName + " ativou e destruiu o monstro atacante " + enemy.card.Name + "."
        : trapName + " foi revelada; nenhum efeito foi aplicado.");
    if (trap.id === 686) {
      destroyCardAt(enemyZone);
      return true;
    }
    return false;
  }

  function checkVictory() {
    if (state.duelEnded) return true;
    if (state.enemyLp <= 0) {
      state.enemyLp = 0;
      state.duelEnded = true;
      state.winner = "player";
      setEvent("victory", `Vitória! LP de ${profiles.opponent.name} zerou. Retornando ao Home...`);
      return true;
    }
    if (state.playerLp <= 0) {
      state.playerLp = 0;
      state.duelEnded = true;
      state.winner = "enemy";
      setEvent("defeat", `Derrota! Seu LP zerou. Retornando ao Home...`);
      return true;
    }
    return false;
  }

  function refreshProfiles() {
    const updated = loadProfiles();
    profiles.account = updated.account;
    profiles.opponent = updated.opponent;
    state.playerMaxLp = profiles.account.hp || 8000;
    state.enemyMaxLp = profiles.opponent.hp || 8000;
    return profiles;
  }

  function setCards(cardList, fusionRules = conditionalFusionRules) {
    if (Array.isArray(cardList) && cardList.length) {
      state.cards = cardList;
      rebuildCardIndexes(cardList);
      setFusionRules(fusionRules);
    }
  }

  function setEnemyDeck(cardList) {
    state.configuredEnemyDeck = Array.isArray(cardList) ? cardList.filter(Boolean).map(card => ({ ...card })) : [];
    return state.configuredEnemyDeck.length;
  }

  function drawCard({ silent = false } = {}) {
    if (state.duelEnded) return null;
    if (state.hand.length >= MAX_HAND_SIZE) {
      if (!silent) setEvent("warn", `Limite máximo de ${MAX_HAND_SIZE} cartas na mão atingido.`);
      return null;
    }
    if (!state.deck.length) {
      const pool = state.cards.length ? state.cards : FALLBACK_CARDS;
      state.deck = [...pool].sort(() => Math.random() - 0.5);
    }
    const next = state.deck.pop() || null;
    if (next) {
      state.hand.push(next);
      if (!silent) setEvent("draw", `Comprou: ${next.Name}.`, "player");
    }
    return next;
  }

  function refillHandUpToMax() {
    let drawnCount = 0;
    while (!state.duelEnded && state.hand.length < MAX_HAND_SIZE) {
      const drawn = drawCard({ silent: true });
      if (!drawn) break;
      drawnCount += 1;
    }
    return drawnCount;
  }

  // Substitutos de Matéria de Fusão: podem ocupar apenas uma das duas posições.
  const FUSION_SUBSTITUTE_IDS = new Set([109, 642, 269, 258]);

  function getPairFusionCandidates(cardA, cardB) {
    if (!cardA || !cardB) return [];
    const idA = toFiniteNumber(cardA.Id ?? cardA.id);
    const idB = toFiniteNumber(cardB.Id ?? cardB.id);
    if (idA === null || idB === null) return [];

    const direct = fusionLookup.get(makePairKey(idA, idB)) || [];
    if (direct.length) return [...new Set(direct)].map((id) => cardsById.get(id)).filter(Boolean);

    const conditional = getConditionalFusionCandidates(cardA, cardB);
    if (conditional.length) return conditional;

    // Receitas especiais do catálogo Rare Hunter. As regras condicionais
    // usam Type, Attribute e Attack dos materiais; fusões cadastradas acima
    // sempre têm prioridade sobre estas regras.
    const typeA = toFiniteNumber(cardA.Type ?? cardA.CardType ?? cardA.type);
    const typeB = toFiniteNumber(cardB.Type ?? cardB.CardType ?? cardB.type);
    const attrA = toFiniteNumber(cardA.Attribute ?? cardA.attribute);
    const attrB = toFiniteNumber(cardB.Attribute ?? cardB.attribute);
    const atkA = getCardAtk(cardA);
    const atkB = getCardAtk(cardB);
    let specialResultId = null;

    // Red-Eyes Black Dragon + Dark Magician -> Red-Eyes Dark Dragoon.
    if ((idA === 82 && idB === 35) || (idA === 35 && idB === 82)) {
      specialResultId = 735;
    // Magician of Black Chaos + Ultimate Dragon -> Dragon Master Magia.
    // Aceita as duas entradas existentes no catálogo: Blue-Eyes Ultimate Dragon (380)
    // e Ultimate Dragon (675).
    } else if ((idA === 722 && (idB === 380 || idB === 675)) ||
               (idB === 722 && (idA === 380 || idA === 675))) {
      specialResultId = 750;
    // 2 Blackland Fire Dragon -> Tyrant Dragon.
    } else if (idA === 10 && idB === 10) {
      specialResultId = 746;
    // Blue-Eyes White Dragon + qualquer Dinossauro -> Blue-Eyes Tyrant Dragon.
    } else if ((idA === 1 && typeB === 10) || (idB === 1 && typeA === 10)) {
      specialResultId = 749;
    // Red-Eyes Black Dragon + Guerreiro com menos de 2799 ATK -> Red-Eyes Slash Dragon.
    } else if ((idA === 82 && typeB === 3 && atkB < 2799) ||
               (idB === 82 && typeA === 3 && atkA < 2799)) {
      specialResultId = 751;
    // Dragão LIGHT + Dragão DARK -> Light and Darkness Dragon.
    } else if (typeA === 0 && typeB === 0 &&
               ((attrA === 0 && attrB === 1) ||
                (attrB === 0 && attrA === 1))) {
      specialResultId = 741;
    // Dois Dragões, ambos com menos de 2399 ATK -> King Dragun.
    } else if (typeA === 0 && typeB === 0 && atkA < 2399 && atkB < 2399) {
      specialResultId = 742;
    }

    if (specialResultId !== null) {
      const specialResult = cardsById.get(specialResultId);
      if (specialResult) return [specialResult];
    }

    const aIsSubstitute = FUSION_SUBSTITUTE_IDS.has(idA);
    const bIsSubstitute = FUSION_SUBSTITUTE_IDS.has(idB);
    if (aIsSubstitute === bIsSubstitute) return [];

    const requiredMaterialId = aIsSubstitute ? idB : idA;
    const candidateIds = new Set();
    for (const [pairKey, resultIds] of fusionLookup.entries()) {
      const [materialA, materialB] = pairKey.split(":").map(Number);
      if (materialA === requiredMaterialId || materialB === requiredMaterialId) {
        resultIds.forEach((id) => candidateIds.add(id));
      }
    }
    return [...candidateIds].map((id) => cardsById.get(id)).filter(Boolean);
  }

  function findPairFusionResult(cardA, cardB) {
    return getPairFusionCandidates(cardA, cardB)[0] || null;
  }
  function getFusionSelectionEntries() {
    if (!Array.isArray(state.fusionSelection)) state.fusionSelection = [];
    state.fusionSelection = state.fusionSelection.filter(
      (idx) => typeof idx === "number" && idx >= 0 && idx < state.hand.length
    );
    return state.fusionSelection.map((idx, order) => ({
      idx,
      order: order + 1,
      card: state.hand[idx]
    }));
  }

  function resolveFusionSelection(entries, choiceSelections = []) {
    if (!Array.isArray(entries) || entries.length < 2) {
      return {
        matched: false,
        resultCard: null,
        usedIndices: [],
        consumedEntries: [],
        survivorEntry: null,
        survivorGenerated: false,
        steps: []
      };
    }

    // Resolve os materiais na ordem de seleção, preservando as fusões cadastradas.
    // Quando não existe fusão, MONSTRO tem prioridade sobre Magia/Armadilha/Ritual/Equipamento:
    // a carta não-monstro vai ao GY e o monstro continua na sequência.
    let current = entries[0];
    const consumedEntries = [];
    const generatedDiscardCards = [];
    const steps = [];
    let matchedAny = false;

    for (let i = 1; i < entries.length; i++) {
      const next = entries[i];
      const currentKind = getCardKind(current.card);
      const nextKind = getCardKind(next.card);
      // Cartas com efeito on_equip também são equipamentos mesmo quando
      // o campo Type do catálogo não está classificado como EQUIP.
      const currentEquip = currentKind === "EQUIP" || isSupportedEquipment(current.card);
      const nextEquip = nextKind === "EQUIP" || isSupportedEquipment(next.card);
      const currentMonster = currentKind === "MONSTER";
      const nextMonster = nextKind === "MONSTER";

      // Equipamento e monstro selecionados juntos: o monstro é a carta prioritária.
      // Se houver compatibilidade, aplica o bônus no monstro; caso contrário,
      // o equipamento é consumido para o Cemitério e o monstro segue na sequência.
      if ((currentEquip && nextMonster) || (currentMonster && nextEquip)) {
        const equipEntry = currentEquip ? current : next;
        const monsterEntry = currentMonster ? current : next;
        const equipId = toFiniteNumber(equipEntry.card?.Id ?? equipEntry.card?.id);
        const effectEntry = equipId === null ? null : cardEffects[String(equipId)];
        const equipEffect = Array.isArray(effectEntry?.effects)
          ? effectEntry.effects.find((effect) => effect?.trigger === "on_equip" && effect?.action === "equip_boost")
          : null;
        const fallbackBoost = getEnemyEquipmentBoost(equipEntry.card);
        const compatible = getEquipmentCompatibility(equipEntry.card, monsterEntry.card);
        const boost = equipEffect
          ? { atk: toFiniteNumber(equipEffect.atk) ?? EQUIP_BONUS, def: toFiniteNumber(equipEffect.def) ?? EQUIP_BONUS }
          : fallbackBoost;
        if (compatible && boost) {
          const monster = { ...monsterEntry.card };
          if (!Number.isFinite(monster._rhBaseAttack)) monster._rhBaseAttack = getCardAtk(monster);
          if (!Number.isFinite(monster._rhBaseDefense)) monster._rhBaseDefense = getCardDef(monster);
          monster._rhEquipBonusAtk = (toFiniteNumber(monster._rhEquipBonusAtk) ?? 0) + boost.atk;
          monster._rhEquipBonusDef = (toFiniteNumber(monster._rhEquipBonusDef) ?? 0) + boost.def;
          monster.Attack = monster.Atk = monster.atk = monster._rhBaseAttack + monster._rhEquipBonusAtk;
          monster.Defense = monster.Def = monster.def = monster._rhBaseDefense + monster._rhEquipBonusDef;
          steps.push({ kind: "equip", equipCard: equipEntry.card, monsterCard: monster, compatible: true, atkBonus: boost.atk, defBonus: boost.def });
          matchedAny = true;
          if (!equipEntry.generated) consumedEntries.push(equipEntry);
          current = { ...monsterEntry, card: monster };
        } else {
          steps.push({ kind: "discard", discarded: equipEntry.card, survivor: monsterEntry.card, reason: "equip-incompatible" });
          if (!equipEntry.generated) consumedEntries.push(equipEntry);
          current = monsterEntry;
        }
        continue;
      }

      const fusionCandidates = getPairFusionCandidates(current.card, next.card);
      const choiceIndex = i - 1;
      if (fusionCandidates.length > 1 && !choiceSelections[choiceIndex]) {
        return {
          matched: matchedAny,
          needsChoice: true,
          choiceIndex,
          candidates: fusionCandidates,
          resultCard: null,
          usedIndices: [],
          consumedEntries: [],
          survivorEntry: null,
          survivorGenerated: false,
          steps: []
        };
      }
      const selectedChoiceId = toFiniteNumber(choiceSelections[choiceIndex]?.Id ?? choiceSelections[choiceIndex]?.id);
      const fusionResult = fusionCandidates.find((candidate) =>
        selectedChoiceId !== null && toFiniteNumber(candidate.Id ?? candidate.id) === selectedChoiceId
      ) || fusionCandidates[0] || null;

      if (fusionResult) {
        steps.push({
          kind: "fusion",
          materials: [current.card, next.card],
          resultCard: fusionResult
        });
        if (!current.generated) consumedEntries.push(current);
        consumedEntries.push(next);
        current = { idx: null, card: fusionResult, generated: true };
        matchedAny = true;
      } else {
        const currentIsMonster = getCardKind(current.card) === "MONSTER";
        const nextIsMonster = getCardKind(next.card) === "MONSTER";
        let discarded = current;
        let survivor = next;

        if (currentIsMonster && !nextIsMonster) {
          discarded = next;
          survivor = current;
        }

        steps.push({
          kind: "discard",
          discarded: discarded.card,
          survivor: survivor.card
        });

        if (discarded.generated) {
          generatedDiscardCards.push(discarded.card);
        } else {
          consumedEntries.push(discarded);
        }
        current = survivor;
      }
    }

    return {
      matched: matchedAny,
      resultCard: current.card,
      usedIndices: consumedEntries.map((entry) => entry.idx),
      consumedEntries,
      generatedDiscardCards,
      survivorEntry: current.generated ? null : current,
      survivorGenerated: Boolean(current.generated),
      steps
    };
  }
  function finishFusionMode() {
    state.fusionModeActive = false;
    state.fusionSelection = [];
    state.fusionChainIdx = null;
    state.fusionStepCount = 0;
  }

  function rejectInvalidFusion() {
    const names = getFusionSelectionEntries().map((e) => e.card.Name).join(" + ");
    finishFusionMode();
    state.selectedHand = null;
    state.pendingPlacement = null;

    pushAnimFeedback({ kind: "fusion-invalid", materials: [] });
    setEvent("fusion-invalid", `Fusão cancelada (${names}).`);
    return false;
  }

  function toggleFusionCard(handIdx) {
    if (state.duelEnded) return false;
    if (handIdx < 0 || handIdx >= state.hand.length) return false;

    if (!Array.isArray(state.fusionSelection)) state.fusionSelection = [];
    state.fusionModeActive = true;
    state.selectedAttackerZone = null;
    state.pendingPlacement = null;

    const existingPos = state.fusionSelection.indexOf(handIdx);
    if (existingPos !== -1) {
      const removedCard = state.hand[handIdx];
      state.fusionSelection.splice(existingPos, 1);
      state.fusionStepCount = state.fusionSelection.length;
      state.fusionChainIdx = state.fusionSelection[state.fusionSelection.length - 1] ?? null;
      state.selectedHand = state.fusionChainIdx;

      if (state.fusionSelection.length === 0) {
        finishFusionMode();
        pushAnimFeedback({ kind: "fusion-stage-update", action: "clear", card: removedCard, cards: [], step: 0 });
        setEvent("fusion", "Seleção de fusão limpa; cartas retornaram à mão.");
      } else {
        const currentCards = getFusionSelectionEntries().map((e) => e.card);
        pushAnimFeedback({ kind: "fusion-stage-update", action: "remove", card: removedCard, cards: currentCards, step: currentCards.length });
        setEvent("fusion", `Materiais (${currentCards.length}/${MAX_FUSION_CARDS}): ${currentCards.map((c) => c.Name).join(" + ")}.`);
      }
      return true;
    }

    if (state.fusionSelection.length >= MAX_FUSION_CARDS) {
      setEvent("warn", `Você pode selecionar no máximo ${MAX_FUSION_CARDS} cartas para fusão.`);
      return false;
    }

    const addedCard = state.hand[handIdx];
    state.fusionSelection.push(handIdx);
    state.fusionStepCount = state.fusionSelection.length;
    state.fusionChainIdx = handIdx;
    state.selectedHand = handIdx;

    const currentCards = getFusionSelectionEntries().map((e) => e.card);
    pushAnimFeedback({ kind: "fusion-stage-update", action: "add", card: addedCard, cards: currentCards, step: currentCards.length });

    setEvent(
      "fusion",
      currentCards.length === 1
        ? `Etapa 1: ${addedCard.Name} selecionada para fusão.`
        : `Etapa 2 (${currentCards.length}/${MAX_FUSION_CARDS}): ${currentCards.map((c) => c.Name).join(" + ")}. Clique num espaço MON para fundir.`
    );
    return true;
  }

  function startOrToggleFusion(handIdx) {
    if (state.duelEnded || !state.hand[handIdx]) return false;
    if (!state.fusionModeActive) {
      state.fusionSelection = [];
      return toggleFusionCard(handIdx);
    }
    if (state.fusionSelection.length === 1 && state.fusionSelection[0] === handIdx) {
      const card = state.hand[handIdx];
      finishFusionMode();
      state.selectedHand = handIdx;
      pushAnimFeedback({ kind: "fusion-stage-update", action: "clear", card, cards: [], step: 0 });
      setEvent("fusion", `Modo fusão cancelado. ${card.Name} retornou à mão.`);
      return true;
    }
    return toggleFusionCard(handIdx);
  }

  function selectHandCard(index) {
    if (state.duelEnded) return false;
    state.selectedAttackerZone = null;
    // Durante o modo de fusão, qualquer tipo de carta pode ser material:
    // monstros, magias, armadilhas e equipamentos. Isso é necessário para
    // receitas clássicas do Forbidden Memories, como Harpie's Feather Duster.
    if (state.fusionModeActive) return toggleFusionCard(index);

    if (state.selectedHand === index) {
      state.selectedHand = null;
      state.pendingPlacement = null;
    } else {
      state.selectedHand = index;
      if (!state.pendingPlacement || state.pendingPlacement.handIdx !== index) {
        state.pendingPlacement = null;
      }
    }
    return true;
  }

  function clearAttackSelection() {
    state.selectedAttackerZone = null;
  }

  function preparePlacement(handIdx, mode) {
    if (state.duelEnded) return false;
    if (state.activeSide !== "player") {
      setEvent("warn", "Aguarde o turno do jogador.");
      return false;
    }
    const card = state.hand[handIdx];
    if (!card) return false;
    const kind = getCardKind(card);
    if ((kind === "MONSTER" && state.monsterPlayedThisTurn) ||
        ((kind === "MAGIC" || kind === "RITUAL") && state.magicPlayedThisTurn)) {
      setEvent("warn", kind === "MONSTER"
        ? "Você já fez sua invocação de monstro neste turno."
        : "Você já usou sua magia neste turno.");
      return false;
    }
    if (kind === "TRAP" && mode !== "SET") {
      setEvent("warn", "Armadilhas precisam ser setadas.");
      return false;
    }
    if ((kind === "MAGIC" || kind === "RITUAL") && mode !== "SET" && mode !== "ACTIVATE") {
      setEvent("warn", kind === "RITUAL"
        ? "Rituais podem ser setados ou ativados."
        : "Magias podem ser setadas ou ativadas.");
      return false;
    }
    if (kind === "EQUIP") {
      if (!isSupportedEquipment(card)) {
        setEvent("warn", "Este equipamento ainda não possui compatibilidade cadastrada.");
        return false;
      }
      if (mode !== "EQUIP" && mode !== "SET") {
        setEvent("warn", "Escolha Equipar ou Setar para usar este equipamento.");
        return false;
      }
    }

    finishFusionMode();
    state.selectedHand = handIdx;
    state.selectedAttackerZone = null;
    state.pendingPlacement = { handIdx, mode };

    const destino = kind === "EQUIP"
      ? "um monstro seu na linha MON"
      : kind === "MONSTER" ? "um espaço MON (parte de cima)" : "um espaço M/T (parte de baixo)";
    const acaoLabel =
      mode === "ATK" ? "invocar em ATK" :
      mode === "DEF" ? "invocar em DEF" :
      mode === "ACTIVATE" ? "ativar" :
      mode === "EQUIP" ? "equipar" : "setar";

    setEvent("target-slot", `Escolha ${destino} para ${acaoLabel} ${card.Name}.`);
    return true;
  }

  function markCardPlayedThisTurn(kind) {
    state.playedCardThisTurn = true;
    if (kind === "MONSTER") state.monsterPlayedThisTurn = true;
    if (kind === "MAGIC" || kind === "RITUAL") state.magicPlayedThisTurn = true;
  }

  function placeCard(handIdx, targetZone, explicitMode = null, preferredGuardianStar = null) {
    if (state.duelEnded) return false;
    if (state.activeSide !== "player") {
      setEvent("warn", "Aguarde o turno do jogador.");
      return false;
    }
    const pendingCard = state.hand[handIdx];
    const pendingKind = pendingCard ? getCardKind(pendingCard) : null;
    if ((pendingKind === "MONSTER" && state.monsterPlayedThisTurn) ||
        ((pendingKind === "MAGIC" || pendingKind === "RITUAL") && state.magicPlayedThisTurn)) {
      setEvent("warn", pendingKind === "MONSTER"
        ? "Você já fez sua invocação de monstro neste turno."
        : "Você já usou sua magia neste turno.");
      return false;
    }
    if (!targetZone) return false;

    const fusionEntries = getFusionSelectionEntries();
    const hasMultiFusion = state.fusionModeActive && fusionEntries.length >= 2 && !state.pendingPlacement;

    if (hasMultiFusion) {
      // Validar todas as condições antes de consumir qualquer material da mão.
      if (state.monsterPlayedThisTurn) {
        setEvent("warn", "Você já fez sua invocação de monstro neste turno.");
        return false;
      }
      if (!targetZone.startsWith("player-m-")) {
        setEvent("warn", "Fusões de monstros devem ser invocadas na linha MON.");
        return false;
      }
      if (state.field[targetZone]) {
        setEvent("warn", "Escolha um espaço MON vazio para invocar o resultado da fusão.");
        return false;
      }

      const fusionOutcome = resolveFusionSelection(fusionEntries);
      if (!fusionOutcome.resultCard || getCardKind(fusionOutcome.resultCard) !== "MONSTER") {
        return rejectInvalidFusion();
      }

      let mode = explicitMode || state.pendingPlacement?.mode || "ATK";
      if (mode !== "ATK" && mode !== "DEF") mode = "ATK";

      const consumedEntries = Array.isArray(fusionOutcome.consumedEntries)
        ? fusionOutcome.consumedEntries
        : fusionEntries.slice(0, -1);
      const removedByIndex = new Map();
      const survivorHandIdx = Number.isInteger(fusionOutcome.survivorEntry?.idx)
        ? fusionOutcome.survivorEntry.idx
        : null;
      const indicesToRemove = [...new Set([
        ...consumedEntries
          .filter((entry) => Number.isInteger(entry.idx))
          .map((entry) => entry.idx),
        ...(survivorHandIdx !== null ? [survivorHandIdx] : [])
      ])].sort((a, b) => b - a);

      // Remove também a carta sobrevivente da mão, mas não a envia ao GY.
      for (const idx of indicesToRemove) {
        const removed = state.hand.splice(idx, 1)[0];
        if (removed) removedByIndex.set(idx, removed);
      }
      for (const entry of consumedEntries) {
        const removed = removedByIndex.get(entry.idx);
        if (removed) sendToGraveyard("player", removed);
      }
      for (const generatedCard of (fusionOutcome.generatedDiscardCards || [])) {
        sendToGraveyard("player", generatedCard);
      }

      const survivorCard = fusionOutcome.resultCard;
      if (!survivorCard) return rejectInvalidFusion();

      state.field[targetZone] = {
        card: { ...survivorCard },
        position: mode,
        faceDown: false,
        attackedThisTurn: false,
        summonedTurn: state.turn,
        guardianStar: chooseGuardianStar(survivorCard, preferredGuardianStar),
        summonMethod: "fusion"
      };
      recalculateMonsterStats(state.field[targetZone]);

      pushAnimFeedback({
        kind: fusionOutcome.matched ? "fusion-combine" : "fusion-sequence",
        materials: consumedEntries.map((entry) => entry.card),
        resultCard: survivorCard,
        targetZone,
        steps: fusionOutcome.steps
      });

      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      markCardPlayedThisTurn("MONSTER");

      const sequenceLabel = fusionEntries.map((entry) => entry.card.Name).join(" → ");
      setEvent(
        fusionOutcome.matched ? "fusion-success" : "fusion-sequence",
        `Sequência: ${sequenceLabel}. ${survivorCard.Name} permaneceu no campo em ${mode}.`
      );
      resolveBossSummon(state.field[targetZone]);
      return true;
    }

    const card = state.hand[handIdx];
    if (!card) return false;

    const kind = getCardKind(card);

    if (kind === "MONSTER" && targetZone.startsWith("player-m-") && state.field[targetZone]) {
      const targetUnit = state.field[targetZone];
      if (!targetUnit.card || getCardKind(targetUnit.card) !== "MONSTER") {
        setEvent("warn", "A zona escolhida não contém um monstro que possa ser substituído.");
        return false;
      }
      let monsterMode = explicitMode || (state.pendingPlacement?.handIdx === handIdx ? state.pendingPlacement.mode : null);
      if (monsterMode !== "DEF") monsterMode = "ATK";
      const existingCard = targetUnit.card;
      const fusionResult = findPairFusionResult(existingCard, card);
      state.hand.splice(handIdx, 1);
      if (fusionResult) {
        sendToGraveyard("player", existingCard);
        sendToGraveyard("player", card);
        state.field[targetZone] = { card: { ...fusionResult }, position: monsterMode, faceDown: false, attackedThisTurn: false, summonedTurn: state.turn, guardianStar: chooseGuardianStar(fusionResult, preferredGuardianStar), summonMethod: "fusion" };
        recalculateMonsterStats(state.field[targetZone]);
        pushAnimFeedback({ kind: "field-fusion", existingCard, newCard: card, resultCard: fusionResult, targetZone });
        setEvent("fusion-success", existingCard.Name + " + " + card.Name + " = " + fusionResult.Name + ".");
        resolveBossSummon(state.field[targetZone]);
      } else {
        sendToGraveyard("player", existingCard);
        state.field[targetZone] = { card: { ...card }, position: monsterMode, faceDown: false, attackedThisTurn: false, summonedTurn: state.turn, guardianStar: chooseGuardianStar(card, preferredGuardianStar), summonMethod: "tribute-replace" };
        recalculateMonsterStats(state.field[targetZone]);
        pushAnimFeedback({ kind: "field-replace", discardedCard: existingCard, newCard: card, targetZone });
        setEvent("summon-replace", existingCard.Name + " foi enviado ao Cemitério para a entrada de " + card.Name + ".");
        resolveBossSummon(state.field[targetZone]);
      }
      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      state.selectedAttackerZone = null;
      markCardPlayedThisTurn("MONSTER");
      return true;
    }

    if (kind === "EQUIP" && (explicitMode || state.pendingPlacement?.mode) === "SET") {
      if (!targetZone.startsWith("player-st-") || state.field[targetZone]) {
        setEvent("warn", "Escolha um espaço M/T vazio para setar o equipamento.");
        return false;
      }
      state.field[targetZone] = { card, position: "SET", faceDown: true, attackedThisTurn: false, setTurn: state.turn };
      state.hand.splice(handIdx, 1);
      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      state.playedCardThisTurn = true;
      pushAnimFeedback({ kind: "card-play-out", card, targetZone });
      setEvent("set", card.Name + " foi setado no campo. Selecione-o depois para equipar um monstro.");
      return true;
    }

    if (kind === "EQUIP") {
      const targetUnit = state.field[targetZone];
      if (!targetZone.startsWith("player-m-") || !targetUnit?.card || getCardKind(targetUnit.card) !== "MONSTER") {
        setEvent("warn", "Escolha um monstro seu que já esteja no campo para equipar.");
        return false;
      }

      const equipCard = card;
      const equipId = toFiniteNumber(equipCard.Id ?? equipCard.id);
      const equipEntry = equipId === null ? null : cardEffects[String(equipId)];
      const equipEffect = Array.isArray(equipEntry?.effects)
        ? equipEntry.effects.find((effect) => effect?.trigger === "on_equip")
        : null;
      const supportedAction = ["equip_boost", "change_to_machine", "harpie_copies"].includes(equipEffect?.action);
      if (!isSupportedEquipment(equipCard) || !supportedAction) {
        setEvent("warn", equipCard.Name + " ainda não possui uma ação de equipamento implementada.");
        return false;
      }

      const monster = targetUnit.card;
      const compatible = getEquipmentCompatibility(equipCard, monster) === true;
      if (!compatible) {
        setEvent("warn", equipCard.Name + " não é compatível com " + monster.Name + ". A carta continua na sua mão.");
        return false;
      }

      // Validar pré-condições específicas antes de consumir o equipamento.
      let harpie = null;
      let harpieZones = [];
      if (equipEffect.action === "harpie_copies") {
        harpie = cardsById.get(62);
        harpieZones = PLAYER_MON_ZONES.filter((zone) => !state.field[zone]).slice(0, 2);
        if (!harpie || harpieZones.length !== 2) {
          setEvent("warn", "Egotista Elegante precisa de dois espaços MON livres e da carta Dama Harpia cadastrada. O equipamento continua na mão.");
          return false;
        }
      }

      // Aplicar o efeito primeiro; somente depois mover a carta de equipamento ao Cemitério.
      if (equipEffect.action === "equip_boost") {
        const atkBonus = toFiniteNumber(equipEffect.atk) ?? EQUIP_BONUS;
        const defBonus = toFiniteNumber(equipEffect.def) ?? EQUIP_BONUS;
        const updatedMonster = { ...monster };
        if (!Number.isFinite(updatedMonster._rhBaseAttack)) updatedMonster._rhBaseAttack = getCardAtk(updatedMonster);
        if (!Number.isFinite(updatedMonster._rhBaseDefense)) updatedMonster._rhBaseDefense = getCardDef(updatedMonster);
        updatedMonster._rhEquipBonusAtk = (toFiniteNumber(updatedMonster._rhEquipBonusAtk) ?? 0) + atkBonus;
        updatedMonster._rhEquipBonusDef = (toFiniteNumber(updatedMonster._rhEquipBonusDef) ?? 0) + defBonus;
        targetUnit.card = updatedMonster;
        targetUnit.equipmentIds = [...(Array.isArray(targetUnit.equipmentIds) ? targetUnit.equipmentIds : []), equipId];
        const result = recalculateMonsterStats(targetUnit);
        if (!result || result.atk !== getCardAtk(updatedMonster) || result.def !== getCardDef(updatedMonster)) {
          // Não consome a carta se os atributos não foram efetivamente recalculados.
          targetUnit.card = monster;
          targetUnit.equipmentIds = (targetUnit.equipmentIds || []).filter((id) => id !== equipId);
          setEvent("warn", "Não foi possível aplicar os bônus do equipamento. A carta continua na mão.");
          return false;
        }
        state.hand.splice(handIdx, 1);
        sendToGraveyard("player", equipCard);
        pushAnimFeedback({ kind: "equip-success", equipCard, monsterCard: { ...updatedMonster }, targetZone, bonus: Math.max(atkBonus, defBonus), atkBonus, defBonus });
        setEvent("equip-success", equipCard.Name + " equipada em " + updatedMonster.Name + ". ATK +" + atkBonus + " / DEF +" + defBonus + ".");
      } else if (equipEffect.action === "change_to_machine") {
        const updatedMonster = { ...monster, Type: 14, CardType: 14, type: 14 };
        targetUnit.card = updatedMonster;
        targetUnit.equipmentIds = [...(Array.isArray(targetUnit.equipmentIds) ? targetUnit.equipmentIds : []), equipId];
        recalculateMonsterStats(targetUnit);
        state.hand.splice(handIdx, 1);
        sendToGraveyard("player", equipCard);
        pushAnimFeedback({ kind: "equip-success", equipCard, monsterCard: { ...updatedMonster }, targetZone, bonus: 0 });
        setEvent("equip-success", equipCard.Name + " transformou " + updatedMonster.Name + " em Máquina.");
      } else if (equipEffect.action === "harpie_copies") {
        state.hand.splice(handIdx, 1);
        sendToGraveyard("player", equipCard);
        for (const zone of harpieZones) {
          state.field[zone] = { card: { ...harpie }, position: "ATK", faceDown: false, attackedThisTurn: false, guardianStar: chooseGuardianStar(harpie), equipmentIds: [] };
        }
        pushAnimFeedback({ kind: "equip-success", equipCard, monsterCard: { ...harpie }, targetZone, bonus: 0, summonedCopies: 2 });
        setEvent("equip-success", "Egotista Elegante invocou duas cópias da Dama Harpia.");
      }

      // Equipar um monstro também é um ponto de verificação: se o efeito
      // de invocação ainda não foi processado (por exemplo, effects.json
      // terminou de carregar depois da entrada em campo), tenta resolver agora.
      // A flag interna impede repetir efeitos que já foram ativados.
      resolveBossSummon(targetUnit);

      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      state.selectedAttackerZone = null;
      state.playedCardThisTurn = true;
      return true;
    }

    const cardIdForTerrain = toFiniteNumber(card.Id ?? card.id);
    if (kind === "MAGIC" && FIELD_TERRAIN_RULES[cardIdForTerrain] &&
        (explicitMode || (state.pendingPlacement?.handIdx === handIdx ? state.pendingPlacement.mode : null) || "ACTIVATE") === "ACTIVATE") {
      if (!targetZone.startsWith("player-st-")) {
        setEvent("warn", "Ative a magia de campo selecionando um espaço da linha M/T.");
        return false;
      }
      const previousTerrainId = state.activeTerrainId;
      state.activeTerrainId = cardIdForTerrain;
      state.hand.splice(handIdx, 1);
      sendToGraveyard("player", card);
      recalculateAllMonsterStats();
      pushAnimFeedback({ kind: "field-terrain-change", terrainId: cardIdForTerrain, previousTerrainId, card });
      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      state.selectedAttackerZone = null;
      markCardPlayedThisTurn("MAGIC");
      setEvent("field-terrain-change", card.Name + " ativou o novo terreno. A magia foi enviada ao Cemitério.");
      return true;
    }

    if (state.field[targetZone]) {
      setEvent("warn", "Esse espaço já está ocupado.");
      return false;
    }

    const isST = kind === "MAGIC" || kind === "TRAP" || kind === "RITUAL" || kind === "EQUIP";

    if (isST && !targetZone.startsWith("player-st-")) {
      setEvent("warn", "Magias e Armadilhas vão na linha M/T (parte de baixo).");
      return false;
    }
    if (!isST && !targetZone.startsWith("player-m-")) {
      setEvent("warn", "Monstros vão na linha MON.");
      return false;
    }

    let mode = explicitMode || (state.pendingPlacement?.handIdx === handIdx ? state.pendingPlacement.mode : null);
    if (!mode) mode = isST ? "SET" : "ATK";
    if (kind === "TRAP") mode = "SET";
    if ((kind === "MAGIC" || kind === "RITUAL" || kind === "EQUIP") && mode !== "ACTIVATE" && mode !== "EQUIP") mode = "SET";

    if (kind === "MONSTER" && !["ATK", "DEF", "SET"].includes(mode)) mode = "ATK";

    if (kind === "EQUIP" && mode === "EQUIP") {
      setEvent("warn", "Selecione um monstro seu para equipar diretamente da mão.");
      return false;
    }

    if (kind === "RITUAL" && mode === "ACTIVATE") {
      setEvent("warn", "A invocação ritual ainda não está implementada. A carta continua na sua mão.");
      return false;
    }

    if (kind === "MAGIC" && mode === "ACTIVATE") {
      if (!resolvePlayerSpell(card)) {
        setEvent("warn", card.Name + " ainda não possui efeito de ativação implementado. A carta continua na sua mão.");
        return false;
      }
      state.hand.splice(handIdx, 1);
      finishFusionMode();
      state.selectedHand = null;
      state.pendingPlacement = null;
      state.selectedAttackerZone = null;
      markCardPlayedThisTurn(kind);
      return true;
    }

    const isFaceDown = (isST && mode === "SET") || (kind === "MONSTER" && mode === "SET");
    if (kind === "MONSTER" && mode === "SET") mode = "DEF";

    state.field[targetZone] = {
      card: kind === "MONSTER" ? { ...card } : card,
      position: mode,
      faceDown: isFaceDown,
      attackedThisTurn: false,
      summonedTurn: state.turn,
      ...(kind === "MONSTER" ? { guardianStar: chooseGuardianStar(card, preferredGuardianStar) } : {}),
      ...(kind === "MONSTER" ? { summonMethod: isFaceDown ? "set" : "normal" } : {})
    };
    recalculateMonsterStats(state.field[targetZone]);

    // Magias de terreno permanecem ativas no campo e recalculam todos os monstros.
    if (kind === "MAGIC" && FIELD_TERRAIN_RULES[toFiniteNumber(card.Id ?? card.id)]) {
      const previousTerrain = Object.entries(state.field).find(([zone, unit]) =>
        zone !== targetZone && zone.startsWith("player-st-") && !unit.faceDown &&
        FIELD_TERRAIN_RULES[toFiniteNumber(unit.card?.Id ?? unit.card?.id)]
      );
      if (previousTerrain) {
        sendToGraveyard("player", previousTerrain[1].card);
        delete state.field[previousTerrain[0]];
      }
    }
    recalculateAllMonsterStats();

    state.hand.splice(handIdx, 1);
    finishFusionMode();
    state.selectedHand = null;
    state.pendingPlacement = null;
    // Setar uma magia não consome a ativação do turno; ela pode ser ativada depois de setada.
    // Armadilhas continuam setadas e não recebem ativação imediata.
    if (!(kind === "MAGIC" && isFaceDown)) markCardPlayedThisTurn(kind);

    pushAnimFeedback({ kind: "card-play-out", card, targetZone });

    const msg =
      mode === "ACTIVATE" ? `${card.Name} ativada em ${targetZone.toUpperCase()}.` :
      mode === "SET" ? `${card.Name} setada em ${targetZone.toUpperCase()}.` :
      `${card.Name} invocada em ${mode}.`;

    setEvent("summon", `${msg} Você já pode encerrar o turno.`);
    if (kind === "MONSTER" && !isFaceDown) resolveBossSummon(state.field[targetZone]);
    return true;
  }

  function activateSetMagic(zone) {
    if (state.duelEnded || state.activeSide !== "player") return false;
    if (state.magicPlayedThisTurn) {
      setEvent("warn", "Você já usou sua magia neste turno.");
      return false;
    }
    const unit = state.field[zone];
    if (!zone?.startsWith("player-st-") || !unit?.faceDown || getCardKind(unit.card) !== "MAGIC") {
      setEvent("warn", "Selecione uma magia setada na sua linha M/T.");
      return false;
    }
    const card = unit.card;
    const id = toFiniteNumber(card.Id ?? card.id);
    if (id !== null && FIELD_TERRAIN_RULES[id]) {
      const previousTerrainId = state.activeTerrainId;
      state.activeTerrainId = id;
      delete state.field[zone];
      sendToGraveyard("player", card);
      recalculateAllMonsterStats();
      pushAnimFeedback({ kind: "field-terrain-change", terrainId: id, previousTerrainId, card });
      markCardPlayedThisTurn("MAGIC");
      setEvent("field-terrain-change", card.Name + " foi ativada do campo e enviada ao Cemitério.");
      return true;
    }
    if (!resolvePlayerSpell(card)) {
      setEvent("warn", card.Name + " ainda não possui efeito de ativação implementado. A carta continua setada.");
      return false;
    }
    delete state.field[zone];
    sendToGraveyard("player", card);
    markCardPlayedThisTurn("MAGIC");
    return true;
  }

  function equipSetCard(equipZone, monsterZone) {
    if (state.duelEnded || state.activeSide !== "player") return false;
    const unit = state.field[equipZone];
    const target = state.field[monsterZone];
    if (!equipZone?.startsWith("player-st-") || !unit?.faceDown || getCardKind(unit.card) !== "EQUIP") {
      setEvent("warn", "Selecione um equipamento setado na sua linha M/T.");
      return false;
    }
    if (!monsterZone?.startsWith("player-m-") || !target?.card || getCardKind(target.card) !== "MONSTER") {
      setEvent("warn", "Escolha um monstro seu para receber o equipamento.");
      return false;
    }
    const equipCard = unit.card;
    delete state.field[equipZone];
    const handIdx = state.hand.push(equipCard) - 1;
    const placed = placeCard(handIdx, monsterZone, "EQUIP");
    if (!placed) {
      state.hand.splice(handIdx, 1);
      state.field[equipZone] = unit;
      return false;
    }
    return true;
  }

  function setMonsterPosition(zone, targetPos) {
    if (state.duelEnded || !zone || !zone.startsWith("player-m-")) return false;
    const unit = state.field[zone];
    if (!unit) return false;
    if (targetPos !== "ATK" && targetPos !== "DEF") return false;
    if (unit.position === targetPos) return false;

    const wasFaceDown = !!unit.faceDown;
    unit.position = targetPos;
    // Virar um monstro setado para ATK revela a carta (flip summon).
    if (targetPos === "ATK" && wasFaceDown) {
      unit.faceDown = false;
      if (unit.card) setEvent("position", unit.card.Name + " foi revelado em posição de ATK.");
    } else if (wasFaceDown) {
      setEvent("position", "Posição do monstro setado alterada para " + targetPos + ", sem revelar a carta.");
    } else {
      setEvent("position", unit.card.Name + " mudou para " + targetPos + ".");
    }
    return true;
  }

  function toggleMonsterPosition(zone) {
    const unit = state.field[zone];
    if (!unit) return false;
    return setMonsterPosition(zone, unit.position === "ATK" ? "DEF" : "ATK");
  }

  let cardEffects = {};

  // Os valores originais ficam preservados. ATK/DEF exibidos são sempre
  // recalculados a partir da base + equipamentos + terreno ativo.
  const FIELD_TERRAIN_RULES = {
    330: { favorable: [4, 5, 9, 19] },       // Forest: Beast-Warrior, Beast, Insect, Plant
    331: { favorable: [2, 10, 18] },         // Wasteland: Zombie, Dinosaur, Rock
    332: { favorable: [0, 6, 15] },          // Mountain: Dragon, Winged Beast, Thunder
    333: { favorable: [3, 4] },              // Sogen: Warrior, Beast-Warrior
    334: { favorable: [14, 15], unfavorable: [13, 16] }, // Umi: Machine/Thunder; Sea Serpent/Aqua penalized
    335: { favorable: [1, 7], unfavorable: [8] }, // Yami: Spellcaster/Fiend favor; Fairy unfavorable
    726: { favorable: [3, 4] }, // Galloping Gaia: Warrior and Beast-Warrior
    727: { favorable: [6] } // Harpies' Hunting Ground: Winged Beast
  };

  function getActiveTerrainId() {
    if (FIELD_TERRAIN_RULES[state.activeTerrainId]) return state.activeTerrainId;
    const entries = Object.entries(state.field || {}).filter(([zone]) => zone.startsWith("player-st-")).map(([, unit]) => unit);
    for (let i = entries.length - 1; i >= 0; i--) {
      const unit = entries[i];
      if (!unit?.card || unit.faceDown) continue;
      const id = toFiniteNumber(unit.card.Id ?? unit.card.id);
      if (id !== null && FIELD_TERRAIN_RULES[id]) return id;
    }
    return null;
  }

  function getTerrainBonus(card) {
    const terrainId = getActiveTerrainId();
    const rule = FIELD_TERRAIN_RULES[terrainId];
    if (!rule || !card || getCardKind(card) !== "MONSTER") return { atk: 0, def: 0 };
    const type = toFiniteNumber(card.Type ?? card.CardType ?? card.type);
    if (rule.favorable.includes(type)) return { atk: 500, def: 500 };
    if (rule.unfavorable?.includes(type)) return { atk: -500, def: -500 };
    return { atk: 0, def: 0 };
  }

  function recalculateMonsterStats(unit) {
    if (!unit?.card || getCardKind(unit.card) !== "MONSTER") return null;
    const card = unit.card;
    if (!Number.isFinite(card._rhBaseAttack)) card._rhBaseAttack = getCardAtk(card);
    if (!Number.isFinite(card._rhBaseDefense)) card._rhBaseDefense = getCardDef(card);
    if (!Number.isFinite(card._rhBaseLevel)) card._rhBaseLevel = toFiniteNumber(card.Level ?? card.level) ?? 0;
    const equipAtk = toFiniteNumber(card._rhEquipBonusAtk) ?? 0;
    const equipDef = toFiniteNumber(card._rhEquipBonusDef) ?? 0;
    const spellbindingPenalty = toFiniteNumber(card._rhSpellbindingPenalty) ?? 0;
    const terrain = getTerrainBonus(card);
    const id = Number(card.Id ?? card.id);
    let bossAtk = 0;
    const levelPenalty = toFiniteNumber(card._rhLevelPenalty) ?? 0;
    if (Number.isFinite(card._rhBaseLevel)) {
      card.Level = card.level = Math.max(0, card._rhBaseLevel - levelPenalty);
    }
    if (id === 724) {
      const harpiesInGraveyards = [...(state.playerGy || []), ...(state.enemyGy || [])].filter(graveCard => {
        if (!graveCard || getCardKind(graveCard) !== "MONSTER") return false;
        const name = String(graveCard.Name ?? graveCard.name ?? "").toLowerCase();
        return name.includes("harpie") || name.includes("harpia");
      }).length;
      bossAtk = harpiesInGraveyards * 300;
    }
    if (id === 725) {
      const zombiesInGraveyards = [...(state.playerGy || []), ...(state.enemyGy || [])].filter(graveCard =>
        graveCard && getCardKind(graveCard) === "MONSTER" && Number(graveCard.Type ?? graveCard.type) === 2
      ).length;
      bossAtk = zombiesInGraveyards * 100;
    }
    card.Attack = card.Atk = card.atk = Math.max(0, card._rhBaseAttack + equipAtk + terrain.atk + bossAtk - spellbindingPenalty);
    card.Defense = card.Def = card.def = card._rhBaseDefense + equipDef + terrain.def;
    unit.terrainBonus = terrain;
    return { atk: card.Attack, def: card.Defense, terrain };
  }

  function resolveBossSummon(unit) {
    if (!unit?.card || unit.faceDown || unit._rhSummonEffectsResolved) return false;
    const id = Number(unit.card.Id ?? unit.card.id);
    const entry = cardEffects[String(id)];
    const summonEffects = Array.isArray(entry?.effects)
      ? entry.effects.filter(effect => effect?.trigger === "on_summon")
      : [];
    // Só marcar como resolvido depois de confirmar que há uma regra carregada
    // ou um fallback conhecido. Isso evita perder o efeito se effects.json ainda
    // estiver carregando no instante da invocação.
    let activated = false;

    for (const effect of summonEffects) {
      if (effect.action === "boss_flame_blast") {
        const damage = Math.max(0, toFiniteNumber(effect.damage) ?? 1000);
        if (damage > 0) applyLpChange("enemy", -damage);
        setEvent("boss-effect", `${unit.card.Name || "O monstro"} causou ${damage.toLocaleString("pt-BR")} pontos de dano ao ser invocado!`);
        activated = true;
      } else if (effect.action === "activate_field") {
        const fieldId = toFiniteNumber(effect.fieldId);
        if (fieldId !== null) {
          state.activeTerrainId = fieldId;
          const fieldName = fieldId === 332 ? "Mountain" : fieldId === 331 ? "Wasteland" : "Campo";
          setEvent("boss-effect", `${unit.card.Name || "O monstro"} ativou ${fieldName} ao ser invocado!`);
          activated = true;
        }
      } else if (effect.action === "harpie_feather_duster") {
        let destroyed = 0;
        for (const [zone, fieldUnit] of Object.entries(state.field || {})) {
          if (!zone.startsWith("enemy-") || !fieldUnit?.card || getCardKind(fieldUnit.card) === "MONSTER") continue;
          sendToGraveyard("enemy", fieldUnit.card);
          delete state.field[zone];
          destroyed++;
        }
        setEvent("boss-effect", `${unit.card.Name || "Cyber Harpie Lady"} ativou Harpie's Feather Duster e destruiu ${destroyed} carta(s) de Magia/Armadilha do oponente!`);
        activated = true;
      }
    }

    // Fallback por ID para garantir o efeito mesmo se a configuração JSON falhar.
    if (id === 723 && !activated) {
      applyLpChange("enemy", -1000);
      setEvent("boss-effect", "Ultimate Flame Swordsman causou 1.000 pontos de dano ao ser invocado!");
      activated = true;
    }
    if (!summonEffects.length && (id === 724 || id === 725)) {
      state.activeTerrainId = id === 724 ? 332 : 331;
      setEvent("boss-effect", id === 724 ? "Cyber Harpie Lady ativou Mountain!" : "Pumpking the King of Ghosts ativou Wasteland!");
      activated = true;
    }
    const hasConfiguredSummonEffect = summonEffects.length > 0;
    const hasBuiltInBossEffect = [723, 724, 725].includes(id);
    if (hasConfiguredSummonEffect || hasBuiltInBossEffect) {
      unit._rhSummonEffectsResolved = true;
    }
    if (activated || hasBuiltInBossEffect) recalculateAllMonsterStats();
    return activated;
  }

  function applyFlameSwordsmanBurn() {
    const active = PLAYER_MON_ZONES.some(z => Number(state.field[z]?.card?.Id ?? state.field[z]?.card?.id) === 723);
    if (!active) return;
    const count = [...state.playerGy, ...state.enemyGy].filter(c => Number(c?.Type ?? c?.type) === 3 && Number(c?.Attribute ?? c?.attribute) === 4).length;
    if (count) {
      const damage = count * 100;
      applyLpChange("enemy", -damage);
      setEvent("boss-burn", "Ultimate Flame Swordsman causou " + damage + " de dano (" + count + " Fire Warriors nos cemitérios).");
      checkVictory();
    }
  }

  function recalculateAllMonsterStats() {
    for (const unit of Object.values(state.field || {})) {
      if (unit?.card && getCardKind(unit.card) === "MONSTER") recalculateMonsterStats(unit);
    }
  }

  function setCardEffects(effectData = {}) {
    cardEffects = effectData && typeof effectData === "object" ? effectData : {};
  }

  function hasCardEffect(card, action) {
    const id = Number(card?.Id ?? card?.id);
    const entry = cardEffects[String(id)];
    return Array.isArray(entry?.effects) && entry.effects.some((effect) =>
      effect && effect.trigger === "on_attack" && effect.action === action
    );
  }

  function getAttackDamageMultiplier(card) {
    return hasCardEffect(card, "piercing_double_damage") ? 2 : 1;
  }

  function executeDirectAttack(attackerZone) {
    if (state.duelEnded || state.activeSide !== "player" || !attackerZone) return false;
    const attacker = state.field[attackerZone];
    if (!attacker || attacker.position !== "ATK" || attacker.attackedThisTurn) return false;
    if (state.turn === 1) {
      setEvent("warn", "No Turno 1 ainda não é permitido atacar.");
      return false;
    }
    if (getEnemyMonsters().length > 0) {
      setEvent("warn", "O oponente possui monstros no campo para enfrentar.");
      return false;
    }

    const atkVal = getCardAtk(attacker.card);
    attacker.attackedThisTurn = true;
    state.selectedAttackerZone = null;

    applyLpChange("enemy", -atkVal);
    setEvent("direct-attack", `Ataque Direto! ${attacker.card.Name} causou ${atkVal} de dano.`);
    checkVictory();
    return true;
  }

  function selectAttacker(zone) {
    if (state.duelEnded || !zone || !zone.startsWith("player-m-")) return false;
    if (state.activeSide !== "player") {
      setEvent("warn", "Aguarde o seu turno para atacar.");
      return false;
    }
    const unit = state.field[zone];
    if (!unit) return false;

    if (state.turn === 1) {
      setEvent("warn", "No Turno 1 ainda não é permitido atacar.");
      return false;
    }
    if (unit.position !== "ATK") {
      setEvent("warn", "Apenas monstros em modo ATK podem atacar.");
      return false;
    }
    if (unit.attackedThisTurn) {
      setEvent("warn", `${unit.card.Name} já atacou neste turno.`);
      return false;
    }

    state.selectedHand = null;
    state.pendingPlacement = null;
    finishFusionMode();

    if (getEnemyMonsters().length === 0) {
      return executeDirectAttack(zone);
    }

    state.selectedAttackerZone = state.selectedAttackerZone === zone ? null : zone;
    if (state.selectedAttackerZone) {
      setEvent("battle-ready", `Arraste ou clique em um monstro do oponente para atacar com ${unit.card.Name}.`);
    }
    return true;
  }

  function attack(defenderZone = null, forcedAttackerZone = null) {
    if (state.duelEnded || state.activeSide !== "player") return false;
    const attackerZone = forcedAttackerZone || state.selectedAttackerZone;
    if (!attackerZone) return false;

    const attacker = state.field[attackerZone];
    if (!attacker || attacker.position !== "ATK" || attacker.attackedThisTurn) return false;
    if (state.turn === 1) {
      setEvent("warn", "No Turno 1 ainda não é permitido atacar.");
      return false;
    }

    const enemyMonsters = getEnemyMonsters();
    let targetZone = defenderZone;

    if (!targetZone || !state.field[targetZone]) {
      if (enemyMonsters.length > 0) targetZone = enemyMonsters[0];
      else return executeDirectAttack(attackerZone);
    }

    const defender = state.field[targetZone];
    if (!defender || !targetZone.startsWith("enemy-m-")) return false;

    const guardianValues = getGuardianBattleValues(attacker, defender);
    const atkVal = guardianValues.attackerAtk;
    attacker.attackedThisTurn = true;
    state.selectedAttackerZone = null;

    defender.faceDown = false;
    const defAtk = guardianValues.defenderAtk;
    const defDef = guardianValues.defenderDef;
    if (guardianValues.relation !== 0) {
      const edge = guardianValues.relation > 0 ? "vantagem" : "desvantagem";
      setEvent("guardian-star", "Guardian Star: " + edge + " no confronto (+/-500 ATK/DEF).");
    }

    if (defender.position === "ATK") {
      if (atkVal > defAtk) {
        const dmg = atkVal - defAtk;
        destroyCardAt(targetZone);
        applyLpChange("enemy", -dmg);
        setEvent("battle-win", `${attacker.card.Name} (${atkVal}) destruiu ${defender.card.Name} (${defAtk})! -${dmg} LP.`);
      } else if (atkVal < defAtk) {
        const dmg = defAtk - atkVal;
        destroyCardAt(attackerZone);
        applyLpChange("player", -dmg);
        setEvent("battle-loss", `${attacker.card.Name} (${atkVal}) foi destruído por ${defender.card.Name} (${defAtk})! -${dmg} LP.`);
      } else {
        destroyCardAt(attackerZone);
        destroyCardAt(targetZone);
        setEvent("battle-tie", `Empate! ${attacker.card.Name} e ${defender.card.Name} foram destruídos.`);
      }
    } else {
      if (atkVal > defDef) {
        const piercingDamage = (atkVal - defDef) * (hasCardEffect(attacker.card, "piercing_double_damage") ? 2 : 1);
        destroyCardAt(targetZone);
        if (hasCardEffect(attacker.card, "piercing_double_damage")) {
          applyLpChange("enemy", -piercingDamage);
          setEvent("battle-piercing", `${attacker.card.Name} atravessou a defesa de ${defender.card.Name} e causou ${piercingDamage} de dano!`);
        } else {
          setEvent("battle-win", `${attacker.card.Name} (${atkVal}) destruiu ${defender.card.Name} em DEF (${defDef}).`);
        }
      } else if (atkVal < defDef) {
        const recoil = defDef - atkVal;
        applyLpChange("player", -recoil);
        setEvent("battle-recoil", `Defesa bloqueou! ${defender.card.Name} (DEF ${defDef}) causou ${recoil} de recuo.`);
      } else {
        setEvent("battle-tie", `Empate na defesa! Nenhum monstro destruído.`);
      }
    }

    checkVictory();
    return true;
  }

  // Planeja a melhor sequência de fusão + equipamentos sem alterar a mão ou o campo.
  function findBestNpcSummonCombo(handCards, strongestPlayerAtk = 0) {
    const maxMaterials = Math.min(MAX_FUSION_CARDS, handCards.length);
    let best = null;

    const evaluate = (entries, outcome) => {
      if (!outcome?.resultCard || getCardKind(outcome.resultCard) !== "MONSTER") return;
      const atk = getCardAtk(outcome.resultCard);
      const def = getCardDef(outcome.resultCard);
      // Combos mais fracos continuam válidos; superar o ATK do jogador é uma vantagem, não um requisito.
      const canBeat = atk > strongestPlayerAtk;
      const equippedCount = (outcome.steps || []).filter(step => step.kind === "equip" && step.compatible).length;
      const score = atk * 100 + def + (canBeat ? 50000 : 0) + equippedCount * 250;
      if (!best || score > best.score) {
        best = { entries: entries.slice(), outcome, atk, def, score, canBeat };
      }
    };

    const visit = (entries, used) => {
      if (entries.length >= 2) {
        const outcome = resolveFusionSelection(entries, entries.slice(1).map(() => ({ Id: 0 })));
        evaluate(entries, outcome);
      }
      if (entries.length >= maxMaterials) return;

      const currentOutcome = entries.length >= 2
        ? resolveFusionSelection(entries, entries.slice(1).map(() => ({ Id: 0 })))
        : { resultCard: entries[0].card };
      const currentMonster = currentOutcome?.resultCard;
      if (!currentMonster || getCardKind(currentMonster) !== "MONSTER") return;

      for (let idx = 0; idx < handCards.length; idx++) {
        if (used.has(idx)) continue;
        const candidate = handCards[idx];
        const kind = getCardKind(candidate);
        let isValidNext = false;

        if (kind === "EQUIP" || isSupportedEquipment(candidate)) {
          isValidNext = getEquipmentCompatibility(candidate, currentMonster) &&
            getEnemyEquipmentBoost(candidate) !== null;
        } else if (kind === "MONSTER") {
          isValidNext = getPairFusionCandidates(currentMonster, candidate).length > 0;
        }
        if (!isValidNext) continue;

        const nextEntries = [...entries, { idx, order: entries.length + 1, card: candidate }];
        const nextOutcome = resolveFusionSelection(nextEntries, nextEntries.slice(1).map(() => ({ Id: 0 })));
        if (!nextOutcome?.resultCard || getCardKind(nextOutcome.resultCard) !== "MONSTER") continue;

        used.add(idx);
        visit(nextEntries, used);
        used.delete(idx);
      }
    };

    for (let idx = 0; idx < handCards.length; idx++) {
      if (getCardKind(handCards[idx]) !== "MONSTER") continue;
      visit([{ idx, order: 1, card: handCards[idx] }], new Set([idx]));
    }
    return best;
  }

  async function executeNpcSummonCombo(zone, combo, enemyTurnNumber) {
    if (!zone || !combo?.outcome?.resultCard || !Array.isArray(combo.entries)) return false;
    const outcome = combo.outcome;
    const consumed = Array.isArray(outcome.consumedEntries) ? outcome.consumedEntries : [];
    const survivorIdx = Number.isInteger(outcome.survivorEntry?.idx) ? outcome.survivorEntry.idx : null;
    const removeIndices = [...new Set([
      ...consumed.filter(entry => Number.isInteger(entry.idx)).map(entry => entry.idx),
      ...(survivorIdx !== null ? [survivorIdx] : [])
    ])].sort((a, b) => b - a);
    const removed = new Map();
    for (const idx of removeIndices) {
      const card = state.enemyHandCards.splice(idx, 1)[0];
      if (card) removed.set(idx, card);
    }
    for (const entry of consumed) {
      const card = removed.get(entry.idx);
      if (card) sendToGraveyard("enemy", card);
    }
    for (const card of outcome.generatedDiscardCards || []) sendToGraveyard("enemy", card);

    const monster = { ...outcome.resultCard };
    const playerMonsters = getPlayerMonsters().map(playerZone => state.field[playerZone]);
    const strongestPlayerAtk = playerMonsters.reduce((max, unit) => Math.max(max, getCardAtk(unit.card)), 0);
    const mode = playerMonsters.length && getCardAtk(monster) <= strongestPlayerAtk &&
      getCardDef(monster) > getCardAtk(monster) ? "DEF" : "ATK";
    const equipmentSteps = (outcome.steps || []).filter(step => step.kind === "equip" && step.compatible);
    const equipCards = equipmentSteps.map(step => ({ ...step.equipCard }));
    const equipmentIds = equipmentSteps
      .map(step => toFiniteNumber(step.equipCard?.Id ?? step.equipCard?.id))
      .filter(id => id !== null);

    state.field[zone] = {
      card: monster,
      position: mode,
      faceDown: false,
      attackedThisTurn: false,
      summonedTurn: enemyTurnNumber,
      guardianStar: chooseGuardianStar(monster),
      summonMethod: outcome.matched ? "fusion" : "normal",
      equipmentIds
    };
    recalculateMonsterStats(state.field[zone]);
    updateEnemyHandDisplay();
    updateEnemyDeckDisplay();
    resolveBossSummon(state.field[zone]);

    const sequence = combo.entries.map(entry => entry.card.Name).join(" → ");
    const equipmentNames = (outcome.steps || [])
      .filter(step => step.kind === "equip" && step.compatible)
      .map(step => step.equipCard?.Name)
      .filter(Boolean);
    const summary = equipmentNames.length
      ? `Invocou ${monster.Name} e equipou ${equipmentNames.join(", ")} (ATK ${getCardAtk(monster)}).`
      : `Invocou ${monster.Name} (ATK ${getCardAtk(monster)}).`;
    if (typeof state.onEnemyAction === "function") {
      await state.onEnemyAction({
        type: outcome.matched ? "summon-equipped" : "summon",
        zone,
        card: { ...monster },
        materials: combo.entries.map(entry => ({ ...entry.card })),
        equipmentIds,
        equipCards,
        equipCard: equipCards[0] || null,
        position: mode
      });
    }
    return { summary, zone };
  }

  async function runSimpleEnemyTurn(enemyTurnNumber) {
    const notes = [];
    // Compra no início do turno do NPC e atualiza a interface antes de qualquer jogada.
    const cardsDrawnAtTurnStart = refillEnemyHandUpToMax();
    if (cardsDrawnAtTurnStart > 0) setEvent("draw", `Comprou ${cardsDrawnAtTurnStart} carta(s).`, "enemy");
    if (cardsDrawnAtTurnStart > 0 && typeof state.onEnemyAction === "function") {
      await state.onEnemyAction({ type: "draw", count: cardsDrawnAtTurnStart });
    }
    const handCountAtDecisionStart = state.enemyHandCards.length;
    const freeEnemyZone = ENEMY_MON_ZONES.find((z) => !state.field[z]);
    const opponentName = String(profiles.opponent.name || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
    const isHeishin = isHeishinOpponent();
    const monsterPool = state.enemyHandCards.filter(card => getCardKind(card) === "MONSTER");
    const equipmentPool = state.enemyHandCards.filter(card => getCardKind(card) === "EQUIP" || isSupportedEquipment(card));
    const equipmentChecks = equipmentPool.map(equip => ({
      id: toFiniteNumber(equip?.Id ?? equip?.id),
      name: equip?.Name || equip?.name || "Equipamento",
      kind: getCardKind(equip),
      supported: isSupportedEquipment(equip),
      boost: getEnemyEquipmentBoost(equip),
      compatibleMonsters: monsterPool.filter(monster => getEquipmentCompatibility(equip, monster))
        .map(monster => ({ id: toFiniteNumber(monster?.Id ?? monster?.id), name: monster?.Name || monster?.name }))
    }));
    let npcComboSummoned = false;
    let playedMonsterThisTurn = false;
    let comboFound = false;

    // Todos os NPCs avaliam primeiro combinações de monstros + equipamentos.
    // Se não houver combinação válida, seguem para a invocação normal de monstro.
    if (freeEnemyZone && monsterPool.length) {
      const playerMonsters = getPlayerMonsters().map(zone => state.field[zone]);
      const strongestPlayerAtk = playerMonsters.reduce((max, unit) => Math.max(max, getCardAtk(unit.card)), 0);
      const bestCombo = findBestNpcSummonCombo(state.enemyHandCards, strongestPlayerAtk);
      if (bestCombo) {
        comboFound = true;
        const execution = await executeNpcSummonCombo(freeEnemyZone, bestCombo, enemyTurnNumber);
        if (execution) {
          npcComboSummoned = true;
          playedMonsterThisTurn = true;
          notes.push(execution.summary);
          setEvent("summon", execution.summary + ".", "enemy");
          if (resolvePlayerTrapOnEnemySummon(freeEnemyZone)) notes.push("Uma armadilha destruiu o monstro recém-invocado.");
        }
      }
    }

    if (freeEnemyZone && monsterPool.length && !npcComboSummoned) {
      const playerMonsters = getPlayerMonsters().map((zone) => state.field[zone]);
      const strongestPlayerAtk = playerMonsters.reduce(
        (max, unit) => Math.max(max, getCardAtk(unit.card)), 0
      );
      const picked = monsterPool.reduce((best, card) => {
        if (!best) return card;
        const score = getCardAtk(card) * 1.15 + getCardDef(card) * 0.35;
        const bestScore = getCardAtk(best) * 1.15 + getCardDef(best) * 0.35;
        return score > bestScore ? card : best;
      }, null);

      if (picked) {
        const handIndex = state.enemyHandCards.indexOf(picked);
        if (handIndex >= 0) state.enemyHandCards.splice(handIndex, 1);
        updateEnemyHandDisplay();
        const shouldDefend = playerMonsters.length > 0 &&
          getCardAtk(picked) < strongestPlayerAtk;
        playedMonsterThisTurn = true;
        state.field[freeEnemyZone] = {
          card: { ...picked },
          position: shouldDefend ? "DEF" : "ATK",
          faceDown: shouldDefend,
          attackedThisTurn: false,
          summonedTurn: enemyTurnNumber,
          guardianStar: chooseGuardianStar(picked)
        };
        updateEnemyDeckDisplay();
        const summonMessage = `Invocou ${picked.Name} em posição de ${shouldDefend ? "defesa" : "ataque"}.`;
        notes.push(`${profiles.opponent.name} ${summonMessage}`);
        setEvent("summon", summonMessage, "enemy");
        recalculateMonsterStats(state.field[freeEnemyZone]);
        if (typeof state.onEnemyAction === "function") await state.onEnemyAction({ type: "summon", zone: freeEnemyZone, card: { ...picked }, position: state.field[freeEnemyZone].position });
        if (resolvePlayerTrapOnEnemySummon(freeEnemyZone)) notes.push("Uma armadilha destruiu o monstro recém-invocado.");
      }
    }

    // Todos os duelistas usam o mesmo limite e a mesma lógica de equipamentos, inclusive em monstros já no campo.
    let heishinFieldEquipPlayed = false;
    const usesAggressiveEquipment = true;
    if (usesAggressiveEquipment) {
      const equippedThisTurn = new Set();
      let equipPlays = 0;
      const maxEquipPlays = Math.min(5, state.enemyHandCards.filter(card =>
        getCardKind(card) === "EQUIP" || isSupportedEquipment(card)
      ).length);
      while (equipPlays < maxEquipPlays && !state.duelEnded) {
        let bestPlay = null;
        for (let handIdx = 0; handIdx < state.enemyHandCards.length; handIdx++) {
          const equipCard = state.enemyHandCards[handIdx];
          if ((getCardKind(equipCard) !== "EQUIP" && !isSupportedEquipment(equipCard)) || !isSupportedEquipment(equipCard)) continue;
          const boost = getEnemyEquipmentBoost(equipCard);
          if (!boost) continue;
          const { id: equipId, atk: atkBonus, def: defBonus } = boost;
          for (const zone of getEnemyMonsters()) {
            const unit = state.field[zone];
            if (!unit?.card || equippedThisTurn.has(zone) ||
                !getEquipmentCompatibility(equipCard, unit.card)) continue;
            const score = atkBonus * 100 + getCardAtk(unit.card) + (unit.position === "ATK" ? 25 : 0);
            if (!bestPlay || score > bestPlay.score) {
              bestPlay = { handIdx, equipCard, equipId, zone, atkBonus, defBonus, score };
            }
          }
        }
        if (!bestPlay) break;
        const { handIdx, equipCard, equipId, zone, atkBonus, defBonus } = bestPlay;
        const unit = state.field[zone];
        const updatedMonster = { ...unit.card };
        if (!Number.isFinite(updatedMonster._rhBaseAttack)) updatedMonster._rhBaseAttack = getCardAtk(updatedMonster);
        if (!Number.isFinite(updatedMonster._rhBaseDefense)) updatedMonster._rhBaseDefense = getCardDef(updatedMonster);
        updatedMonster._rhEquipBonusAtk = (toFiniteNumber(updatedMonster._rhEquipBonusAtk) ?? 0) + atkBonus;
        updatedMonster._rhEquipBonusDef = (toFiniteNumber(updatedMonster._rhEquipBonusDef) ?? 0) + defBonus;
        unit.card = updatedMonster;
        unit.equipmentIds = [...(Array.isArray(unit.equipmentIds) ? unit.equipmentIds : []), equipId];
        recalculateMonsterStats(unit);
        state.enemyHandCards.splice(handIdx, 1);
        sendToGraveyard("enemy", equipCard);
        updateEnemyHandDisplay();
        equippedThisTurn.add(zone);
        equipPlays++;
        heishinFieldEquipPlayed = true;
        const equipMessage = `Equipou ${equipCard.Name} em ${updatedMonster.Name} (ATK +${atkBonus}).`;
        notes.push(`${profiles.opponent.name} ${equipMessage}`);
        setEvent("equip-success", equipMessage, "enemy");
        if (typeof state.onEnemyAction === "function") {
          await state.onEnemyAction({ type: "equip", zone, card: { ...equipCard }, monsterCard: { ...unit.card }, atkBonus, defBonus });
        }
      }
    }

    // O NPC pode fazer uma jogada de monstro e uma de magia no mesmo turno.
    // Armadilhas seguem independentes e não consomem a permissão de magia.
    let fallbackAction = false;
    if (state.enemyHandCards.length > 0) {
      const freeEnemyStZone = ENEMY_ST_ZONES.find(zone => !state.field[zone]);
      const magicIndex = state.enemyHandCards.findIndex(card => {
        const kind = getCardKind(card);
        return kind === "MAGIC" || kind === "RITUAL";
      });
      const trapIndex = state.enemyHandCards.findIndex(card => getCardKind(card) === "TRAP");
      const settableIndex = magicIndex >= 0 ? magicIndex : trapIndex;
      if (freeEnemyStZone && settableIndex >= 0) {
        const [setCard] = state.enemyHandCards.splice(settableIndex, 1);
        state.field[freeEnemyStZone] = {
          card: { ...setCard },
          position: "SET",
          faceDown: true,
          attackedThisTurn: false,
          summonedTurn: enemyTurnNumber
        };
        updateEnemyHandDisplay();
        updateEnemyDeckDisplay();
        const setMessage = getCardKind(setCard) === "TRAP" ? "Setou uma Armadilha." : "Setou uma carta de Magia.";
        notes.push(`${profiles.opponent.name} ${setMessage}`);
        setEvent("set", setMessage, "enemy");
        fallbackAction = true;
        if (typeof state.onEnemyAction === "function") {
          await state.onEnemyAction({ type: "set-card", zone: freeEnemyStZone, card: { ...setCard } });
        }
      }
    }

    if (enemyTurnNumber > 1 && (state.enemyAttackLockTurns || 0) <= 0) {
      for (const eZone of getEnemyMonsters()) {
        if (state.duelEnded) break;
        const eUnit = state.field[eZone];
        if (!eUnit || eUnit.position !== "ATK" || eUnit.attackedThisTurn) continue;
        if (resolvePlayerTrapOnEnemyAttack(eZone)) {
          notes.push("Uma armadilha destruiu o monstro atacante.");
          continue;
        }

        const atkVal = getCardAtk(eUnit.card);
        const playerZones = getPlayerMonsters();
        if (!playerZones.length) {
          eUnit.attackedThisTurn = true;
          if (typeof state.onEnemyAction === "function") await state.onEnemyAction({ type: "direct-attack", zone: eZone, card: { ...eUnit.card }, damage: atkVal });
          applyLpChange("player", -atkVal);
          const attackMessage = `${eUnit.card.Name} atacou diretamente e causou ${atkVal.toLocaleString("pt-BR")} de dano.`;
          notes.push(attackMessage);
          setEvent("direct-attack", attackMessage, "enemy");
          checkVictory();
          continue;
        }

        let bestTarget = null;
        let bestScore = -Infinity;
        for (const pZone of playerZones) {
          const pUnit = state.field[pZone];
          if (!pUnit) continue;
          const pAtk = getCardAtk(pUnit.card);
          const pDef = getCardDef(pUnit.card);
          let score = -Infinity;

          if (pUnit.position === "ATK") {
            if (atkVal > pAtk) score = 1000 + (atkVal - pAtk);
          } else if (atkVal > pDef) {
            score = 800 + (atkVal - pDef);
          }

          if (score > bestScore) {
            bestScore = score;
            bestTarget = pZone;
          }
        }

        if (bestTarget && bestScore > 0) {
          const target = state.field[bestTarget];
          const targetName = target.card.Name;
          const targetPosition = target.position;
          const targetValue = targetPosition === "ATK" ? getCardAtk(target.card) : getCardDef(target.card);
          eUnit.attackedThisTurn = true;
          target.faceDown = false;
          if (typeof state.onEnemyAction === "function") await state.onEnemyAction({ type: "attack", zone: eZone, targetZone: bestTarget, card: { ...eUnit.card }, targetCard: { ...target.card }, damage: targetPosition === "ATK" ? Math.max(0, atkVal - targetValue) : 0 });

          if (targetPosition === "ATK") {
            const damage = atkVal - targetValue;
            destroyCardAt(bestTarget);
            applyLpChange("player", -damage);
            const battleMessage = `${eUnit.card.Name} destruiu ${targetName} e causou ${damage.toLocaleString("pt-BR")} de dano.`;
            notes.push(battleMessage);
            setEvent("battle-win", battleMessage, "enemy");
          } else {
            destroyCardAt(bestTarget);
            const battleMessage = `${eUnit.card.Name} rompeu a defesa de ${targetName}.`;
            notes.push(battleMessage);
            setEvent("battle-win", battleMessage, "enemy");
          }
        } else {
          eUnit.position = "DEF";
          eUnit.faceDown = false;
          const positionMessage = `${eUnit.card.Name} mudou para posição de defesa.`;
          notes.push(positionMessage);
          setEvent("position", positionMessage, "enemy");
        }

        if (checkVictory()) break;
      }
    }

    // A mão não é reposta no fim do turno: a compra pertence ao início do turno do NPC.
    const enemyCardsDrawnAfterPlay = 0;

    const diagnostic = {
      phase: "turn",
      turn: enemyTurnNumber,
      opponent: profiles.opponent.name,
      handAtDecisionStart: handCountAtDecisionStart,
      cardsDrawnAtTurnStart,
      remainingHand: state.enemyHandCards.length,
      cardsDrawnAfterPlay: enemyCardsDrawnAfterPlay,
      drawPile: state.enemyDrawPile.length,
      freeMonsterZone: Boolean(freeEnemyZone),
      monstersAtStart: monsterPool.map(card => ({ id: toFiniteNumber(card?.Id ?? card?.id), name: card?.Name, atk: getCardAtk(card), def: getCardDef(card) })),
      equipmentsAtStart: equipmentChecks,
      comboFound,
      summoned: playedMonsterThisTurn,
      fieldEquipmentPlayed: heishinFieldEquipPlayed,
      fallbackAction,
      decision: playedMonsterThisTurn ? "monstro invocado" : heishinFieldEquipPlayed ? "equipamento aplicado em monstro no campo" : fallbackAction ? "magia/armadilha setada" : !freeEnemyZone && !ENEMY_ST_ZONES.some(zone => !state.field[zone]) ? "campo inimigo sem zonas livres" : "nenhuma jogada legal disponível na mão",
      notes: [...notes]
    };
    state.npcDiagnostics.push(diagnostic);
    if (state.npcDiagnostics.length > 12) state.npcDiagnostics.shift();
    console.info("[Rare Hunter][NPC AI] Decisão do turno:", diagnostic);


    if ((state.enemyAttackLockTurns || 0) > 0) {
      state.enemyAttackLockTurns -= 1;
      if (state.enemyAttackLockTurns > 0) notes.push(`Espadas da Luz: ${state.enemyAttackLockTurns} turno(s) de bloqueio restantes.`);
      else notes.push("O efeito de Espadas da Luz terminou.");
    }

    return notes.length ? notes.join(" · ") : `${profiles.opponent.name} encerrou o turno.`;
  }

  function resetTurnFlags() {
    state.selectedHand = null;
    state.pendingPlacement = null;
    finishFusionMode();
    state.selectedAttackerZone = null;
    state.playedCardThisTurn = false;
    state.monsterPlayedThisTurn = false;
    state.magicPlayedThisTurn = false;
  }

  // Passa do turno do oponente (+1) de volta para o turno do jogador (+1)
  function endEnemyTurn(enemySummary = "") {
    if (state.duelEnded) return false;
    state.turn += 1;
    state.activeSide = "player";
    resetTurnFlags();

    for (const z of PLAYER_MON_ZONES) {
      if (state.field[z]) state.field[z].attackedThisTurn = false;
    }

    const drawn = refillHandUpToMax();
    const summaryPrefix = enemySummary ? `${enemySummary}. ` : "";
    setEvent(
      "turn",
      `Início do turno de ${profiles.account.name}. ${drawn > 0 ? `Comprou ${drawn} carta(s).` : "A mão já estava completa."}`,
      "player"
    );
    return true;
  }

  // Avança exatamente 1 turno (seja do jogador para o oponente ou do oponente para o jogador)
  async function stepTurn() {
    if (state.duelEnded) return false;

    if (state.activeSide === "player") {
      state.turn += 1;
      state.activeSide = "enemy";
      resetTurnFlags();

      for (const z of ENEMY_MON_ZONES) {
        if (state.field[z]) state.field[z].attackedThisTurn = false;
      }

      applyFlameSwordsmanBurn();
      if (state.duelEnded) return true;
      const enemySummary = await runSimpleEnemyTurn(state.turn);
      if (state.duelEnded) return true;

      return endEnemyTurn(enemySummary);
    }

    return endEnemyTurn();
  }

  async function endTurn(force = false) {
    if (state.duelEnded) return false;
    if (!force &&
      state.activeSide === "player" &&
      state.hand.length > 0 &&
      !state.playedCardThisTurn &&
      hasAnyLegalHandPlay()
    ) {
      setEvent("warn", "Você precisa jogar 1 carta da mão no campo antes de encerrar o turno.");
      return false;
    }

    return await stepTurn();
  }

  function surrender() {
    if (state.duelEnded) return false;
    state.duelEnded = true;
    state.winner = "opponent";
    state.playerLp = 0;
    setEvent("surrender", "Você se rendeu! Retornando ao Home...");
    return true;
  }

  function initDuel() {
    refreshProfiles();
    state.field = {};
    state.activeTerrainId = toFiniteNumber(profiles.opponent.terrainId) ?? null;
    state.enemyAttackLockTurns = 0;
    state.hand = [];
    state.playerGy = [];
    state.enemyGy = [];
    state.enemyHandCards = [];
    state.enemyHandDisplayCount = 0;
    state.enemyDeckDisplayBonus = 0;
    state.enemyDrawPile = [...state.configuredEnemyDeck].sort(() => Math.random() - 0.5);
    state.npcDiagnostics = [];
    const opponentKey = String(profiles.opponent.name || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
    const isHeishin = opponentKey.includes("heishin");
    if (isHeishin) {
      // Garante um equipamento ofensivo na mão inicial do Heishin.
      // Usa o mesmo resolvedor da IA, que possui fallback para Megamorph e Bright Castle
      // caso effects.json ainda não tenha sido aplicado quando o duelo é inicializado.
      const guaranteedEquipIndex = state.enemyDrawPile.findIndex(card =>
        getCardKind(card) === "EQUIP" && getEnemyEquipmentBoost(card) !== null
      );
      if (guaranteedEquipIndex >= 0) {
        const [guaranteedEquip] = state.enemyDrawPile.splice(guaranteedEquipIndex, 1);
        state.enemyHandCards.push(guaranteedEquip);
      }
    }
    const openingHandLimit = isHeishin ? HEISHIN_HAND_SIZE : MAX_HAND_SIZE;
    state.enemyDeckDisplayBonus = 0;
    while (state.enemyHandCards.length < openingHandLimit && state.enemyDrawPile.length > 0) {
      state.enemyHandCards.push(state.enemyDrawPile.pop());
    }
    updateEnemyHandDisplay();
    updateEnemyDeckDisplay();
    const openingDiagnostic = {
      phase: "initial",
      opponent: profiles.opponent.name,
      configuredDeck: state.configuredEnemyDeck.length,
      drawPile: state.enemyDrawPile.length,
      hand: state.enemyHandCards.length,
      handLimit: openingHandLimit,
      isHeishin,
      handTypes: state.enemyHandCards.reduce((acc, card) => {
        const kind = getCardKind(card);
        acc[kind] = (acc[kind] || 0) + 1;
        return acc;
      }, {})
    };
    state.npcDiagnostics.push(openingDiagnostic);
    console.info("[Rare Hunter][NPC AI] Mão inicial:", openingDiagnostic);
    state.selectedHand = null;
    state.pendingPlacement = null;
    finishFusionMode();
    state.selectedAttackerZone = null;
    state.playedCardThisTurn = false;
    state.monsterPlayedThisTurn = false;
    state.magicPlayedThisTurn = false;
    state.turn = 1;
    state.activeSide = "player";
    state.duelEnded = false;
    state.winner = null;
    state.lpFeedback = null;
    state.animFeedback = null;
    state.playerLp = state.playerMaxLp;
    state.enemyLp = state.enemyMaxLp;

    const pool = state.cards.length ? state.cards : FALLBACK_CARDS;
    state.deck = [...pool].sort(() => Math.random() - 0.5);
    refillHandUpToMax();

    setEvent("init", "Turno 1 (Jogador): jogue 1 carta da mão para poder passar o turno.");
  }

  global.DuelEngine = {
    MAX_HAND_SIZE,
    HEISHIN_HAND_SIZE,
    MAX_FUSION_CARDS,
    state,
    profiles,
    getCardKind,
    getCardAtk,
    getCardDef,
    chooseGuardianStar,
    getEquipmentCompatibility,
    setCardEffects,
    isSupportedEquipment,
    resolveFusionSelection,
    resolveSummonEffects: resolveBossSummon,
    refreshProfiles,
    setCards,
    setFusionRules,
    setEnemyDeck,
    applyLpChange,
    initDuel,
    drawCard,
    refillHandUpToMax,
    selectHandCard,
    toggleFusionCard,
    startOrToggleFusion,
    finishFusionMode,
    rejectInvalidFusion,
    clearAttackSelection,
    preparePlacement,
    placeCard,
    setMonsterPosition,
    toggleMonsterPosition,
    activateSetMagic,
    equipSetCard,
    executeDirectAttack,
    selectAttacker,
    attack,
    stepTurn,
    endEnemyTurn,
    endTurn,
    surrender
  };
})(window);