/* User supplied menu/window artwork, with live DOM controls over the original pixels. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),api=globalThis.MCClient,bag=api.bag;
  function el(tag,cls,text){const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;}
  function button(name,cls,fn){const b=el('button',cls);b.type='button';b.title=name;b.setAttribute('aria-label',name);b.addEventListener('click',fn);return b;}
  const panel=$('inventory-panel'),close=$('inventory-close'),legacy=el('div','skin-legacy');
  for(const n of [...panel.children])if(n!==close)legacy.append(n);
  panel.replaceChildren(close,legacy);panel.classList.add('skin-bag');close.classList.add('skin-close');
  let tab=bag.activeTab,selected=null,pendingDiscard=null,suppressClick=false;
  const tabs=el('div','skin-bag-tabs'),grid=el('div','skin-bag-grid'),details=el('div','skin-bag-details'),notice=el('p','skin-bag-notice');notice.setAttribute('aria-live','polite');
  const confirm=el('div','skin-discard-confirm');confirm.hidden=true;
  const yes=button('Confirmar descarte','',()=>{if(api.canEdit()&&bag.discard(pendingDiscard)){selected=null;api.commitInventory();notice.textContent='Item descartado.';}pendingDiscard=null;confirm.hidden=true;render();});yes.textContent='Jogar fora';
  const no=button('Cancelar descarte','',()=>{pendingDiscard=null;confirm.hidden=true;});no.textContent='Cancelar';confirm.append(el('p','','Descartar o item selecionado?'),yes,no);
  const tabButtons=MCInventory.TABS.map((name,index)=>{const b=button('Aba '+name,'',()=>{tab=index;bag.setTab(index);api.commitInventory();render();});b.dataset.bagTab=index;b.textContent=name;b.setAttribute('role','tab');b.addEventListener('dragover',e=>e.preventDefault());b.addEventListener('drop',e=>{e.preventDefault();const empty=Array.from({length:MCInventory.SLOTS},(_,i)=>i).find(s=>!bag.items.some(v=>v.tab===index&&v.slot===s));if(empty!==undefined)transfer(e.dataTransfer.getData('text/plain'),index,empty);tab=index;bag.setTab(index);api.commitInventory();render();});tabs.append(b);return b;});tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Páginas da mochila');
  const editor=el('div','bag-page-editor'),pageName=el('input',''),pageColor=el('input','');pageName.maxLength=16;pageName.setAttribute('aria-label','Nome da página');pageColor.type='color';pageColor.setAttribute('aria-label','Cor da página');
  const pageSave=button('Salvar nome e cor da página','',()=>{if(api.canEdit()&&bag.customizeTab(tab,pageName.value,pageColor.value)){api.commitInventory();notice.textContent='Página personalizada.';render();}});pageSave.textContent='Salvar';editor.append(pageName,pageColor,pageSave);
  const slots=Array.from({length:MCInventory.SLOTS},(_,index)=>{
    const b=button('Espaço '+(index+1),'skin-slot',()=>{if(suppressClick)return;const item=bag.items.find(i=>i.tab===tab&&i.slot===index);if(selected&&selected!==item?.id){transfer(selected,tab,index);selected=null;}else selected=item?.id||null;render();});b.dataset.bagSlot=index;
    let drag=null;
    b.addEventListener('pointerdown',e=>{if(e.button!==0||bag.locked||!api.canEdit())return;const item=bag.items.find(i=>i.tab===tab&&i.slot===index);if(!item)return;drag={id:item.id,x:e.clientX,y:e.clientY,ghost:null};b.setPointerCapture(e.pointerId);});
    b.addEventListener('pointermove',e=>{if(!drag)return;if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){drag.ghost=b.cloneNode(true);drag.ghost.classList.add('bag-drag-ghost');drag.ghost.removeAttribute('id');document.body.append(drag.ghost);}if(drag.ghost){e.preventDefault();drag.ghost.style.left=(e.clientX-20)+'px';drag.ghost.style.top=(e.clientY-20)+'px';}});
    b.addEventListener('pointerup',e=>{if(!drag)return;const moving=drag;drag=null;if(!moving.ghost)return;moving.ghost.remove();suppressClick=true;setTimeout(()=>{suppressClick=false;},250);const target=document.elementFromPoint(e.clientX,e.clientY);const slot=target?.closest('[data-bag-slot]'),category=target?.closest('[data-bag-tab]');if(slot)transfer(moving.id,tab,Number(slot.dataset.bagSlot));else if(category){const next=Number(category.dataset.bagTab),empty=Array.from({length:MCInventory.SLOTS},(_,i)=>i).find(s=>!bag.items.some(v=>v.tab===next&&v.slot===s));if(empty!==undefined){transfer(moving.id,next,empty);tab=next;bag.setTab(next);api.commitInventory();render();}}});
    b.addEventListener('pointercancel',()=>{drag?.ghost?.remove();drag=null;});
    b.addEventListener('dblclick',()=>{const item=bag.items.find(i=>i.tab===tab&&i.slot===index);if(item)api.useInventoryItem(item.id);render();});
    b.addEventListener('dragstart',e=>{const item=bag.items.find(i=>i.tab===tab&&i.slot===index);if(!item||bag.locked||!api.canEdit()){e.preventDefault();return;}selected=item.id;e.dataTransfer.setData('text/plain',item.id);e.dataTransfer.effectAllowed='move';});
    b.addEventListener('dragover',e=>{if(!bag.locked&&api.canEdit())e.preventDefault();});b.addEventListener('drop',e=>{e.preventDefault();transfer(e.dataTransfer.getData('text/plain'),tab,index);});grid.append(b);return b;
  });
  function transfer(id,to,index){if(!api.canEdit()){notice.textContent='Aguarde o fim do combate.';return;}if(bag.move(id,to,index)){api.commitInventory();notice.textContent='Item movido.';}else notice.textContent=bag.locked?'Desbloqueie a mochila para mover itens.':'Não foi possível mover o item.';render();}
  const use=button('Usar item selecionado','bag-tool tool-use',()=>{if(selected){api.useInventoryItem(selected);render();}});
  const organize=button('Organizar aba','bag-tool tool-organize',()=>{if(api.canEdit()&&bag.organize(tab)){api.commitInventory();notice.textContent='Aba organizada por nome.';}else notice.textContent='A mochila está bloqueada ou em combate.';render();});
  const trash=button('Jogar fora item selecionado','bag-tool tool-trash',()=>{if(selected&&!bag.locked&&api.canEdit()){pendingDiscard=selected;confirm.hidden=false;}else notice.textContent='Selecione um item e desbloqueie a mochila.';});
  const lock=button('Bloquear mochila','bag-tool tool-lock',()=>{if(api.canEdit()){bag.toggleLock();api.commitInventory();render();}});
  const wallet=el('div','skin-wallet');panel.append(tabs,editor,grid,details,use,organize,trash,lock,wallet,notice,confirm);
  function render(){
    tabButtons.forEach((b,i)=>{const page=bag.pages[i];b.setAttribute('aria-selected',String(i===tab));b.textContent=page.name===String(i+1)?page.name:(i+1)+' · '+page.name;b.title='Página '+(i+1)+' · '+page.name;b.style.setProperty('--page-color',page.color);});
    if(document.activeElement!==pageName)pageName.value=bag.pages[tab].name;
    if(document.activeElement!==pageColor)pageColor.value=bag.pages[tab].color;
    pageSave.disabled=bag.locked||!api.canEdit();
    for(let i=0;i<slots.length;i++){
      const b=slots[i],item=bag.items.find(v=>v.tab===tab&&v.slot===i);b.replaceChildren();b.draggable=false;b.classList.toggle('selected',Boolean(item&&selected===item.id));b.classList.toggle('has-item',Boolean(item));
      b.setAttribute('aria-label',item?MCInventory.ITEMS[item.type].name+' · '+item.qty+' · espaço '+(i+1):'Espaço vazio '+(i+1));b.title=b.getAttribute('aria-label');
      if(item){b.append(el('i','bag-item item-'+item.type),el('span','item-count',String(item.qty)));}
    }
    const item=bag.items.find(i=>i.id===selected);
    details.replaceChildren();
    details.append(el('strong','',item?MCInventory.ITEMS[item.type].name:'Selecione um item'),el('p','',item?'Quantidade: '+item.qty:'Arraste os itens entre espaços e páginas.'),el('p','',bag.locked?'Mochila bloqueada.':'Mochila desbloqueada.'));
    lock.setAttribute('aria-pressed',String(bag.locked));lock.title=bag.locked?'Desbloquear mochila':'Bloquear mochila';lock.setAttribute('aria-label',lock.title);
    organize.disabled=bag.locked||!api.canEdit();trash.disabled=!item||bag.locked||!api.canEdit();use.disabled=!item||item.type!=='health'||bag.locked||!api.canEdit();lock.disabled=!api.canEdit();
    wallet.replaceChildren(...[api.progress.gold+' moedas',api.progress.potions+' poções',api.progress.xp+' EXP','Nível '+api.progress.level].map(t=>el('span','',t)));
  }
  new MutationObserver(()=>{if(!panel.hidden)render();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  $('inventory-summary').addEventListener('change',render);
  setInterval(()=>{if(!panel.hidden)render();},1000);render();

  const character=$('attributes-panel');character.classList.add('skin-character');
  const list=$('attributes-list'),statRows=el('div','skin-character-stats');
  const labels={agility:'Agilidade',strength:'Força',vitality:'Vitalidade',intelligence:'Inteligência',wisdom:'Sabedoria'};
  const definitions=[...list.querySelectorAll('dd')],terms=[...list.querySelectorAll('dt')];
  definitions.forEach((dd,i)=>{const row=el('div','skin-stat-row');row.append(terms[i],dd);statRows.append(row);});
  const visuals=$('hero-visual').closest('label');visuals.classList.add('skin-character-visual');
  const vitals=el('div','skin-character-vitals'),derived=el('div','skin-character-derived');
  character.append(statRows,visuals,vitals,derived);
  const page=character.querySelector('.mc-original-tabs');if(page)page.hidden=true;
  const oldPages=character.querySelectorAll('.mc-original-page');for(const p of oldPages)p.hidden=true;
  const title=character.querySelector('.panel-title');title.classList.add('skin-character-title');
  const equipmentLabels=['Capacete','Peitoral','Cinto','Calças','Acessório','Colar','Ombreira','Anel','Calçado','Ferramenta'];
  const gear=el('div','skin-gear');equipmentLabels.forEach((name,i)=>{const b=button(name+' — espaço de equipamento','',()=>{characterNotice.textContent=name+': ainda não há equipamento neste espaço.';});b.style.left=(i<5?22:271)+'px';b.style.top=(72+(i%5)*39)+'px';gear.append(b);});
  const characterNotice=el('p','skin-character-notice');character.append(gear,characterNotice);
  const preview=el('canvas','skin-character-preview');preview.width=110;preview.height=150;preview.setAttribute('aria-label','Visual do personagem');character.append(preview);
  function drawPreview(){if(character.hidden)return;const ctx=preview.getContext('2d');ctx.clearRect(0,0,110,150);MCSprites.draw(ctx,$('hero-visual').value,{x:55,y:140},{state:0,facing:0,time:Date.now()/1000,scale:1.2});}
  new MutationObserver(drawPreview).observe(character,{attributes:true,attributeFilter:['hidden']});setInterval(drawPreview,250);
  function characterValues(){const v=IsoCombat.derived(api.hero.stats);vitals.replaceChildren(el('span','',api.hero.hp+'/'+v.maxHp),el('span','',api.hero.mana+'/'+v.maxMana));derived.replaceChildren(...['AF '+v.physical,'AM '+v.magic,'Vel. '+v.speed,'Nível '+api.progress.level].map(t=>el('span','',t)));}
  new MutationObserver(characterValues).observe($('hero-hp'),{childList:true});characterValues();
  const iconMap={'quests-toggle':229,'inventory-toggle':109,'rest':55,'helper-toggle':134,'skills-toggle':179,'attributes-toggle':80};
  for(const [id,x] of Object.entries(iconMap)){const icon=$(id).querySelector('span');icon.textContent='';icon.classList.add('mc-menu-image');icon.style.backgroundPosition=(-2*(x-12))+'px -98px';}
})();


