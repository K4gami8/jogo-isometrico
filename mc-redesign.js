/* Original illustrated menu and coherent jade-and-gold HUD/window layout. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),api=MCClient;
  function node(tag,cls,text){const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;}
  const menu={ 'quests-toggle':'quests','inventory-toggle':'bag',rest:'return','helper-toggle':'helper','skills-toggle':'skills','attributes-toggle':'character' };
  for(const [id,art] of Object.entries(menu)){
    const icon=$(id).querySelector('span');icon.className='original-menu-art';icon.style.backgroundPosition='';icon.style.backgroundImage='none';
    const image=document.createElement('img');image.src='assets/ui/author/'+art+'.png';image.alt='';image.draggable=false;icon.replaceChildren(image);
    $(id).classList.add('illustrated-menu-button');
  }
  const character=$('attributes-panel'),header=character.querySelector('.panel-title'),stats=character.querySelector('.skin-character-stats'),gear=character.querySelector('.skin-gear'),preview=character.querySelector('.skin-character-preview'),visual=character.querySelector('.skin-character-visual'),vitals=character.querySelector('.skin-character-vitals'),derived=character.querySelector('.skin-character-derived'),notice=character.querySelector('.skin-character-notice');
  character.classList.add('redesign-character');header.className='panel-title redesign-title';
  header.querySelector('h2').textContent='Personagem';
  const heading=node('div','character-heading'),kicker=node('small','','AVENTUREIRO');heading.append(kicker,header.querySelector('h2'));
  const close=$('attributes-close');header.replaceChildren(heading,node('span','drag-hint','Arraste para mover'),close);header.title='Arraste o cabeçalho para mover a janela';
  const body=node('div','redesign-character-body'),paper=node('section','character-paper'),portrait=node('div','character-paper-preview');
  portrait.append(preview,visual);paper.append(gear,portrait);
  const vitality=node('div','character-resources');vitality.append(node('span','resource-label','VIDA / MANA'),vitals);
  const statSection=node('section','character-stat-section');statSection.append(node('h3','','Atributos'),node('p','section-help','Ajustes livres durante os testes'),stats);
  const derivedSection=node('section','character-derived-section');derivedSection.append(node('h3','','Combate'),derived);
  body.append(paper,vitality,statSection,derivedSection,notice);
  const preserved=node('div','skin-legacy');
  for(const child of [...character.children])if(child!==header)preserved.append(child);
  character.replaceChildren(header,body,preserved);
  const labels=['Capacete','Peitoral','Cinto','Calças','Acessório','Colar','Ombreira','Anel','Calçado','Ferramenta'];
  [...gear.children].forEach((b,i)=>{b.textContent=labels[i];b.style.left='';b.style.top='';});
  let drag=null,moved=false;
  function clampWindow(left,top){const r=character.getBoundingClientRect();return{left:Math.max(8,Math.min(innerWidth-r.width-8,left)),top:Math.max(8,Math.min(Math.max(8,innerHeight-r.height-90),top))};}
  function position(left,top){const p=clampWindow(left,top);character.style.left=p.left+'px';character.style.top=p.top+'px';character.style.right='auto';character.style.bottom='auto';}
  header.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const r=character.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};header.setPointerCapture(e.pointerId);e.preventDefault();});
  header.addEventListener('pointermove',e=>{if(!drag)return;moved=true;position(drag.left+e.clientX-drag.x,drag.top+e.clientY-drag.y);});
  header.addEventListener('pointerup',()=>{drag=null;});header.addEventListener('pointercancel',()=>{drag=null;});
  window.addEventListener('resize',()=>{if(moved&&!character.hidden){const r=character.getBoundingClientRect();position(r.left,r.top);}});
  new MutationObserver(()=>{if(!character.hidden&&moved){const r=character.getBoundingClientRect();position(r.left,r.top);}}).observe(character,{attributes:true,attributeFilter:['hidden']});
  const heroPortrait=document.querySelector('.hero-hud .portrait');heroPortrait.replaceChildren();heroPortrait.classList.add('redesign-portrait');
  function portraitCanvas(parent,label){const c=node('canvas','hud-portrait-canvas');c.width=80;c.height=80;c.setAttribute('aria-label',label);parent.append(c);return c;}
  const heroCanvas=portraitCanvas(heroPortrait,'Retrato do Aventureiro'),helperHud=$('helper-hud'),helperPortrait=node('div','redesign-portrait helper-portrait'),helperCanvas=portraitCanvas(helperPortrait,'Retrato do ajudante');helperHud.prepend(helperPortrait);
  const helperMana=node('progress','helper-mana-modern');helperMana.setAttribute('aria-label','Mana do ajudante');helperHud.insertBefore(helperMana,$('helper-hp'));
  const experience=node('div','vital exp-vital'),expBar=node('progress',''),expText=node('span','');expBar.setAttribute('aria-label','Experiência do aventureiro');experience.append(expBar,expText);document.querySelector('.hero-vitals').append(experience);
  function drawHUD(){
    for(const [id,c] of [['hero',heroCanvas],['helper',helperCanvas]]){const ctx=c.getContext('2d'),model=$(id+'-visual').value;ctx.clearRect(0,0,80,80);ctx.save();ctx.beginPath();ctx.rect(0,0,80,80);ctx.clip();MCSprites.draw(ctx,model,{x:40,y:model==='mushroom'?66:94},{state:0,facing:0,time:Date.now()/1000,scale:model==='mushroom'?.95:1.03});ctx.restore();}
    helperMana.max=IsoCombat.derived(api.helper.stats).maxMana;helperMana.value=api.helper.mana;
    expBar.max=api.progress.level*60;expBar.value=api.progress.xp;expText.textContent='EXP '+api.progress.xp+'/'+expBar.max;
  }
  setInterval(drawHUD,250);drawHUD();
  const bagPanel=$('inventory-panel');bagPanel.classList.add('gold-bag');
  const searchRow=node('div','bag-search-row'),search=node('input',''),counter=node('span','');search.type='search';search.placeholder='Buscar item';search.setAttribute('aria-label','Buscar item na mochila');searchRow.append(search,counter);bagPanel.append(searchRow);
  function searchBag(){const text=search.value.trim().toLocaleLowerCase('pt-BR');for(const slot of bagPanel.querySelectorAll('.skin-slot:not(.bag-drag-ghost)'))slot.classList.toggle('search-dim',Boolean(text)&&!slot.title.toLocaleLowerCase('pt-BR').includes(text));counter.textContent='Slots '+api.bag.items.length+'/180';}
  search.addEventListener('input',searchBag);new MutationObserver(searchBag).observe(bagPanel.querySelector('.skin-bag-grid'),{childList:true,subtree:true});searchBag();
  const tools=[['.tool-use','Usar'],['.tool-organize','Organizar'],['.tool-trash','Descartar'],['.tool-lock','Cadeado']];for(const[selector,text]of tools)bagPanel.querySelector(selector).textContent=text;
})();

