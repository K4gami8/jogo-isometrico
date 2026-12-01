const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./combat.js');
const M = require('./movement.js');

test('atributos calculam velocidade, danos, vida e mana pelas regras', () => {
  assert.deepEqual(C.derived({ agility: 7, strength: 2, vitality: 9, intelligence: 4, wisdom: 3 }), { speed: 7, physical: 6, maxHp: 90, magic: 12, maxMana: 30 });
  assert.equal(M.MAP_SIZE, 24);
  assert.deepEqual(M.createPlayer(), { x: 12, y: 12 });
  assert.equal(C.dangerous(12, 12), false);
});
test('jogador mais rápido começa; ataque por ação e retaliação por rodada', () => {
  const hero = C.createHero(), enemy = C.createGoblin(() => 0);
  const battle = C.startBattle(hero, enemy);
  assert.equal(battle.heroFirst, true);
  assert.equal(hero.hp, 120);
  C.act(battle, 'basic');
  assert.equal(enemy.hp, 45);
  assert.equal(hero.hp, 108);
  assert.equal(battle.round, 2);
});
test('goblin mais rápido ataca primeiro e a ordem se repete nas rodadas', () => {
  const hero = C.createHero(), battle = C.startBattle(hero, C.createGoblin(() => .99));
  assert.equal(battle.heroFirst, false);
  assert.equal(hero.hp, 108);
  C.act(battle, 'basic');
  assert.equal(hero.hp, 96);
  assert.equal(battle.enemy.hp, 45);
  assert.equal(battle.round, 2);
});
test('empate de velocidade favorece o jogador', () => {
  const hero = C.createHero(), enemy = C.createGoblin();
  enemy.stats.agility = hero.stats.agility;
  assert.equal(C.startBattle(hero, enemy).heroFirst, true);
  assert.equal(hero.hp, 120);
});
test('habilidade consome mana; mana insuficiente não gasta turno nem causa dano', () => {
  const hero = C.createHero(), battle = C.startBattle(hero, C.createGoblin(() => 0));
  C.act(battle, 'skill');
  assert.equal(hero.mana, 50);
  assert.equal(battle.enemy.hp, 36);
  hero.mana = 9;
  const before = JSON.stringify(battle);
  assert.equal(C.act(battle, 'skill'), false);
  assert.equal(JSON.stringify(battle), before);
});
test('golpe fatal impede retaliação e ações após vitória', () => {
  const hero = C.createHero(), enemy = C.createGoblin(() => 0);
  enemy.hp = 15;
  const battle = C.startBattle(hero, enemy);
  C.act(battle, 'basic');
  assert.equal(battle.status, 'victory');
  assert.equal(hero.hp, 120);
  assert.equal(enemy.hp, 0);
  assert.equal(C.act(battle, 'skill'), false);
  assert.equal(hero.mana, 60);
});
test('derrota antes da ação do jogador e recuperação integral', () => {
  const hero = C.createHero(); hero.hp = 5; hero.mana = 0;
  const battle = C.startBattle(hero, C.createGoblin(() => .99));
  assert.equal(battle.status, 'defeat');
  assert.equal(hero.hp, 0);
  assert.equal(C.act(battle, 'basic'), false);
  C.recover(hero);
  assert.equal(hero.hp, 120); assert.equal(hero.mana, 60);
});
test('encontros dependem da distância percorrida em zona vermelha', () => {
  const tracker = C.encounterTracker(); let rolls = 0;
  const random = () => { rolls++; return 0; };
  assert.equal(C.checkEncounter(tracker, {x:12,y:12}, {x:13,y:12}, random), false);
  assert.equal(C.checkEncounter(tracker, {x:4,y:4}, {x:4,y:4}, random), false);
  assert.equal(rolls, 0);
  assert.equal(C.checkEncounter(tracker, {x:4,y:4}, {x:4.5,y:4}, random), false);
  assert.equal(C.checkEncounter(tracker, {x:4.5,y:4}, {x:5,y:4}, random), true);
  assert.equal(rolls, 1);
  tracker.grace = 3;
  assert.equal(C.checkEncounter(tracker, {x:4,y:4}, {x:6,y:4}, random), false);
  assert.equal(rolls, 1);
});
test('chance é aplicada por unidade, com a mesma frequência em diferentes FPS', () => {
  for (const fps of [30, 60, 144]) {
    const tracker = C.encounterTracker(); let rolls = 0;
    for (let i = 0; i < fps; i++) C.checkEncounter(tracker, {x:4+i*2.5/fps,y:4}, {x:4+(i+1)*2.5/fps,y:4}, () => { rolls++; return 1; });
    assert.equal(rolls, 2);
  }
});
