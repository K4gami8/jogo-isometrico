(function(root){
  'use strict';
  const KEY='mc-modern-save-v1';
  const integer=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
  function progress(raw={}) {
    if(!raw || typeof raw!=='object')raw={};
    return {level:integer(raw.level,1,99,1),xp:integer(raw.xp,0,1000000,0),gold:integer(raw.gold,0,10000000,30),potions:integer(raw.potions,0,999,3),
      quest:['available','active','ready','done'].includes(raw.quest)?raw.quest:'available',kills:integer(raw.kills,0,3,0)};
  }
  function restoreUnit(unit,raw,rules) {
    if(!raw || typeof raw!=='object')return;
    for(const key of rules.STAT_KEYS)unit.stats[key]=integer(raw.stats?.[key],1,99,unit.stats[key]);
    const values=rules.derived(unit.stats);
    unit.hp=integer(raw.hp,0,values.maxHp,values.maxHp);unit.mana=integer(raw.mana,0,values.maxMana,values.maxMana);
    if(typeof raw.quickCast==='boolean')unit.quickCast=raw.quickCast;
    unit.manaRegenCarry=typeof raw.manaRegenCarry==='number'&&raw.manaRegenCarry>=0&&raw.manaRegenCarry<1?raw.manaRegenCarry:0;
    for(const id of ['basic','physical','skill']) {
      const skill=raw.skillbook?.[id];if(!skill)continue;
      unit.skillbook[id]={level:integer(skill.level,1,rules.MAX_SKILL_LEVEL,1),gem:Object.hasOwn(rules.GEMS,skill.gem)?skill.gem:'none',gem2:Object.hasOwn(rules.GEMS,skill.gem2)?skill.gem2:'none'};
    }
  }
  function create(storage,rules,hero,helper) {
    let raw=null, status='Progresso salvo neste navegador';
    try{raw=JSON.parse(storage.getItem(KEY));}catch{status='Novo progresso local';}
    if(raw?.version!==1)raw=null;
    const state=progress(raw?.progress);
    restoreUnit(hero,raw?.hero,rules);restoreUnit(helper,raw?.helper,rules);
    function save(extra){try{storage.setItem(KEY,JSON.stringify({version:1,progress:state,hero,helper,...extra}));status='Progresso salvo neste navegador';return true;}catch{status='Não foi possível salvar; mantenha esta aba aberta';return false;}}
    function experience(amount){state.xp+=amount;while(state.level<99&&state.xp>=state.level*60){state.xp-=state.level*60;state.level++;rules.changeStat(hero,'strength',1);rules.changeStat(hero,'vitality',1);}}
    function victory(kills=2){state.gold+=20;experience(30);if(state.quest==='active'){state.kills=Math.min(3,state.kills+integer(kills,1,10,2));if(state.kills===3)state.quest='ready';}return 'Vitória! +20 moedas · +30 experiência';}
    function quest(){if(state.quest==='available'){state.quest='active';return 'Derrote 3 cogumelos nos arredores e volte para receber sua recompensa.';}if(state.quest==='ready'){state.quest='done';state.gold+=60;experience(60);state.potions+=2;return 'Missão concluída! +60 moedas · +60 experiência · +2 poções.';}return state.quest==='done'?'Você já concluiu a missão de teste. Continue explorando.':'Progresso: '+state.kills+'/3 cogumelos. Vá aos arredores para encontrá-los.';}
    function potion(){if(state.potions<1)return 'Você não tem poções.';if(hero.hp===rules.derived(hero.stats).maxHp)return 'Sua vida já está completa.';state.potions--;hero.hp=Math.min(rules.derived(hero.stats).maxHp,hero.hp+60);return 'Poção usada: até 60 pontos de vida recuperados.';}
    function buy(){if(state.gold<15)return 'Você precisa de 15 moedas.';if(state.potions>=999)return 'Sua bolsa está cheia.';state.gold-=15;state.potions++;return 'Você comprou uma poção por 15 moedas.';}
    return {state,raw,save,victory,quest,potion,buy,get status(){return status;}};
  }
  root.MCSession={KEY,progress,restoreUnit,create};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.MCSession;
})(globalThis);
