const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./combat.js'), M = require('./movement.js');
function party(formation = 'front') {
  const hero = C.createHero(), helper = C.createHelper(hero), enemies = C.createEnemies(() => 0);
  return { hero, helper, enemies, battle: C.startBattle(hero, enemies, {helper, formation}) };
}
test('atributos calculam os cinco resultados e ajudante tem cópia independente', () => {
  const hero = C.createHero(), helper = C.createHelper(hero);
  assert.deepEqual(C.derived(hero.stats), {speed:6, physical:15, magic:24, maxHp:120, maxMana:60});
  assert.deepEqual(hero.stats, helper.stats); assert.notEqual(hero.stats, helper.stats);
  C.changeStat(hero, 'strength', 1); assert.equal(helper.stats.strength, 5);
});
test('edição de atributos aplica limites e conserva dano recebido ao alterar máximos', () => {
  const hero = C.createHero(); hero.hp = 100; hero.mana = 40;
  C.changeStat(hero, 'vitality', 1); assert.equal(hero.hp, 110); assert.equal(C.derived(hero.stats).maxHp, 130);
  C.changeStat(hero, 'wisdom', -1); assert.equal(hero.mana, 30); assert.equal(C.derived(hero.stats).maxMana, 50);
  hero.stats.strength = 1; assert.equal(C.changeStat(hero, 'strength', -1), false);
  hero.stats.strength = 99; assert.equal(C.changeStat(hero, 'strength', 1), false);
  assert.equal(C.changeStat(hero, 'unknown', 1), false);
  hero.hp = 0; C.changeStat(hero, 'vitality', 1); assert.equal(hero.hp, 0);
});
test('inimigos mais rápidos não atacam ao entrar nem antes de todas as escolhas', () => {
  const hero = C.createHero(), helper = C.createHelper(hero), enemies = C.createEnemies(() => .99);
  const battle = C.startBattle(hero, enemies, {helper, formation:'front'});
  assert.equal(hero.hp, 120); assert.equal(helper.hp, 120); assert.equal(battle.events.length, 0);
  assert.equal(C.currentUnit(battle).id, 'hero');
  C.act(battle, 'physical');
  assert.equal(C.currentUnit(battle).id, 'helper'); assert.equal(helper.hp, 120);
  assert.equal(enemies[0].hp, 60); assert.equal(hero.mana, 60);
  C.act(battle, 'basic');
  assert.equal(battle.events[0].actor, 'enemy'); assert.equal(battle.round, 2);
  assert.equal(helper.hp, 96); assert.equal(hero.hp, 120); assert.equal(hero.mana, 52);
});
test('cada aliado escolhe uma ação e a rodada obedece Agilidade', () => {
  const {hero,helper,battle} = party();
  C.act(battle,'basic'); C.act(battle,'physical');
  assert.deepEqual(battle.events.map(e=>e.actor), ['hero','helper','enemy-back','enemy']);
  assert.equal(battle.enemy.hp, 21); assert.equal(helper.hp, 96); assert.equal(hero.hp,120);
});
test('habilidades físicas e mágicas são distintas e disponíveis para ambos', () => {
  const hero = C.createHero(), helper = C.createHelper(hero);
  for(const unit of [hero,helper]) { const actions=C.skills(unit); assert.equal(actions.length,3); assert.equal(actions[1].magic,false); assert.equal(actions[1].damage,24); assert.equal(actions[1].cost,8); assert.equal(actions[2].magic,true); }
  assert.equal(C.skills(helper)[2].damage,30); assert.equal(C.skills(helper)[2].cost,12);
});
test('mana insuficiente e alvo protegido não consomem ação nem recursos', () => {
  const {hero,battle}=party(); hero.mana=7;
  const before=JSON.stringify(battle);
  assert.equal(C.act(battle,'physical'),false);
  assert.equal(C.act(battle,'basic','enemy-back'),false);
  assert.equal(JSON.stringify(battle),before);
});
test('ajudante na frente impede qualquer ataque ao personagem', () => {
  const {hero,helper,battle}=party('front');
  const enemy=battle.enemy;
  assert.deepEqual(C.legalTargets(battle,enemy).map(u=>u.id),['helper']);
  assert.equal(C.isProtected(battle,hero),true);
  helper.hp=0;
  assert.deepEqual(C.legalTargets(battle,enemy).map(u=>u.id),['hero']);
});
test('ajudante atrás é protegido pelo personagem', () => {
  const {hero,helper,battle}=party('back');
  assert.equal(C.isProtected(battle,helper),true);
  C.act(battle,'basic'); C.act(battle,'basic');
  assert.equal(hero.hp,96); assert.equal(helper.hp,120);
});
test('monstro da frente deve cair antes de atingir o de trás, inclusive com magia', () => {
  const {battle,enemies}=party();
  assert.equal(C.act(battle,'skill','enemy-back'),false);
  enemies[0].hp=15;
  C.act(battle,'basic','enemy'); C.act(battle,'skill','enemy');
  assert.equal(enemies[0].hp,0); assert.equal(enemies[1].hp,20);
  assert.equal(C.isProtected(battle,enemies[1]),false);
  assert.equal(battle.events[1].target,'enemy-back');
});
test('morte antes do turno cancela a ação e não consome a mana planejada', () => {
  const {helper,battle,enemies}=party(); helper.hp=1; enemies[0].stats.agility=10;
  // Reinicia para recalcular iniciativa com monstro mais rápido.
  const b=C.startBattle(battle.hero,enemies,{helper,formation:'front'});
  C.act(b,'basic'); C.act(b,'skill');
  assert.equal(helper.hp,0); assert.equal(helper.mana,60);
  assert.equal(b.events.some(e=>e.actor==='helper'),false);
  assert.equal(b.status,'active');
});
test('vitória interrompe ações restantes e derrota exige a queda de todo o grupo', () => {
  const hero=C.createHero(), helper=C.createHelper(hero), enemy=C.createGoblin(()=>0);
  enemy.hp=15; const b=C.startBattle(hero,enemy,{helper,formation:'front'});
  C.act(b,'basic'); C.act(b,'skill');
  assert.equal(b.status,'victory'); assert.equal(helper.mana,60); assert.equal(helper.hp,120);
  assert.equal(C.act(b,'basic'),false);
  const p=party(); p.hero.hp=1; p.helper.hp=1;
  C.act(p.battle,'basic'); C.act(p.battle,'basic');
  assert.equal(p.battle.status,'defeat');
  C.recover(p.hero); C.recover(p.helper); assert.equal(p.hero.hp,120); assert.equal(p.helper.hp,120);
});
test('sem ajudante a primeira confirmação inicia a rodada, sem ataque antecipado', () => {
  const hero=C.createHero(), enemy=C.createGoblin(()=>.99), b=C.startBattle(hero,enemy);
  assert.equal(hero.hp,120); C.act(b,'basic'); assert.equal(hero.hp,108);
  assert.deepEqual(b.events.map(e=>e.actor),['enemy','hero']);
});
test('caminhada e encontros continuam baseados na distância, sem rolagem ao ficar parado', () => {
  assert.equal(M.MAP_SIZE,24); assert.deepEqual(M.createPlayer(),{x:12,y:12});
  const tracker=C.encounterTracker(); let rolls=0; const rng=()=>{rolls++;return 0;};
  assert.equal(C.checkEncounter(tracker,{x:4,y:4},{x:4,y:4},rng),false);
  assert.equal(C.checkEncounter(tracker,{x:12,y:12},{x:13,y:12},rng),false);
  assert.equal(rolls,0); assert.equal(C.checkEncounter(tracker,{x:4,y:4},{x:5,y:4},rng),true);
  tracker.grace=3; assert.equal(C.checkEncounter(tracker,{x:4,y:4},{x:6,y:4},rng),false);
});
test('trajeto de ataque chega ao contato no impacto e retorna à origem', () => {
  const from={x:700,y:500},to={x:250,y:300};
  assert.deepEqual(M.attackPosition(from,to,0),from);
  assert.deepEqual(M.attackPosition(from,to,1),from);
  const impact=M.attackPosition(from,to,.53);
  assert.ok(Math.abs(Math.hypot(impact.x-to.x,impact.y-to.y)-28)<1e-8);
});
test('nível aumenta dano em 15% da base por nível e respeita limite 10', () => {
  const hero=C.createHero();
  assert.equal(C.upgradeSkill(hero,'physical'),true);
  assert.equal(C.skills(hero)[1].level,2);assert.equal(C.skills(hero)[1].damage,28);
  assert.equal(C.skills(hero)[1].cost,8);
  for(let i=0;i<20;i++)C.upgradeSkill(hero,'physical');
  assert.equal(C.skills(hero)[1].level,10);assert.equal(C.upgradeSkill(hero,'physical'),false);
  assert.equal(C.upgradeSkill(hero,'invalid'),false);
});
test('gemas permanentes aplicam dano, área e repetição sem reduzir o custo de mana', () => {
  const hero=C.createHero();
  C.setGem(hero,'physical','ruby');assert.equal(C.skills(hero)[1].damage,36);
  C.setGem(hero,'physical','sapphire');assert.equal(C.skills(hero)[1].damage,24);assert.equal(C.skills(hero)[1].cost,8);
  C.setGem(hero,'skill','emerald');assert.equal(C.skills(hero)[2].damage,24);assert.equal(C.skills(hero)[2].cost,10);
  C.setGem(hero,'physical','none');assert.equal(C.skills(hero)[1].cost,8);
  assert.equal(C.setGem(hero,'physical','invalid'),false);
  C.setGem(hero,'basic','sapphire');assert.equal(C.skills(hero)[0].cost,0);
});
test('níveis e gemas são independentes entre personagens e usados na rodada real', () => {
  const {hero,helper,battle,enemies}=party();
  C.upgradeSkill(hero,'physical');C.setGem(hero,'physical','ruby');
  assert.equal(C.skills(helper)[1].level,1);assert.equal(C.skills(helper)[1].gem,'none');
  const expected=C.skills(hero)[1].damage;
  C.act(battle,'physical');C.act(battle,'basic');
  assert.equal(battle.events[0].damage,expected);assert.equal(enemies[0].hp,60-expected-15);
});

test('modern encounters contain at most ten enemies in five lanes and two ranks',()=>{
 const foes=C.createEnemies(()=>0,20,true);assert.equal(foes.length,10);assert.deepEqual(foes.map(e=>e.lane),[0,1,2,3,4,0,1,2,3,4]);assert.deepEqual(foes.map(e=>e.rank),[0,0,0,0,0,1,1,1,1,1]);assert.equal(C.createEnemies(()=>0,1,true).length,1);
 const battle=C.startBattle(C.createHero(),foes);assert.equal(C.isProtected(battle,foes[1]),false);assert.equal(C.isProtected(battle,foes[5]),true);foes[0].hp=0;assert.equal(C.isProtected(battle,foes[5]),false);assert.equal(C.isProtected(battle,foes[6]),true);
});
test('sapphire hits exactly one legal lateral target and never bypasses a guarded lane',()=>{
 const hero=C.createHero(),foes=C.createEnemies(()=>0,10,true);hero.stats.agility=99;C.setGem(hero,'physical','sapphire');const battle=C.startBattle(hero,foes);C.act(battle,'physical',foes[2].id);const hits=battle.events.filter(e=>e.actor==='hero');assert.equal(hits.length,2);assert.deepEqual(hits.map(e=>e.target),[foes[2].id,foes[1].id]);assert.equal(hits[1].splash,true);assert.equal(foes[7].hp,60);assert.equal(hero.mana,52);
});
test('emerald repeats at half damage, ruby boosts by fifty percent and runes remain equipped',()=>{
 const hero=C.createHero(),foes=C.createEnemies(()=>0,3,true);hero.stats.agility=99;C.setGem(hero,'physical','ruby',0);C.setGem(hero,'physical','emerald',1);const battle=C.startBattle(hero,foes),before=JSON.stringify(hero.skillbook);C.act(battle,'physical',foes[0].id);const hits=battle.events.filter(e=>e.actor==='hero');assert.deepEqual(hits.map(e=>e.damage),[36,18]);assert.equal(hits[1].echo,true);assert.equal(hero.mana,52);assert.equal(JSON.stringify(hero.skillbook),before);
});
test('sapphire and emerald combine while spending mana only once',()=>{
 const hero=C.createHero(),foes=C.createEnemies(()=>0,5,true);hero.stats.agility=99;C.setGem(hero,'physical','sapphire',0);C.setGem(hero,'physical','emerald',1);const battle=C.startBattle(hero,foes);C.act(battle,'physical',foes[2].id);const hits=battle.events.filter(e=>e.actor==='hero');assert.deepEqual(hits.map(e=>e.damage),[24,24,12,12]);assert.equal(hero.mana,52);
});

test('all different rune pairs combine in either socket order and same runes are rejected',()=>{
 for(const [a,b]of [['ruby','sapphire'],['ruby','emerald'],['sapphire','emerald']])for(const pair of [[a,b],[b,a]]){
  const hero=C.createHero(),foes=C.createEnemies(()=>0,5,true);hero.stats.agility=99;
  C.setGem(hero,'physical',pair[0],0);assert.equal(C.setGem(hero,'physical',pair[0],1),false);assert.equal(C.setGem(hero,'physical',pair[1],1),true);
  const battle=C.startBattle(hero,foes);C.act(battle,'physical',foes[2].id);const hits=battle.events.filter(e=>e.actor==='hero');
  assert.deepEqual(hits.map(e=>e.damage),pair.includes('ruby')?(pair.includes('emerald')?[36,18]:[36,36]):[24,24,12,12]);assert.equal(hero.mana,52);
 }
});
