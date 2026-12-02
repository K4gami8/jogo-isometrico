(function(root){
  'use strict';
  const TABS=['1','2','3','4','5'],SLOTS=42;
  const ITEMS={health:{name:'Poção de vida',icon:'health'},mana:{name:'Poção de mana',icon:'mana'},mask:{name:'Máscara de teste',icon:'mask'},scroll:{name:'Pergaminho de teste',icon:'scroll'},gift:{name:'Caixa de teste',icon:'gift'},ruby:{name:'Rubi',icon:'ruby'},sapphire:{name:'Safira',icon:'sapphire'},emerald:{name:'Esmeralda',icon:'emerald'}};
  const descriptions={
    health:'Restaura até 60 pontos de vida do aventureiro, fora de combate. Use o botão Usar ou dê duplo clique.',
    mana:'Frasco de mana. O uso desta poção ainda não está disponível.',
    mask:'Máscara de teste. Ainda não concede atributos nem pode ser equipada.',
    scroll:'Pergaminho de teste. Ainda não possui um efeito de uso.',
    gift:'Caixa de teste. Ainda não pode ser aberta.',
    ruby:'Runa permanente: aumenta o dano da habilidade em 50%. Arraste para um encaixe. Não é gasta ao atacar; retirar devolve à mochila.',
    sapphire:'Runa permanente: a habilidade também atinge um inimigo lateral adjacente, respeitando a proteção da coluna. Arraste para um encaixe.',
    emerald:'Runa permanente: repete a habilidade com 50% do dano, sem cobrar mana novamente. Arraste para um encaixe.'
  };
  for(const [type,description]of Object.entries(descriptions))ITEMS[type].description=description;
  function create(raw,potions=3){
    let locked=raw?.locked===true,activeTab=Number.isInteger(raw?.activeTab)&&raw.activeTab>=0&&raw.activeTab<(raw.version===1?6:TABS.length)?Math.min(raw.activeTab,4):0, items=[];
    const pages=TABS.map((name,i)=>({name:String(raw?.pages?.[i]?.name||name).slice(0,16),color:/^#[0-9a-f]{6}$/i.test(raw?.pages?.[i]?.color)?raw.pages[i].color:'#c49a53'}));
    if((raw?.version===1||raw?.version===2)&&Array.isArray(raw.items)){
      const occupied=new Set();
      for(const value of raw.items.slice(0,210).sort((a,b)=>a.tab-b.tab)){
        if(!ITEMS[value.type]||!Number.isInteger(value.tab)||value.tab<0||value.tab>=(raw.version===1?6:5)||!Number.isInteger(value.slot)||value.slot<0||value.slot>=(raw.version===1?30:SLOTS)||!Number.isInteger(value.qty)||value.qty<1||value.qty>999)continue;
        const key=value.tab+':'+value.slot;if(occupied.has(key)||items.some(i=>i.id===value.id))continue;occupied.add(key);
        let tab=value.tab,slot=value.slot;
        if(tab===5){tab=4;slot=0;while(items.some(i=>i.tab===tab&&i.slot===slot)){slot++;if(slot===SLOTS){slot=0;tab=(tab+1)%5;}}}
        items.push({id:String(value.id).slice(0,60),type:value.type,tab,slot,qty:value.qty});
      }
    }else items=[{id:'health',type:'health',tab:0,slot:0,qty:Math.max(1,potions)},{id:'mana',type:'mana',tab:0,slot:1,qty:20},{id:'mask',type:'mask',tab:1,slot:0,qty:1},{id:'scroll',type:'scroll',tab:2,slot:0,qty:15},{id:'gift',type:'gift',tab:4,slot:0,qty:1}];
    function add(type,qty=1){if(locked||!ITEMS[type]||!Number.isInteger(qty)||qty<1||qty>999)return false;const entry=items.find(i=>i.type===type&&i.qty+qty<=999);if(entry){entry.qty+=qty;return true;}for(let tab=0;tab<5;tab++)for(let slot=0;slot<SLOTS;slot++)if(!items.some(i=>i.tab===tab&&i.slot===slot)){let id=type+'-'+Date.now();while(items.some(i=>i.id===id))id+='x';items.push({id,type,tab,slot,qty});return true;}return false;}
    function consume(type,qty=1){if(locked||!Number.isInteger(qty)||qty<1||count(type)<qty)return false;for(const item of items.filter(i=>i.type===type)){const n=Math.min(qty,item.qty);item.qty-=n;qty-=n;if(!qty)break;}items=items.filter(i=>i.qty>0);return true;}
    function exchangeGem(next,old){if(locked||![next,old].every(t=>['none','ruby','sapphire','emerald'].includes(t)))return false;if(next===old)return true;const before=items.map(i=>({...i}));if(next!=='none'&&!consume(next))return false;if(old!=='none'&&!add(old)){items=before;return false;}return true;}
    function count(type){return items.filter(i=>i.type===type).reduce((n,i)=>n+i.qty,0);}
    function syncHealth(qty){
      qty=Math.max(0,Math.min(999,qty));let entry=items.find(i=>i.type==='health');
      if(qty===0){items=items.filter(i=>i.type!=='health');return;}
      if(entry){entry.qty=qty;items=items.filter(i=>i.type!=='health'||i===entry);return;}
      for(let t=0;t<TABS.length;t++)for(let s=0;s<SLOTS;s++)if(!items.some(i=>i.tab===t&&i.slot===s)){items.push({id:'health',type:'health',tab:t,slot:s,qty});return;}
    }
    syncHealth(potions);
    function move(id,tab,slot){
      if(locked||!Number.isInteger(tab)||tab<0||tab>=TABS.length||!Number.isInteger(slot)||slot<0||slot>=SLOTS)return false;
      const a=items.find(i=>i.id===id);if(!a)return false;
      const b=items.find(i=>i.tab===tab&&i.slot===slot);if(a===b)return true;
      if(b){b.tab=a.tab;b.slot=a.slot;}a.tab=tab;a.slot=slot;return true;
    }
    function organize(tab){if(locked)return false;items.filter(i=>i.tab===tab).sort((a,b)=>ITEMS[a.type].name.localeCompare(ITEMS[b.type].name,'pt-BR')).forEach((i,n)=>i.slot=n);return true;}
    function discard(id){if(locked)return false;const index=items.findIndex(i=>i.id===id);if(index<0)return false;items.splice(index,1);return true;}
    return{get pages(){return pages.map(p=>({...p}));},customizeTab(index,name,color){if(locked||!pages[index]||!/^#[0-9a-f]{6}$/i.test(color))return false;pages[index]={name:String(name).trim().slice(0,16)||TABS[index],color};return true;},get items(){return items;},get activeTab(){return activeTab;},setTab(value){if(Number.isInteger(value)&&value>=0&&value<TABS.length)activeTab=value;},get locked(){return locked;},toggleLock(){locked=!locked;return locked;},add,consume,exchangeGem,count,syncHealth,move,organize,discard,snapshot:()=>({version:2,locked,activeTab,pages:pages.map(p=>({...p})),items:items.map(i=>({...i}))})};
  }
  root.MCInventory={create,TABS,SLOTS,ITEMS};if(typeof module!=='undefined'&&module.exports)module.exports=root.MCInventory;
})(globalThis);
