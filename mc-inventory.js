(function(root){
  'use strict';
  const TABS=['1','2','3','4','5'],SLOTS=42;
  const ITEMS={health:{name:'Poção de vida',icon:'health'},mana:{name:'Poção de mana',icon:'mana'},mask:{name:'Máscara de teste',icon:'mask'},scroll:{name:'Pergaminho de teste',icon:'scroll'},gift:{name:'Caixa de teste',icon:'gift'},ruby:{name:'Rubi',icon:'ruby'},sapphire:{name:'Safira',icon:'sapphire'},emerald:{name:'Esmeralda',icon:'emerald'}};
  const STARTER=[['starter_helmet','Capacete do aprendiz','Capacete'],['starter_chest','Peitoral do aprendiz','Peitoral'],['starter_belt','Cinto do aprendiz','Cinto'],['starter_pants','Calças do aprendiz','Calças'],['starter_boots','Botas do aprendiz','Calçado'],['starter_sword','Espada do aprendiz','Arma 1']];
  const EXTRA=[['starter_necklace','Colar do aprendiz','Colar'],['starter_shoulder','Ombreira do aprendiz','Ombreira'],['starter_bangle','Bracelete do aprendiz','Acessório 1'],['starter_bracelet','Pulseira do aprendiz','Acessório 2'],['starter_wing','Asa do aprendiz','Asa'],['starter_gathering','Luva de coleta do aprendiz','Coleta']];
  const RING=[['starter_ring','Anel do aprendiz','Anel']];
  for(const [index,[type,name,equipmentSlot]]of [...STARTER,...EXTRA,...RING].entries())ITEMS[type]={name,icon:type,equipmentSlot,artIndex:index%6,description:'Equipamento inicial de teste · '+equipmentSlot+'. Sem bônus de atributos. Arraste ao espaço correspondente ou dê duplo clique para equipar.'};
  const descriptions={
    health:'Restaura até 60 pontos de vida do aventureiro, fora de combate. Use o botão Usar ou dê duplo clique.',
    mana:'Frasco de mana. O uso desta poção ainda não está disponível.',
    mask:'Máscara de teste. Ainda não concede atributos nem pode ser equipada.',
    scroll:'Pergaminho de teste. Ainda não possui um efeito de uso.',
    gift:'Caixa de teste. Ainda não pode ser aberta.',
    ruby:'Aumenta o dano da habilidade em 50%. Combina com os efeitos de outras gemas.',
    sapphire:'A habilidade também atinge um inimigo lateral adjacente, respeitando a proteção da coluna. Combina com dano extra e repetição.',
    emerald:'Repete a habilidade com 50% do dano, sem cobrar mana novamente. A repetição mantém os efeitos das outras gemas.'
  };
  for(const [type,description]of Object.entries(descriptions))ITEMS[type].description=description;
  function create(raw,potions=3){
    let locked=raw?.locked===true,activeTab=Number.isInteger(raw?.activeTab)&&raw.activeTab>=0&&raw.activeTab<(raw.version===1?6:TABS.length)?Math.min(raw.activeTab,4):0, items=[];
    let starterGranted=raw?.starterGranted===true,extraGranted=raw?.extraGranted===true,ringGranted=raw?.ringGranted===true;const equipped={};for(const [slot,type]of Object.entries(raw?.equipped||{}))if(ITEMS[type]?.equipmentSlot===slot)equipped[slot]=type;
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
    function equip(id,slot){if(locked)return false;const item=items.find(i=>i.id===id),expected=ITEMS[item?.type]?.equipmentSlot;if(!expected||(slot&&slot!==expected))return false;slot=expected;const before=items.map(i=>({...i})),old=equipped[slot],type=item.type;item.qty--;items=items.filter(i=>i.qty>0);if(old&&!add(old)){items=before;return false;}equipped[slot]=type;return true;}
    function unequip(slot,tab,index){if(locked||!equipped[slot])return false;const type=equipped[slot];if(tab!==undefined){if(!Number.isInteger(tab)||tab<0||tab>=5||!Number.isInteger(index)||index<0||index>=SLOTS||items.some(i=>i.tab===tab&&i.slot===index))return false;let id=type+'-'+Date.now();while(items.some(i=>i.id===id))id+='x';items.push({id,type,tab,slot:index,qty:1});}else if(!add(type))return false;delete equipped[slot];return true;}
    function grantStarter(){if(locked||starterGranted)return false;const before=items.map(i=>({...i}));for(const[type]of STARTER)if(!add(type)){items=before;return false;}starterGranted=true;return true;}
    function grantExtra(){if(locked||extraGranted)return false;const before=items.map(i=>({...i}));for(const[type]of EXTRA)if(!add(type)){items=before;return false;}extraGranted=true;return true;}
    function grantRing(){if(locked||ringGranted||!add('starter_ring'))return false;ringGranted=true;return true;}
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
    return{get pages(){return pages.map(p=>({...p}));},customizeTab(index,name,color){if(locked||!pages[index]||!/^#[0-9a-f]{6}$/i.test(color))return false;pages[index]={name:String(name).trim().slice(0,16)||TABS[index],color};return true;},get items(){return items;},get activeTab(){return activeTab;},setTab(value){if(Number.isInteger(value)&&value>=0&&value<TABS.length)activeTab=value;},get locked(){return locked;},toggleLock(){locked=!locked;return locked;},add,consume,exchangeGem,equip,unequip,grantStarter,grantExtra,grantRing,get equipped(){return {...equipped};},count,syncHealth,move,organize,discard,snapshot:()=>({version:2,locked,activeTab,equipped:{...equipped},starterGranted,extraGranted,ringGranted,pages:pages.map(p=>({...p})),items:items.map(i=>({...i}))})};
  }
  root.MCInventory={create,TABS,SLOTS,ITEMS,STARTER,EXTRA};if(typeof module!=='undefined'&&module.exports)module.exports=root.MCInventory;
})(globalThis);
