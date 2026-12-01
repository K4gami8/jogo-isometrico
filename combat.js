/* Regras de combate e encontros, sem dependência da interface. */
(function (root) {
  'use strict';
  const ZONES = [
    { x: 3, y: 3, width: 6, height: 6 },
    { x: 15, y: 4, width: 6, height: 6 },
    { x: 7, y: 17, width: 10, height: 5 }
  ];
  const ENCOUNTER_CHANCE = 0.22;
  const SKILL_COST = 10;
  function derived(stats) {
    return { speed: stats.agility, physical: stats.strength * 3, maxHp: stats.vitality * 10, magic: stats.intelligence * 3, maxMana: stats.wisdom * 10 };
  }
  function createHero() {
    const stats = { agility: 6, strength: 5, vitality: 12, intelligence: 8, wisdom: 6 };
    const values = derived(stats);
    return { name: 'Aventureiro', stats, hp: values.maxHp, mana: values.maxMana };
  }
  function createGoblin(random = Math.random) {
    return { name: 'Goblin', stats: { agility: 4 + Math.floor(random() * 5), strength: 4, vitality: 6, intelligence: 0, wisdom: 0 }, hp: 60, mana: 0 };
  }
  function dangerous(x, y) { return ZONES.some(zone => x >= zone.x && x < zone.x + zone.width && y >= zone.y && y < zone.y + zone.height); }
  function encounterTracker() { return { distance: 0, grace: 0 }; }
  function checkEncounter(tracker, from, to, random = Math.random) {
    let distance = Math.hypot(to.x - from.x, to.y - from.y);
    const protectedDistance = Math.min(tracker.grace, distance);
    tracker.grace -= protectedDistance;
    distance -= protectedDistance;
    if (!dangerous((from.x + to.x) / 2, (from.y + to.y) / 2)) { tracker.distance = 0; return false; }
    tracker.distance += distance;
    while (tracker.distance >= 1) {
      tracker.distance -= 1;
      if (random() < ENCOUNTER_CHANCE) { tracker.distance = 0; return true; }
    }
    return false;
  }
  function addLog(battle, message) { battle.log.push(message); battle.log = battle.log.slice(-8); }
  function endIfNeeded(battle) {
    if (battle.enemy.hp <= 0) { battle.status = 'victory'; addLog(battle, 'Vitória! O goblin foi derrotado.'); }
    else if (battle.hero.hp <= 0) { battle.status = 'defeat'; addLog(battle, 'Você caiu. Retorne ao centro para se recuperar.'); }
    return battle.status !== 'active';
  }
  function enemyAttack(battle) {
    const damage = derived(battle.enemy.stats).physical;
    battle.hero.hp = Math.max(0, battle.hero.hp - damage);
    battle.events.push({ actor: 'enemy', action: 'basic', damage });
    addLog(battle, `Goblin atacou: ${damage} de dano físico.`);
    endIfNeeded(battle);
  }
  function beginRound(battle) {
    addLog(battle, `Rodada ${battle.round} · ${battle.heroFirst ? 'Você age primeiro' : 'Goblin age primeiro'}.`);
    if (!battle.heroFirst) enemyAttack(battle);
  }
  function startBattle(hero, enemy = createGoblin()) {
    const battle = { hero, enemy, heroFirst: derived(hero.stats).speed >= derived(enemy.stats).speed, round: 1, status: 'active', log: [], events: [] };
    beginRound(battle);
    return battle;
  }
  function act(battle, action) {
    if (battle.status !== 'active' || !['basic', 'skill'].includes(action)) return false;
    if (action === 'skill' && battle.hero.mana < SKILL_COST) return false;
    const values = derived(battle.hero.stats);
    const damage = action === 'skill' ? values.magic : values.physical;
    if (action === 'skill') battle.hero.mana -= SKILL_COST;
    battle.enemy.hp = Math.max(0, battle.enemy.hp - damage);
    battle.events.push({ actor: 'hero', action, damage });
    addLog(battle, `${action === 'skill' ? 'Faísca arcana' : 'Ataque básico'}: ${damage} de dano ${action === 'skill' ? 'mágico' : 'físico'}.`);
    if (endIfNeeded(battle)) return true;
    if (battle.heroFirst) enemyAttack(battle);
    if (battle.status === 'active') { battle.round++; beginRound(battle); }
    return true;
  }
  function recover(hero) { const values = derived(hero.stats); hero.hp = values.maxHp; hero.mana = values.maxMana; }
  const api = { ZONES, ENCOUNTER_CHANCE, SKILL_COST, derived, createHero, createGoblin, dangerous, encounterTracker, checkEncounter, startBattle, act, recover };
  root.IsoCombat = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
