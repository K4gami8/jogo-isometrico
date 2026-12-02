/* Shared window shell: all game windows use the same title bar and placement rules. */
(function(root){
  'use strict';
  function layout(width,height,count){
    const gap=12,edge=12,bottom=92,available=Math.max(160,height-bottom-edge*2);
    if(count===1){const w=Math.min(442,width-edge*2);return[{left:width-edge-w,top:edge,width:w,maxHeight:available}];}
    if(width>=760){const w=Math.min(442,(width-edge*2-gap)/2);return[0,1].map(i=>({left:width-edge-(2-i)*w-(1-i)*gap,top:edge,width:w,maxHeight:available}));}
    const h=(available-gap)/2;return[0,1].map(i=>({left:edge,top:edge+i*(h+gap),width:width-edge*2,maxHeight:h}));
  }
  function placeNew(width,height,occupied){
    const edge=12,gap=12,bottom=92,w=Math.min(442,width-edge*2),h=Math.max(120,height-bottom-edge*2);
    if(!occupied.length)return layout(width,height,1)[0];
    const r=occupied[0],right=r.left+r.width,low=r.top+r.height;
    const spaces=[{left:edge,top:edge,width:r.left-gap-edge,maxHeight:h},{left:right+gap,top:edge,width:width-edge-right-gap,maxHeight:h},{left:edge,top:low+gap,width:width-edge*2,maxHeight:height-bottom-edge-low-gap},{left:edge,top:edge,width:width-edge*2,maxHeight:r.top-gap-edge}];
    const full=spaces.find(a=>a.width>=w&&a.maxHeight>=Math.min(560,h));
    const chosen=full||spaces.filter(a=>a.width>=180&&a.maxHeight>=100).sort((a,b)=>b.width*b.maxHeight-a.width*a.maxHeight)[0];
    if(!chosen)return null;const fitted=Math.min(w,chosen.width);return{...chosen,left:chosen===spaces[0]?r.left-gap-fitted:chosen.left,width:fitted};
  }
  root.MCWindows={layout,placeNew};if(typeof module!=='undefined'&&module.exports)module.exports=root.MCWindows;
  if(typeof document==='undefined')return;
  const ids=['inventory-panel','attributes-panel','helper-panel','skills-panel','quests-panel','guide-dialog','settings-panel'];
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
  function applyPosition(panel,pos){if(!pos)return;Object.assign(panel.style,{left:pos.left+'px',top:pos.top+'px',right:'auto',bottom:'auto',width:pos.width+'px',maxHeight:pos.maxHeight+'px',zIndex:String(++z)});panel.style.setProperty('--window-max-height',pos.maxHeight+'px');}
  function arrange(force=false){
    const visible=panels.filter(p=>!p.hidden),existing=visible.filter(p=>previous.includes(p)),added=visible.filter(p=>!previous.includes(p));
    if(force){for(const panel of visible){const r=panel.getBoundingClientRect();applyPosition(panel,{left:Math.max(8,Math.min(r.left,innerWidth-r.width-8)),top:Math.max(8,Math.min(r.top,innerHeight-100)),width:Math.min(r.width,innerWidth-24),maxHeight:Math.max(100,innerHeight-100-Math.max(8,Math.min(r.top,innerHeight-100)))});}}
    for(const panel of added){const others=[...existing,...added.filter(p=>p!==panel&&p.style.left&&!p.hidden)].filter(p=>p!==panel);const occupied=others.map(p=>{const r=p.getBoundingClientRect();return{left:r.left,top:r.top,width:r.width,height:r.height};});const pos=placeNew(innerWidth,innerHeight,occupied);if(pos)applyPosition(panel,pos);else{const fallback=layout(innerWidth,innerHeight,1)[0];applyPosition(panel,{...fallback,top:Math.max(8,innerHeight-80),maxHeight:68});}}
    previous=visible;
  }
  for(const panel of panels)new MutationObserver(()=>arrange()).observe(panel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',()=>arrange(true));arrange();
})(globalThis);
