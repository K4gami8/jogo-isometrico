/* Item descriptions for pointer hover and keyboard focus; no HTML from save data. */
(()=>{
 'use strict';const tooltip=document.createElement('aside');tooltip.id='item-tooltip';tooltip.className='item-tooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;document.body.append(tooltip);let source=null;
 function hide(){if(source)source.removeAttribute('aria-describedby');source=null;tooltip.hidden=true;}
 function position(x,y){const r=tooltip.getBoundingClientRect();tooltip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x+16))+'px';tooltip.style.top=Math.max(8,Math.min(innerHeight-r.height-8,y+18))+'px';}
 function show(target,x,y){const info=MCInventory.ITEMS[target.dataset.itemType];if(!info){hide();return;}if(source!==target){hide();source=target;const name=document.createElement('strong'),description=document.createElement('p');name.textContent=info.name;description.textContent=info.description;tooltip.replaceChildren(name,description);if(['ruby','sapphire','emerald'].includes(target.dataset.itemType)){const footer=document.createElement('footer'),hint=document.createElement('em');hint.textContent='Arraste para encaixar';footer.append(hint);tooltip.append(footer);}target.setAttribute('aria-describedby',tooltip.id);}tooltip.hidden=false;position(x,y);}
 document.addEventListener('pointerover',e=>{const target=e.target.closest?.('[data-item-type]');if(target)show(target,e.clientX,e.clientY);});
 document.addEventListener('pointermove',e=>{if(source&&!tooltip.hidden)position(e.clientX,e.clientY);});
 document.addEventListener('pointerout',e=>{if(source&&source.contains(e.target)&&!source.contains(e.relatedTarget))hide();});
 document.addEventListener('focusin',e=>{const target=e.target.closest?.('[data-item-type]');if(target){const r=target.getBoundingClientRect();show(target,r.right,r.top);}else hide();});
 document.addEventListener('focusout',hide);document.addEventListener('pointerdown',hide,true);document.addEventListener('visibilitychange',hide);
 new MutationObserver(()=>{if(source&&(!source.getClientRects().length||!source.dataset.itemType))hide();}).observe(document.getElementById('game-shell'),{attributes:true,subtree:true,attributeFilter:['hidden','data-item-type']});
})();
