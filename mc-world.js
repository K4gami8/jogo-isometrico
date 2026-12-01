/* Modern scene navigation. MC map artwork already contains its isometric projection. */
(function(root) {
  'use strict';
  function cellAt(nav, point) { return {x:Math.floor(point.x/nav.cell),y:Math.floor(point.y/nav.cell)}; }
  function open(nav,x,y) { return x>=0 && y>=0 && x<nav.cols && y<nav.rows && nav.grid[y][x]==='1'; }
  function nearest(nav, point, radius=12) {
    const c=cellAt(nav,point);
    for(let r=0;r<=radius;r++) {
      let best=null, distance=Infinity;
      for(let y=c.y-r;y<=c.y+r;y++) for(let x=c.x-r;x<=c.x+r;x++) {
        if(r && Math.abs(x-c.x)!==r && Math.abs(y-c.y)!==r) continue;
        if(!open(nav,x,y)) continue;
        const d=Math.hypot((x+.5)*nav.cell-point.x,(y+.5)*nav.cell-point.y);
        if(d<distance) {best={x,y};distance=d;}
      }
      if(best) return best;
    }
    return null;
  }
  function findPath(nav, from, to) {
    const start=nearest(nav,from), end=nearest(nav,to,4);
    if(!start || !end) return [];
    const key=p=>p.y*nav.cols+p.x, first=key(start), last=key(end);
    const scores=new Map([[first,0]]), parents=new Map(), pending=new Set([first]);
    const heuristic=p=>Math.hypot(p.x-end.x,p.y-end.y);
    while(pending.size) {
      let current=null, best=Infinity;
      for(const k of pending) { const score=scores.get(k)+heuristic({x:k%nav.cols,y:Math.floor(k/nav.cols)});if(score<best){best=score;current=k;} }
      if(current===last) {
        const path=[];let k=last;
        while(k!==first) {path.push({x:(k%nav.cols+.5)*nav.cell,y:(Math.floor(k/nav.cols)+.5)*nav.cell});k=parents.get(k);}
        return path.reverse();
      }
      pending.delete(current);
      const x=current%nav.cols,y=Math.floor(current/nav.cols);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
        if(!open(nav,x+dx,y+dy) || (dx&&dy&&(!open(nav,x+dx,y)||!open(nav,x,y+dy)))) continue;
        const next=(y+dy)*nav.cols+x+dx, g=scores.get(current)+Math.hypot(dx,dy);
        if(g>=(scores.get(next)??Infinity)) continue;
        scores.set(next,g);parents.set(next,current);pending.add(next);
      }
    }
    return [];
  }
  function create(scenes) {
    let scene=scenes[0], route=[], zoom=1;
    const images={};
    if(typeof Image!=='undefined') for(const s of scenes) {const im=new Image();im.src=s.background;images[s.id]=im;}
    const spawn=()=>{const c=nearest(scene.collision,scene.spawn,50);return{x:(c.x+.5)*scene.collision.cell,y:(c.y+.5)*scene.collision.cell};};
    function switchScene(id){const next=scenes.find(s=>s.id===id);if(!next)return null;scene=next;route=[];return spawn();}
    function camera(player,w,h) {
      zoom=w<600?.7:.9;
      const axis=(p,size,visible)=>size<=visible?size/2:Math.max(visible/2,Math.min(size-visible/2,p));
      return {x:axis(player.x,scene.width,w/zoom),y:axis(player.y,scene.height,h/zoom)};
    }
    function project(point,cam,w,h){return{x:w/2+(point.x-cam.x)*zoom,y:h/2+(point.y-cam.y)*zoom};}
    function unproject(point,cam,w,h){return{x:cam.x+(point.x-w/2)/zoom,y:cam.y+(point.y-h/2)/zoom};}
    function destination(from,to){
      if(to.x<0||to.y<0||to.x>=scene.width||to.y>=scene.height) return null;
      route=findPath(scene.collision,from,to);return route.at(-1)||null;
    }
    function step(player,seconds){
      let distance=230*Math.min(.05,Math.max(0,seconds));
      while(route.length&&distance>0) {
        const to=route[0], dx=to.x-player.x,dy=to.y-player.y,d=Math.hypot(dx,dy);
        if(d<=distance){player.x=to.x;player.y=to.y;distance-=d;route.shift();}
        else{player.x+=dx/d*distance;player.y+=dy/d*distance;distance=0;}
      }
      return !route.length;
    }
    function draw(ctx,cam,w,h) {
      ctx.fillStyle='#102e29';ctx.fillRect(0,0,w,h);
      const im=images[scene.id],p=project({x:0,y:0},cam,w,h);
      if(im?.complete&&im.naturalWidth)ctx.drawImage(im,p.x,p.y,scene.width*zoom,scene.height*zoom);
      else {ctx.fillStyle='#def1d8';ctx.font='18px sans-serif';ctx.fillText('Carregando cenário…',w/2-90,h/2-120);}
    }
    return {get scene(){return scene;},get zoom(){return zoom;},spawn,switchScene,camera,project,unproject,destination,step,draw,stop(){route=[];}, get path(){return route;}};
  }
  const api={open,nearest,findPath,create};root.MCWorld=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
