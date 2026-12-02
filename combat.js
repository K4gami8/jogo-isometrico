/* Regras de atributos, formação e turnos independentes da interface. */
(function (root) {
  'use strict';
  const ZONES = [{ x: 3, y: 3, width: 6, height: 6 }, { x: 15, y: 4, width: 6, height: 6 }, { x: 7, y: 17, width: 10, height: 5 }];
  const ENCOUNTER_CHANCE = .22, SKILL_COST = 10;
  const STAT_KEYS = ['agility', 'strength', 'vitality', 'intelligence', 'wisdom', 'dexterity', 'endurance'];
  const MAX_SKILL_LEVEL = 10;
  const GEMS = {
    none: { name: 'Sem gema', damage: 1, cost: 1 },
    ruby: { name: 'Rubi · +50% dano', damage: 1.5, cost: 1 },
    sapphire: { name: 'Safira · +1 alvo lateral', damage: 1, cost: 1 },
    emerald: { name: 'Esmeralda · Repete com 50% do dano', damage: 1, cost: 1 }
  };
  function skillBook(unit) {
    if (!unit.skillbook) unit.skillbook = Object.fromEntries(['basic', 'physical', 'skill'].map(id => [id, { level: 1, gem: 'none',gem2:'none' }]));
    return unit.skillbook;
  }
  function upgradeSkill(unit, id) {
    const entry = skillBook(unit)[id];
    if (!entry || entry.level >= MAX_SKILL_LEVEL) return false;
    entry.level++; return true;
  }
  function setGem(unit, id, gem,slot=0) {
    const entry = skillBook(unit)[id];
    if (!entry || !Object.hasOwn(GEMS, gem)||![0,1].includes(slot)) return false;
    if(gem!=='none'&&entry[slot===0?'gem2':'gem']===gem)return false;
    entry[slot===0?'gem':'gem2'] = gem; return true;
  }
  function subattributes(stats,config=root.MCServerConfig?.state){
    const c=config||{},n=(k,f)=>c[k]??f,s=stats.strength||0,d=stats.dexterity||0,i=stats.intelligence||0,v=stats.vitality||0,e=stats.endurance||0,p=stats.wisdom||0,base=n('baseAccuracy',95);
    return{meleeAccuracy:Math.min(100,base+s*n('accuracyPerStrength',.25)),meleeCrit:Math.min(60,s*n('meleeCritPerStrength',.2)),penetration:Math.min(75,s*n('penetrationPerStrength',.15)),rangedDamage:d*n('rangedDamagePerDexterity',3),rangedAccuracy:Math.min(100,base+d*n('rangedAccuracyPerDexterity',.3)),rangedCrit:Math.min(60,d*n('rangedCritPerDexterity',.25)),rangedCritDamage:n('criticalMultiplier',150)+d*n('rangedCritDamagePerDexterity',.5),magicAccuracy:Math.min(100,base+i*n('magicAccuracyPerIntelligence',.25)),magicCrit:Math.min(60,i*n('magicCritPerIntelligence',.2)),technicalDamage:i*n('technicalDamagePerIntelligence',1),defense:v*n('defensePerVitality',1),reduction:Math.min(75,e*n('reductionPerEndurance',.5)),manaRegen:p*n('manaRegenPerSpirit',.25),castSpeed:Math.min(75,p*n('castSpeedPerSpirit',.5)),manaSaving:Math.min(60,p*n('manaSavingPerSpirit',.3))};
  }
  function derived(stats) {const c=root.MCServerConfig?.state;return {speed:stats.agility,physical:Math.round(stats.strength*(c?.physicalPerStrength??3)),maxHp:Math.max(1,Math.round(stats.vitality*(c?.hpPerVitality??10))),magic:Math.round(stats.intelligence*(c?.magicPerIntelligence??3)),maxMana:Math.round(stats.wisdom*(c?.manaPerSpirit??10))};}
  function createHero() {
    const unit = { id: 'hero', name: 'Aventureiro', stats: { agility: 6, strength: 5, vitality: 12, intelligence: 8, wisdom: 6,dexterity:5,endurance:5 }, hp: 120, mana: 60, quickCast: true };
    skillBook(unit); return unit;
  }
  function createHelper(hero = createHero()) {
    const stats = { ...hero.stats }, values = derived(stats);
    const unit = { id: 'helper', name: 'Ajudante', stats, hp: values.maxHp, mana: values.maxMana, quickCast: true };
    skillBook(unit); return unit;
  }
  function createGoblin(random = Math.random) {
    return { id: 'enemy', name: 'Goblin guarda', stats: { agility: 4 + Math.floor(random() * 5), strength: 4, vitality: 6, intelligence: 0, wisdom: 0 }, hp: 60, mana: 0 };
  }
  function createEnemies(random = Math.random,count=2,grid=false) {
    if(grid){const n=Math.max(1,Math.min(10,(Number.isFinite(Number(count))?Math.floor(Number(count)):2)));return Array.from({length:n},(_,i)=>({...createGoblin(random),id:i===0?'enemy':i===1?'enemy-back':'enemy-'+i,name:'Cogumelo '+(i+1),lane:i%5,rank:Math.floor(i/5)}));}
    const front = createGoblin(random), back = createGoblin(random);
    back.id = 'enemy-back'; back.name = 'Goblin batedor'; back.stats.agility = 5; back.stats.vitality = 5; back.hp = 50;
    return [front, back];
  }
  function changeStat(unit, key, delta) {
    if (!STAT_KEYS.includes(key) || ![-1, 1].includes(delta)) return false;
    const old = derived(unit.stats), next = unit.stats[key] + delta;
    if (next < 1 || next > 99) return false;
    unit.stats[key] = next;
    const values = derived(unit.stats);
    unit.hp = unit.hp > 0 ? Math.max(1, Math.min(values.maxHp, unit.hp + values.maxHp - old.maxHp)) : 0;
    unit.mana = Math.max(0, Math.min(values.maxMana, unit.mana + values.maxMana - old.maxMana));
    return true;
  }
  function skills(unit) {
    const base = [
      { id: 'basic', name: 'Ataque básico', cost: 0, damage: derived(unit.stats).physical, magic: false },
      { id: 'physical', name: unit.id === 'helper' ? 'Golpe guardião' : 'Golpe poderoso', cost: 8, damage: Math.ceil(derived(unit.stats).physical * 1.6), magic: false },
      { id: 'skill', name: unit.id === 'helper' ? 'Pulso arcano' : 'Faísca arcana', cost: unit.id === 'helper' ? 12 : 10, damage: Math.ceil(derived(unit.stats).magic * (unit.id === 'helper' ? 1.25 : 1)), magic: true }
    ];
    const book = unit.side === 'enemy' || unit.id.startsWith('enemy') ? null : skillBook(unit);
    return base.map(skill => {
      const entry = book?.[skill.id] || { level: 1, gem: 'none' }, gem = GEMS[entry.gem]||GEMS.none,gem2=GEMS[entry.gem2]||GEMS.none,saving=root.MCServerConfig?.state.advancedCombat?1-subattributes(unit.stats).manaSaving/100:1;
      return { ...skill, baseDamage: skill.damage, baseCost: skill.cost, level: entry.level, gem: entry.gem,gem2:entry.gem2||'none',repeat:[entry.gem,entry.gem2].includes('emerald'),splash:[entry.gem,entry.gem2].includes('sapphire'),
        damage: Math.ceil(skill.damage * (1 + .15 * (entry.level - 1)) * gem.damage*gem2.damage), cost: Math.ceil(skill.cost * gem.cost*gem2.cost*saving) };
    });
  }
  function dangerous(x, y) { return ZONES.some(z => x >= z.x && x < z.x + z.width && y >= z.y && y < z.y + z.height); }
  function encounterTracker() { return { distance: 0, grace: 0 }; }
  function checkEncounter(tracker, from, to, random = Math.random) {
    let distance = Math.hypot(to.x - from.x, to.y - from.y);
    const protection = Math.min(tracker.grace, distance); tracker.grace -= protection; distance -= protection;
    if (!dangerous((from.x + to.x) / 2, (from.y + to.y) / 2)) { tracker.distance = 0; return false; }
    tracker.distance += distance;
    while (tracker.distance >= 1) { tracker.distance--; if (random() < ENCOUNTER_CHANCE) { tracker.distance = 0; return true; } }
    return false;
  }
  function addLog(battle, message) { battle.log.push(message); battle.log = battle.log.slice(-10); }
  function isProtected(battle, unit) {
    return unit.hp > 0 && battle.units.some(other => other.side === unit.side && other.hp > 0 && other.rank < unit.rank && (unit.side!=='enemy'||!Number.isInteger(unit.lane)||other.lane===unit.lane));
  }
  function legalTargets(battle, actor) { return battle.units.filter(unit => unit.side !== actor.side && unit.hp > 0 && !isProtected(battle, unit)); }
  function endIfNeeded(battle) {
    if (!battle.units.some(unit => unit.side === 'enemy' && unit.hp > 0)) { battle.status = 'victory'; addLog(battle, 'Vitória! Os goblins foram derrotados.'); }
    else if (!battle.units.some(unit => unit.side === 'ally' && unit.hp > 0)) { battle.status = 'defeat'; addLog(battle, 'Seu grupo caiu. Retorne ao centro.'); }
    return battle.status !== 'active';
  }
  function makeOrder(battle) {
    battle.order = battle.units.filter(unit => unit.hp > 0).sort((a, b) => derived(b.stats).speed - derived(a.stats).speed || (a.side === b.side ? battle.units.indexOf(a) - battle.units.indexOf(b) : a.side === 'ally' ? -1 : 1)).map(unit => unit.id);
    battle.plans = {};
    battle.planningOrder = battle.units.filter(unit => unit.side === 'ally' && unit.hp > 0).map(unit => unit.id);
    addLog(battle, 'Rodada ' + battle.round + ' · ' + battle.order.map(id => battle.units.find(unit => unit.id === id).name).join(' → '));
  }
  function currentUnit(battle) { return battle.units.find(unit => unit.id === battle.planningOrder.find(id => !battle.plans[id])); }
  function hit(battle, actor, target, action) {

    let damage=action.damage,critical=false,miss=false;const cfg=root.MCServerConfig?.state;
    if(cfg?.advancedCombat){const a=subattributes(actor.stats),t=subattributes(target.stats),ranged=actor.combatStyle==='ranged'&&!action.magic,accuracy=action.magic?a.magicAccuracy:ranged?a.rangedAccuracy:a.meleeAccuracy,random=battle.random||Math.random;
      miss=random()*100>=accuracy;critical=!miss&&random()*100<(action.magic?a.magicCrit:ranged?a.rangedCrit:a.meleeCrit);
      const defense=action.magic?0:t.defense/(100+t.defense)*100,reduction=Math.max(0,Math.min(85,t.reduction+defense-(action.magic?0:a.penetration)));
      damage=miss?0:Math.max(action.damage>0?1:0,Math.round(damage*(1-reduction/100)*(critical?(ranged?a.rangedCritDamage:cfg.criticalMultiplier)/100:1)));
    }
    target.hp = Math.max(0, target.hp - damage);
    battle.events.push({ actor: actor.id, target: target.id, action: action.id, name: action.name, damage,critical,miss,echo:Boolean(action.echo),splash:Boolean(action.splashHit), magic: action.magic });
    addLog(battle, actor.name + ' → ' + target.name + ': ' + action.name + ', ' + damage + ' de dano.'+(miss?' Errou.':critical?' Crítico!':''));
    if (target.hp === 0) addLog(battle, target.name + ' caiu. A posição atrás está exposta.');
    endIfNeeded(battle);
  }
  function resolveRound(battle) {
    for (const id of battle.order) {
      if (battle.status !== 'active') break;
      const actor = battle.units.find(unit => unit.id === id);
      if (actor.hp <= 0) continue;
      const plan = battle.plans[id];
      const action = actor.side === 'ally' ? skills(actor).find(skill => skill.id === plan?.actionId) : skills(actor)[0];
      if (!action || actor.mana < action.cost) continue;
      const targets = legalTargets(battle, actor);
      const target = targets.find(unit => unit.id === plan?.targetId) || targets[0];
      if(target){
        actor.mana-=action.cost;
        for(let activation=0;activation<(action.repeat?2:1)&&battle.status==='active';activation++){
          const allowed=legalTargets(battle,actor),primary=allowed.find(u=>u.id===target.id)||allowed[0];if(!primary)break;
          const lateral=action.splash&&Number.isInteger(primary.lane)?allowed.filter(u=>u.rank===primary.rank&&Math.abs(u.lane-primary.lane)===1).sort((a,b)=>a.lane-b.lane)[0]:null;
          const adjusted={...action,damage:activation===0?action.damage:Math.ceil(action.damage*.5),echo:activation>0};
          hit(battle,actor,primary,adjusted);
          if(lateral&&lateral.hp>0&&battle.status==='active')hit(battle,actor,lateral,{...adjusted,splashHit:true});
        }
      }
    }
    if (battle.status === 'active') {if(root.MCServerConfig?.state.advancedCombat)for(const unit of battle.units)if(unit.hp>0){const max=derived(unit.stats).maxMana,total=(unit.manaRegenCarry||0)+subattributes(unit.stats).manaRegen,gain=Math.floor(total);unit.mana=Math.min(max,unit.mana+gain);unit.manaRegenCarry=unit.mana>=max?0:total-gain;};battle.round++; makeOrder(battle); }
  }
  function startBattle(hero, enemies = createEnemies(), options = {}) {
    const helper = options.helper && options.helper.hp > 0 ? options.helper : null;
    hero.side = 'ally'; hero.rank = helper && options.formation === 'front' ? 1 : 0;
    if (helper) { helper.side = 'ally'; helper.rank = options.formation === 'front' ? 0 : 1; }
    const foes = (Array.isArray(enemies) ? enemies : [enemies]).slice(0,10);
    foes.forEach((enemy, i) => { enemy.side = 'enemy'; enemy.rank = Number.isInteger(enemy.lane)?Math.floor(i/5):i; if (!enemy.id) enemy.id = i ? 'enemy-back' : 'enemy'; });
    const battle = { random:options.random||Math.random,hero, helper, enemy: foes[0], units: [hero, ...(helper ? [helper] : []), ...foes], order: [], planningOrder: [], plans: {}, round: 1, status: 'active', log: [], events: [] };
    makeOrder(battle); endIfNeeded(battle);
    return battle;
  }
  function act(battle, actionId, targetId) {
    if (battle.status !== 'active') return false;
    const actor = currentUnit(battle);
    if (!actor || actor.side !== 'ally' || actor.hp <= 0) return false;
    const action = skills(actor).find(skill => skill.id === actionId);
    if (!action || actor.mana < action.cost) return false;
    const targets = legalTargets(battle, actor), target = targetId ? targets.find(unit => unit.id === targetId) : targets[0];
    if (!target) return false;
    battle.plans[actor.id] = { actionId, targetId: target.id };
    addLog(battle, actor.name + ' preparou ' + action.name + '.');
    if (battle.planningOrder.every(id => battle.plans[id])) resolveRound(battle);
    return true;
  }
  function recover(unit) { const values = derived(unit.stats); unit.hp = values.maxHp; unit.mana = values.maxMana; }
  const api = { ZONES, ENCOUNTER_CHANCE, SKILL_COST, STAT_KEYS, MAX_SKILL_LEVEL, GEMS, skillBook, upgradeSkill, setGem, subattributes,derived, createHero, createHelper, createGoblin, createEnemies, changeStat, skills, dangerous, encounterTracker, checkEncounter, startBattle, currentUnit, isProtected, legalTargets, act, recover };
  root.IsoCombat = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
