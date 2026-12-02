(function(root){
  'use strict';
  const TABS=['Uso','Equip.','Mater.','Gemas','Missão','Outros'];
  const ITEMS={health:{name:'Poção de vida',icon:'health'},mana:{name:'Poção de mana',icon:'mana'},mask:{name:'Máscara de teste',icon:'mask'},scroll:{name:'Pergaminho de teste',icon:'scroll'},gift:{name:'Caixa de teste',icon:'gift'}};
  function create(raw,potions=3){
    let locked=raw?.locked===true,activeTab=Number.isInteger(raw?.activeTab)&&raw.activeTab>=0&&raw.activeTab<TABS.length?raw.activeTab:0, items=[];
    if(raw?.version===1&&Array.isArray(raw.items)){
      const occupied=new Set();
      for(const value of raw.items.slice(0,180)){
        if(!ITEMS[value.type]||!Number.isInteger(value.tab)||value.tab<0||value.tab>=TABS.length||!Number.isInteger(value.slot)||value.slot<0||value.slot>=30||!Number.isInteger(value.qty)||value.qty<1||value.qty>999)continue;
        const key=value.tab+':'+value.slot;if(occupied.has(key)||items.some(i=>i.id===value.id))continue;occupied.add(key);
        items.push({id:String(value.id).slice(0,60),type:value.type,tab:value.tab,slot:value.slot,qty:value.qty});
      }
    }else items=[{id:'health',type:'health',tab:0,slot:0,qty:Math.max(1,potions)},{id:'mana',type:'mana',tab:0,slot:1,qty:20},{id:'mask',type:'mask',tab:1,slot:0,qty:1},{id:'scroll',type:'scroll',tab:2,slot:0,qty:15},{id:'gift',type:'gift',tab:5,slot:0,qty:1}];
    function count(type){return items.filter(i=>i.type===type).reduce((n,i)=>n+i.qty,0);}
    function syncHealth(qty){
      qty=Math.max(0,Math.min(999,qty));let entry=items.find(i=>i.type==='health');
      if(qty===0){items=items.filter(i=>i.type!=='health');return;}
      if(entry){entry.qty=qty;items=items.filter(i=>i.type!=='health'||i===entry);return;}
      for(let t=0;t<TABS.length;t++)for(let s=0;s<30;s++)if(!items.some(i=>i.tab===t&&i.slot===s)){items.push({id:'health',type:'health',tab:t,slot:s,qty});return;}
    }
    syncHealth(potions);
    function move(id,tab,slot){
      if(locked||!Number.isInteger(tab)||tab<0||tab>=TABS.length||!Number.isInteger(slot)||slot<0||slot>=30)return false;
      const a=items.find(i=>i.id===id);if(!a)return false;
      const b=items.find(i=>i.tab===tab&&i.slot===slot);if(a===b)return true;
      if(b){b.tab=a.tab;b.slot=a.slot;}a.tab=tab;a.slot=slot;return true;
    }
    function organize(tab){if(locked)return false;items.filter(i=>i.tab===tab).sort((a,b)=>ITEMS[a.type].name.localeCompare(ITEMS[b.type].name,'pt-BR')).forEach((i,n)=>i.slot=n);return true;}
    function discard(id){if(locked)return false;const index=items.findIndex(i=>i.id===id);if(index<0)return false;items.splice(index,1);return true;}
    return{get items(){return items;},get activeTab(){return activeTab;},setTab(value){if(Number.isInteger(value)&&value>=0&&value<TABS.length)activeTab=value;},get locked(){return locked;},toggleLock(){locked=!locked;return locked;},count,syncHealth,move,organize,discard,snapshot:()=>({version:1,locked,activeTab,items:items.map(i=>({...i}))})};
  }
  root.MCInventory={create,TABS,ITEMS};if(typeof module!=='undefined'&&module.exports)module.exports=root.MCInventory;
})(globalThis);

