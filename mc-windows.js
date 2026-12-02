/* Shared window shell: all game windows use the same title bar and placement rules. */
(function(root){
  'use strict';
  function layout(width,height,count){
    const gap=12,edge=12,bottom=92,available=Math.max(160,height-bottom-edge*2);
    if(count===1){const w=Math.min(442,width-edge*2);return[{left:width-edge-w,top:edge,width:w,maxHeight:available}];}
    if(width>=760){const w=Math.min(442,(width-edge*2-gap)/2);return[0,1].map(i=>({left:width-edge-(2-i)*w-(1-i)*gap,top:edge,width:w,maxHeight:available}));}
    const h=(available-gap)/2;return[0,1].map(i=>({left:edge,top:edge+i*(h+gap),width:width-edge*2,maxHeight:h}));
  }
  root.MCWindows={layout};if(typeof module!=='undefined'&&module.exports)module.exports=root.MCWindows;
  if(typeof document==='undefined')return;
  const ids=['inventory-panel','attributes-panel','helper-panel','skills-panel','quests-panel','guide-dialog'];
  const panels=ids.map(id=>document.getElementById(id));let z=40,previous=[];
  for(const panel of panels){
    panel.classList.add('game-window');
    let header=panel.querySelector('.panel-title');
    if(panel.id==='inventory-panel'){
      header=document.createElement('div');header.className='panel-title';const title=document.createElement('h2');title.textContent='Mochila';const actions=document.createElement('div');actions.className='window-header-actions';actions.append(panel.querySelector('.bag-settings-toggle'),document.getElementById('inventory-close'));header.append(title,actions);panel.prepend(header);
    }
    header.classList.add('window-header');header.title='Arraste para mover a janela';
    const hint=header.querySelector('.drag-hint');if(hint)hint.remove();
    const content=document.createElement('div');content.className='window-content';
    for(const child of [...panel.children])if(child!==header)content.append(child);panel.append(content);
    let drag=null;
    panel.addEventListener('pointerdown',()=>{panel.style.zIndex=++z;});
    header.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,input,select'))return;const r=panel.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};header.setPointerCapture(e.pointerId);e.preventDefault();});
    header.addEventListener('pointermove',e=>{if(!drag)return;const r=panel.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(innerWidth-r.width-8,drag.left+e.clientX-drag.x))+'px';panel.style.top=Math.max(8,Math.min(innerHeight-r.height-8,drag.top+e.clientY-drag.y))+'px';});
    header.addEventListener('pointerup',()=>drag=null);header.addEventListener('pointercancel',()=>drag=null);
  }
  function arrange(force=false){
    const visible=panels.filter(p=>!p.hidden);if(!force&&visible.length===previous.length&&visible.every(p=>previous.includes(p)))return;
    previous=visible;const positions=layout(innerWidth,innerHeight,visible.length);
    visible.forEach((panel,i)=>{const pos=positions[i];if(!pos)return;Object.assign(panel.style,{left:pos.left+'px',top:pos.top+'px',right:'auto',bottom:'auto',width:pos.width+'px',maxHeight:pos.maxHeight+'px',zIndex:String(++z)});panel.style.setProperty('--window-max-height',pos.maxHeight+'px');});
  }
  for(const panel of panels)new MutationObserver(()=>arrange()).observe(panel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',()=>arrange(true));arrange();
})(globalThis);
