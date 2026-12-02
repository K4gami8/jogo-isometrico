/* Local test-server rules. Only whitelisted, bounded values are persisted. */
(function(root){
 'use strict';
 const SPECS={
 enemyCount:['Inimigos por encontro (formação 5 × 2)',2,1,10,1],
 autoEndCombat:['Encerrar combate automaticamente',true],endDelay:['Espera no resultado (segundos)',1,0,30,.1],encountersEnabled:['Encontros ao caminhar',true],encounterChance:['Chance de encontro (%)',22,0,100,1],encounterDistance:['Distância entre testes de encontro',100,20,1000,10],animationDuration:['Duração do ataque (segundos)',1.2,.1,5,.1],
 physicalPerStrength:['STR · dano corpo a corpo por ponto',3,0,20,.1],accuracyPerStrength:['STR · acerto corpo a corpo por ponto (%)',.25,0,5,.05],meleeCritPerStrength:['STR · crítico corpo a corpo por ponto (%)',.2,0,5,.05],penetrationPerStrength:['STR · antirredução por ponto (%)',.15,0,5,.05],
 rangedDamagePerDexterity:['DEX · dano à distância por ponto',3,0,20,.1],rangedAccuracyPerDexterity:['DEX · acerto à distância por ponto (%)',.3,0,5,.05],rangedCritPerDexterity:['DEX · crítico à distância por ponto (%)',.25,0,5,.05],rangedCritDamagePerDexterity:['DEX · dano crítico por ponto (%)',.5,0,10,.1],
 magicPerIntelligence:['INT · dano mágico por ponto',3,0,20,.1],magicAccuracyPerIntelligence:['INT · acerto mágico por ponto (%)',.25,0,5,.05],magicCritPerIntelligence:['INT · crítico mágico por ponto (%)',.2,0,5,.05],technicalDamagePerIntelligence:['INT · dano técnico por ponto',1,0,20,.1],
 hpPerVitality:['VIT · vida máxima por ponto',10,1,100,1],defensePerVitality:['VIT · defesa física por ponto',1,0,20,.1],reductionPerEndurance:['END · redução de dano por ponto (%)',.5,0,5,.1],manaPerSpirit:['SPI · mana máxima por ponto',10,1,100,1],manaRegenPerSpirit:['SPI · mana por rodada por ponto',.25,0,10,.05],castSpeedPerSpirit:['SPI · velocidade de conjuração por ponto (%)',.5,0,5,.1],manaSavingPerSpirit:['SPI · economia de mana por ponto (%)',.3,0,5,.1],baseAccuracy:['Acerto base (%)',95,50,100,1],criticalMultiplier:['Dano crítico base (%)',150,100,300,5],advancedCombat:['Aplicar acerto, crítico, defesas e regeneração',true]
 };
 const DEFAULTS=Object.fromEntries(Object.entries(SPECS).map(([k,v])=>[k,v[1]]));
 function sanitize(raw={}){return Object.fromEntries(Object.entries(SPECS).map(([k,v])=>[k,typeof v[1]==='boolean'?(typeof raw[k]==='boolean'?raw[k]:v[1]):typeof raw[k]==='number'&&Number.isFinite(raw[k])?(k==='enemyCount'?Math.round(Math.min(v[3],Math.max(v[2],raw[k]))):Math.min(v[3],Math.max(v[2],raw[k]))):v[1]]));}
 function create(storage){let raw={};try{raw=JSON.parse(storage?.getItem('mc-test-rules-v1'))||{};}catch{}let state=sanitize(raw);return{get state(){return{...state};},update(patch){state=sanitize({...state,...patch});try{storage?.setItem('mc-test-rules-v1',JSON.stringify(state));return true;}catch{return false;}},reset(){return this.update(DEFAULTS);}};}
 root.MCConfig={SPECS,DEFAULTS,sanitize,create};if(typeof document!=='undefined'){let storage;try{storage=root.localStorage;}catch{}root.MCServerConfig=create(storage);}
 if(typeof module!=='undefined'&&module.exports)module.exports=root.MCConfig;
})(globalThis);
