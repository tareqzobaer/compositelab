'use strict';
// Drawings for the Lecture 3 manufacturing animations. They follow the schematics on the slides.
// A scene returns the SVG for one moment, so the player can pause, scrub or jump to any step.
// Each scene is 600 units wide. "seconds" gives the length of each step.
const SCENES=(()=>{
const TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const seg=(x,a,b)=>clamp((x-a)/(b-a));
const ease=x=>x*x*(3-2*x);
const mix=(a,b,x)=>a+(b-a)*x;
const r=v=>Math.round(v*100)/100;
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
// Repeatable scatter, so a paused frame always looks the same.
const scatter=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};

const attrs=o=>Object.entries(o).map(([k,v])=>' '+k+'="'+(typeof v==='number'?r(v):v)+'"').join('');
const node=(name,cls,o,extra={})=>'<'+name+' class="'+cls+'"'+attrs(o)+attrs(extra)+'/>';
const rect=(cls,x,y,width,height,rx=0,extra)=>node('rect',cls,{x,y,width:Math.max(0,width),height:Math.max(0,height),rx},extra);
const circle=(cls,cx,cy,rad,extra)=>node('circle',cls,{cx,cy,r:Math.max(0,rad)},extra);
const line=(cls,x1,y1,x2,y2,extra)=>node('line',cls,{x1,y1,x2,y2},extra);
const path=(cls,d,extra)=>node('path',cls,{d},extra);
const points=p=>p.map(([x,y],i)=>(i?'L':'M')+r(x)+' '+r(y)).join('');
const shape=(cls,p,extra)=>path(cls,points(p)+'Z',extra);
const trace=(cls,p,extra)=>path(cls,points(p),extra);
const group=(body,{x=0,y=0,turn=0,scale=1,fade=1}={})=>fade<=0||!body?'':
  '<g transform="translate('+r(x)+' '+r(y)+') rotate('+r(turn)+')'+(scale===1?'':' scale('+r(scale)+')')+'"'+(fade<1?' opacity="'+r(fade)+'"':'')+'>'+body+'</g>';
// Blend between two theme colors, for example wet resin turning into cured composite.
const blend=(from,to,x)=>({style:'fill:color-mix(in srgb,var(--'+to+') '+Math.round(clamp(x)*100)+'%,var(--'+from+'))'});

const words=(x,y,str,anchor='middle',cls='')=>'<text class="'+cls+'" x="'+r(x)+'" y="'+r(y)+'" text-anchor="'+anchor+'">'+
  str.split('\n').map((s,i)=>i?'<tspan x="'+r(x)+'" dy="1.15em">'+s+'</tspan>':s).join('')+'</text>';
// A label with a leader line to the part it names.
function label(x,y,str,tx,ty,anchor='middle'){
  const inset=anchor==='start'?22:anchor==='end'?-22:0,lines=str.split('\n').length;
  const from=ty>y+12?[x+inset,y+6+(lines-1)*19]:ty<y-24?[x+inset,y-19]:[x+(anchor==='start'?-5:5),y-5];
  return line('lead',from[0],from[1],tx,ty)+circle('leadDot',tx,ty,2.2)+words(x,y,str,anchor);
}
function arrow(x1,y1,x2,y2,cls='push'){
  const a=Math.atan2(y2-y1,x2-x1),bx=x2-9*Math.cos(a),by=y2-9*Math.sin(a),nx=5*Math.sin(a),ny=-5*Math.cos(a);
  return line(cls,x1,y1,bx,by)+shape(cls+'Head',[[x2,y2],[bx+nx,by+ny],[bx-nx,by-ny]]);
}
// Box from a flow chart on the slides.
const box=(x,y,w,h,str,on=1,rx=3)=>rect('chartBox',x-w/2,y-h/2,w,h,rx,{style:'fill:color-mix(in srgb,var(--soft) '+Math.round(on*100)+'%,var(--matrix))'})+
  words(x,y+4.5-(str.split('\n').length-1)*8,str,'middle','small');

const roller=(x,y,rad,turns,cls='steel')=>circle(cls,x,y,rad)+
  group(line('spoke',-rad*.6,0,rad*.6,0)+line('spoke',0,-rad*.6,0,rad*.6),{x,y,turn:turns*360});
function handRoller(x,y,angle,turns,fade=1){
  const handle=line('rod',0,0,0,-48)+rect('handle',-4,-76,8,32,4);
  return group(group(handle,{turn:angle})+roller(0,0,13,turns,'rollerBody')+circle('steel',0,0,3),{x,y,fade});
}
const spool=(x,y,rad,turns,cls='wound')=>circle(cls,x,y,rad)+circle('ring',x,y,rad*.78)+roller(x,y,rad*.42,turns);
// Herringbone package used for continuous fiber on several slides.
const fiberPack=(x,y,w,h)=>rect('dry',x,y,w,h)+list(Math.floor(h/9),i=>
  path('strand','M'+x+' '+(y+i*9)+'L'+(x+w/2)+' '+(y+9+i*9)+'L'+(x+w)+' '+(y+i*9)))+line('strand',x+w/2,y,x+w/2,y+h);
// Draw the first part of a route, then moving marks once material runs along all of it.
const grow=(cls,p,q)=>q<=0?'':trace(cls,p,q<1?{pathLength:1,'stroke-dasharray':r(q*1000)/1000+' 2'}:{});
// Marks fixed to the material. moved is the distance it has traveled along the route.
const flow=(p,moved,cls='')=>p.length?trace('flow '+cls,p,{'stroke-dashoffset':-(moved%210)}):'';
const feed=(cls,p,q,t,speed=36)=>grow(cls,p,q)+(q>=1?flow(p,t*speed):'');

const heat=(x,y,w,n,t,fade=1)=>group(list(n,i=>{
  const q=(t*.55+i*.37)%1;
  return path('wave','M'+r(x+w*(i+.5)/n)+' '+r(y-q*14)+'q5 -5 0 -10t0 -10',{opacity:Math.sin(q*Math.PI)});
}),{fade});
const vapor=(x,y,w,n,t,fade=1)=>group(list(n,i=>{
  const q=(t*.35+scatter(i))%1;
  return circle('vapor',x+w*scatter(i+40)+5*Math.sin(q*6+i),y-q*52,2+q*4,{opacity:Math.sin(q*Math.PI)*.8});
}),{fade});
const clock=(x,y,turns)=>circle('dial',x,y,20)+line('hand',x,y,x+14*Math.sin(turns*TAU),y-14*Math.cos(turns*TAU))+
  line('hand',x,y,x+9*Math.sin(turns*TAU/12),y-9*Math.cos(turns*TAU/12));

// Part of a line, by fraction of its length. Offset edges share the same corners, so layers stay aligned around a bend.
const measure=p=>{const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return l.map(v=>v/l[l.length-1])};
function pick(p,marks,u){
  let i=1;while(i<marks.length-1&&u>marks[i])i++;
  const q=(u-marks[i-1])/(marks[i]-marks[i-1]);
  return [mix(p[i-1][0],p[i][0],q),mix(p[i-1][1],p[i][1],q)];
}
const section=(p,marks,a,b)=>[pick(p,marks,a),...p.filter((_,i)=>marks[i]>a&&marks[i]<b),pick(p,marks,b)];
// Material running over rollers. A stop is [x, y] or [x, y, radius, turn], where turn is 1 for clockwise and -1 for
// counterclockwise. The route leaves and joins each roller along a tangent. at[i] is the distance to the middle of stop i.
function web(stops){
  const p=[],dist=[],at=[],pull=stops.map(([,,rad=0,turn=1])=>rad*turn);
  const heading=stops.slice(1).map(([x,y],i)=>{const [a,b]=stops[i];return Math.atan2(y-b,x-a)+Math.asin((pull[i]-pull[i+1])/Math.hypot(x-a,y-b))});
  const add=(x,y)=>{
    const last=p[p.length-1],step=last?Math.hypot(x-last[0],y-last[1]):0;
    if(!last||step>.01){dist.push((dist[dist.length-1]??0)+step);p.push([x,y])}
  };
  stops.forEach(([x,y,rad=0,turn=1],i)=>{
    const from=heading[i-1]??heading[i],to=heading[i]??from;
    let sweep=((to-from)*turn%TAU+TAU)%TAU;
    if(sweep>TAU-.01)sweep=0;
    const n=rad?Math.ceil(sweep/.25):0;
    for(let j=0;j<=n;j++){
      const a=from+turn*sweep*(n?j/n:0);
      add(x+pull[i]*Math.sin(a),y-pull[i]*Math.cos(a));
    }
    at.push(dist[dist.length-1]-rad*sweep/2);
  });
  const length=dist[dist.length-1],marks=dist.map(v=>v/length);
  return {at,length,cut:(a,b)=>{a=Math.max(0,a);b=Math.min(length,b);return b-a>.01?section(p,marks,a/length,b/length):[]}};
}
// Draw a stretch of the route as far as the leading end has reached, with marks that move with the material.
const run=(cls,route,a,b,lead,extra)=>{const p=route.cut(a,Math.min(b,lead));return p.length?trace(cls,p,extra)+flow(p,lead-Math.max(0,a)):''};
// Turns of a roller since the material reached it.
const rolled=(lead,at,rad)=>Math.max(0,lead-at)/(TAU*rad);
// Outer radius and turns of a roll after winding on a length of material.
function reel(core,thickness,length){
  const rad=Math.sqrt(core*core+Math.max(0,length)*thickness/Math.PI);
  return {rad,turns:(rad-core)/thickness};
}
// A flexible hose keeps its length and sags between its two ends.
function hose([x1,y1],[x2,y2],length){
  const curve=sag=>Array.from({length:17},(_,i)=>{const u=i/16;return [mix(x1,x2,u),mix(y1,y2,u)+4*sag*u*(1-u)]});
  const size=p=>p.reduce((sum,[x,y],i)=>i?sum+Math.hypot(x-p[i-1][0],y-p[i-1][1]):0,0);
  let low=0,high=length;
  for(let i=0;i<12;i++){const mid=(low+high)/2;if(size(curve(mid))<length)low=mid;else high=mid}
  return curve(low);
}
// Smooth motion through [time, value, rate] keys.
function motion(keys,time){
  let i=1;while(i<keys.length-1&&time>keys[i][0])i++;
  const [t0,a,rateA]=keys[i-1],[t1,b,rateB]=keys[i],h=t1-t0,q=clamp((time-t0)/h);
  return mix(a,b,ease(q))+h*q*(1-q)*((1-q)*rateA-q*rateB);
}
// An open mold with sloping sides. d is the distance from the mold surface, u runs from 0 to 1 across it.
function openMold({mid,top,bottom,wide,narrow,sideways=false}){
  const k=(wide-narrow)/(bottom-top),s=Math.hypot(1,k),half=(y,d)=>wide-k*(y-top)-d*s;
  const edge=d=>[[mid-half(top,d),top],[mid-half(bottom-d,d),bottom-d],[mid+half(bottom-d,d),bottom-d],[mid+half(top,d),top]]
    .map(([x,y])=>sideways?[y,x]:[x,y]);
  const marks=measure(edge(0));
  return {edge,point:(u,d)=>pick(edge(d),marks,u),along:(d,a,b)=>section(edge(d),marks,a,b),
    strip:(d1,d2,a=0,b=1)=>b<=a?[]:[...section(edge(d1),marks,a,b),...section(edge(d2),marks,a,b).reverse()]};
}
const layer=(cls,p,extra)=>p.length?shape(cls,p,extra):'';

// Material laid on a turning cylinder. It touches down at the middle of the front, where it runs straight on from the
// free length above, and the front of the cylinder moves down. route(n) gives the axial position laid at turn n.
// Returns the visible stretches as [x, y, n] points, oldest first. bow shows the cylinder slightly from its right end.
function laid(route,now,end,y,radius,bow=0){
  const parts=[];
  for(let k=Math.ceil(now);k>=0;k--){
    const a=Math.max(0,now-k-.25),b=Math.min(end,now-k+.25);
    if(b-a<.001)continue;
    parts.push(Array.from({length:15},(_,i)=>{
      const n=mix(a,b,i/14),angle=TAU*(now-n+.25),x=route(n);
      return [x-bow*Math.sin(angle),y-radius(x,n)*Math.cos(angle),n];
    }));
  }
  return parts;
}

// Slab in oblique projection: front face, top and right side. Fibers run into the page (dots) or across it (lines).
function slab(cls,x,y,w,h,dx,dy,{fibers='',extra,dots=6,top=false}={}){
  const rad=Math.min(5,h*.36);
  let o=shape(cls,[[x,y],[x+dx,y-dy],[x+w+dx,y-dy],[x+w,y]],extra)+shape(cls+' shaded',[[x+w,y],[x+w+dx,y-dy],[x+w+dx,y-dy+h],[x+w,y+h]],extra)+rect(cls,x,y,w,h,0,extra);
  if(fibers==='dots')o+=list(dots,i=>circle('fiberEnd',x+w*(i+.5)/dots,y+h/2,rad));
  if(fibers==='lines')o+=line('fiberSide',x+3,y+h/2,x+w-3,y+h/2,{'stroke-width':rad*1.5})+
    list(4,i=>{const q=(i+.5)/4;return circle('fiberEnd',x+w+dx*q,y-dy*q+h/2,rad*.8)});
  if(top)o+=list(7,i=>{const a=x+w*(i+.5)/7;return fibers==='dots'?line('fiberSide',a+dx*.05,y-dy*.05,a+dx*.95,y-dy*.95,{'stroke-width':3}):
    i<4?line('fiberSide',x+4+dx*(i+.5)/4,y-dy*(i+.5)/4,x+w-4+dx*(i+.5)/4,y-dy*(i+.5)/4,{'stroke-width':3}):''});
  return o;
}

// Glass fiber production, slides 4 and 5.
function glassFiber({step,p,t,on,smooth}){
  const melt=smooth(1,.1,.8),draw=smooth(2,.05,.8),gather=smooth(4,0,.15),wind=on(4,.2,.72),dry=on(4,.74,1);
  const running=1-on(4,.72,.75),sized=on(3,.04,.36)*running;
  // Gravity feeds the filaments at first. Then the forming tube pulls them at the speed of its surface.
  const turns=7*wind,windTime=4.68,drawn=60*(t-windTime*wind)+TAU*38*turns;
  let o='';
  // Feedstock drops through the hopper into the furnace.
  const feedOn=step===0?1:step===1?1-on(1,0,.3):0;
  o+=shape('steel',[[185,26],[315,26],[315,52],[262,72],[262,82],[238,82],[238,72],[185,52]]);
  o+=group(list(34,i=>{
    const fall=(t*.5+scatter(i))%1,squeeze=seg(fall,.25,.6),x=250+mix((scatter(i+9)-.5)*110,(scatter(i+9)-.5)*16,squeeze),y=mix(6,84,fall);
    return i%3===0?circle('grainA',x,y,3):i%3===1?rect('grainB',x-3,y-3,6,6):shape('grainC',[[x,y-4],[x+4,y+3],[x-4,y+3]]);
  }),{fade:feedOn});
  o+=rect('steel',165,82,170,42,2);
  const level=step===0?mix(0,24,p):24;
  o+=rect('glow',170,120-level,160,level,0,blend('tool-edge','heat',melt*.9));
  o+=group(list(30,i=>circle('grainA',174+scatter(i+3)*152,118-scatter(i+5)*(level-5),2.6)),{fade:step===0?seg(level,4,10):1-melt});
  if(melt>0)o+=group(list(3,i=>trace('stir',[0,1,2,3,4,5,6,7,8].map(j=>[178+j*18,104+i*5+2.5*Math.sin(j*1.3+t*3+i)]))),{fade:melt*.7})+heat(172,82,156,6,t,step===1?melt:.35);
  // Show a sample of the orifices. Keep the filaments separate until after sizing.
  o+=rect('steel',171,124,158,8)+list(15,i=>circle('handle',177+i*146/14,130,1.8));
  if(draw>0){
    // A falling drop of glass starts each filament. Until they are gathered, the filaments run on out of view.
    const tip=mix(132,240,draw);
    o+='<defs><linearGradient id="cooling" gradientUnits="userSpaceOnUse" x1="0" y1="132" x2="0" y2="214"><stop class="hotStop"/><stop offset=".7" class="fiberStop"/><stop offset="1" class="fiberStop" stop-opacity="'+r(gather)+'"/></linearGradient></defs>';
    o+=group(list(15,i=>{
      const x=177+i*146/14,end=250+(i-7)*6*(1-gather),q=(Math.min(tip,214)-132)/82;
      return line('filament',x,132,mix(x,end,q),mix(132,214,q),{stroke:'url(#cooling)'})+
        (tip<214?circle('drop',mix(x,end,(tip-132)/82),tip,2.4,{...blend('heat','green',seg(tip,132,190)),opacity:1-seg(tip,190,214)}):'')+
        (draw>=1&&running?line('flow long',x,132,end,214,{'stroke-dashoffset':-(drawn+i*7)%30,opacity:mix(.5,.9,gather)}):'');
    }),{fade:mix(.3,1,running)});
  }
  if(gather>0)o+=group(rect('steel',243,214,14,12,1),{fade:gather*mix(.3,1,running)});
  // Sizing spray.
  // Parts that come later in the process stay faint until they are reached.
  o+=group(path('steel','M318 172L404 197Q398 210 402 216L313 188Z'),{fade:Math.max(.3,sized)});
  if(sized>0){
    o+=group(list(18,i=>{
      const q=(t*1.4+scatter(i))%1;
      return circle('drop',mix(312,mix(194,280,scatter(i+7)),q),mix(180,150+scatter(i+2)*52,q),1.8,{opacity:1-q*.6});
    }),{fade:sized});
  }
  // Strand wound on the forming tube, then dried. A guide just above the tube moves the strand from side to side.
  const barrel=x=>mix(25,42,Math.sqrt(clamp(1-((x-318)/103)**2)));
  const outline=(sign)=>Array.from({length:21},(_,i)=>{const x=215+i*10.3;return [x,310+sign*barrel(x)]});
  {
    const fade=Math.max(.3,on(4,0,.08)),cycle=TAU*.13;
    const route=n=>318+78*Math.sin(n*cycle-1.2),slope=78*cycle*Math.cos(turns*cycle-1.2);
    let tube=rect('steel',178,288,40,44,5)+rect('steel',418,288,36,44,5)+shape('tube',[...outline(-1),...outline(1).reverse()]);
    tube+=laid(route,turns,turns,310,barrel).map(q=>trace('towEdge',q)+trace('tow',q)).join('');
    const cx=route(turns),guide=cx+48*slope/(TAU*barrel(cx));
    if(gather===1&&running){
      const strand=[[250,226],[guide,262],[cx,310]],q=on(4,.15,.2);
      tube+=group(grow('fiber',strand,q)+(q>=1?flow(strand,drawn,'long'):'')+circle('ring',guide,262,4),{fade:running});
    }
    if(step===4&&dry>0)tube+=rect('oven',166,265,304,92,6)+heat(215,300,206,9,t,Math.sin(dry*Math.PI)**.4);
    o+=group(tube,{fade});
  }
  // Product forms.
  {
    const q=k=>Math.max(.3,on(5,k*.13,k*.13+.12));
    o+=group(line('chartLine',318,354,318,410),{fade:q(0)})+group(trace('chartLine',[[318,396],[100,396],[100,421]])+trace('chartLine',[[318,396],[510,396],[510,421]])+
      words(205,370,'Untwisted\nstrand','middle','small')+words(428,370,'Chopping\noperation','middle','small'),{fade:q(1)});
    o+=group(words(318,428,'Twisting of strand','middle','small')+box(100,436,134,30,'Roving')+box(510,436,134,30,'Chopped strand'),{fade:q(2)});
    o+=group(line('chartLine',318,436,318,452)+words(318,470,'Weaving','middle','small')+line('chartLine',318,478,318,504)+line('chartLine',100,451,100,504)+
      line('chartLine',510,451,510,458)+words(510,474,'Application of\nresin binder','middle','small')+line('chartLine',510,496,510,504),{fade:q(3)});
    o+=group(box(100,526,134,44,'Woven\nroving')+box(318,526,134,44,'Woven fabric')+box(510,526,134,44,'Chopped strand\nmat'),{fade:q(4)});
  }
  if(step===0)o+=label(338,30,'Glass feedstock',300,38,'start')+words(338,58,'sand, limestone, alumina','start','minor');
  if(step===1)o+=label(352,76,'Electrically heated\nfurnace',330,100,'start')+words(155,108,'About 1400 °C','end');
  if(step===2)o+=label(356,104,'Heated platinum\nalloy bushing',326,128,'start')+(draw>.5?label(158,176,'Glass filaments',216,170,'end'):'');
  if(step===3)o+=label(340,136,'Protective sizing\nwater or solvent based',350,184,'start');
  if(step===4)o+=p<.2?label(150,220,'Gathering',250,219,'end'):p<.74?label(390,228,'Glass strand wound\nonto a forming tube',385,274,'start'):label(390,228,'Oven drying removes\nwater or solvent',385,274,'start');
  return o;
}

// Hand lay-up, slide 6.
// The cup tips about its lip. The resin inside stays level with the lip, so less is left as the cup tips further.
function cup(x,y,tilt){
  const w=34,h=46,drop=w*Math.tan(tilt);
  const resin=drop<h?[[0,0],[0,h],[-w,h],[-w,drop]]:[[0,0],[0,h],[-h/Math.tan(tilt),h]];
  return group(trace('glass',[[0,0],[0,h],[-w,h],[-w,0]])+shape('stream',resin)+trace('outline',[[0,0],[0,h],[-w,h],[-w,0]]),{x,y,turn:tilt*360/TAU});
}
function handLayup({step,p,t,on,smooth}){
  const m=openMold({mid:300,top:170,bottom:262,wide:122,narrow:84}),T=9,base=7;
  const cured=smooth(3,0,.55),lift=-110*smooth(3,.64,1),raise=pts=>pts.map(([x,y])=>[x,y+lift]);
  const solid=blend('resin','ply-hi',cured);
  let o=shape('tool',[[120,170],...m.edge(0),[480,170],[480,318],[120,318]]);
  // Release agent, then gel coat.
  const release=on(0,.04,.44),gel=on(0,.52,.95);
  if(release>0)o+=trace('release',m.along(1,0,release));
  if(gel>0)o+=layer('gel',raise(m.strip(2,base,1-gel,1)));
  if(step===0&&p<.98){
    const u=p<.48?release:1-gel,[x,y]=m.point(u,p<.48?2:base);
    o+=group(rect('bristle',-7,-14,14,14,2)+rect('steel',-9,-22,18,9,2)+rect('handle',-3.5,-66,7,45,3),{x,y,turn:12});
  }
  // A ply is lowered as a flat sheet, then takes the shape of the mold.
  const ply=(i,drop,wet)=>{
    if(drop<=0)return '';
    const d=base+i*T;let pts;
    if(drop>=1)pts=raise(m.strip(d,d+T));
    else{
      const side=q=>Array.from({length:25},(_,j)=>{const u=j/24,[x,y]=m.point(u,q);return [mix(300+(u-.5)*330,x,drop),mix(96-(q-d),y,drop)]});
      pts=[...side(d),...side(d+T).reverse()];
    }
    let s=layer('dry',pts);
    if(drop>=1){
      if(wet>0)s+=layer('wet',raise(m.strip(d,d+T,0,wet)),solid);
      s+=trace('strand',raise(m.along(d+T*.5,0,1)));
    }
    return s;
  };
  const drop=[smooth(1,.03,.38),smooth(2,.36,.47),smooth(2,.68,.79)];
  const wet=[on(1,.5,.95),on(2,.47,.55),on(2,.79,.87)];
  const rolls=[on(2,.02,.34),on(2,.55,.67),on(2,.87,.99)];
  const across=i=>.5-.48*Math.cos(rolls[i]*(i?Math.PI:TAU));
  o+=drop.map((d,i)=>ply(i,d,wet[i])).join('');
  // Air pockets leave as the roller passes.
  if(wet[0]>=1&&step<3)o+=list(9,i=>{
    const u=.08+i*.105,passed=rolls[0]>=.5?1:seg(across(0)-u,0,.12),[x,y]=m.point(u,base+3+scatter(i)*3);
    return passed>=1?'':circle('air',x,y-passed*26,2.6+passed,{opacity:1-passed});
  });
  const pouring=wet.findIndex(q=>q>0&&q<1);
  if(pouring!==-1){
    const [x,y]=m.point(wet[pouring],base+T*(pouring+1));
    o+=trace('resinLine',Array.from({length:13},(_,i)=>{const q=i/12;return [x-9*(1-q),mix(66,y-2,q*q)]}))+cup(x-9,66,mix(.5,1.25,wet[pouring]))+words(x-26,22,'Resin');
  }
  if(step===2){
    const active=rolls.findIndex(q=>q>0&&q<1);
    if(active>=0){
      const u=across(active),[x,y]=m.point(u,base+T*(active+1)+13);
      o+=handRoller(x,y,16-32*u,4*u)+words(300,62,'Hand roller');
    }
  }
  if(step===0)o+=p<.48?label(300,96,'Release agent',...m.point(.42,2)):label(300,96,'Gel coat',...m.point(.62,5));
  if(step===0)o+=words(300,298,'Contact mold');
  if(step===1&&p<.42)o+=words(300,mix(78,40,drop[0]),'Reinforcement');
  if(step===2&&p<.1)o+=label(20,110,'Trapped air',...m.point(.71,base+4),'start');
  if(step===2&&p>.36&&p<.47)o+=words(300,60,'Second layer');
  if(step===2&&p>.68&&p<.79)o+=words(300,60,'Third layer');
  if(step===3)o+=p<.6?clock(300,62,t*.8)+words(300,112,'Cures at room temperature'):
    label(590,60,'Laminate',402,150+lift+30,'end')+label(300,298,'Smooth face from the mold',300,262+lift-3);
  return o;
}

// Spray-up, slide 8.
function sprayUp({step,p,t,on,smooth}){
  const m=openMold({mid:150,top:455,bottom:492,wide:104,narrow:84,sideways:true}),base=5;
  const cured=smooth(3,.05,.8),passes=on(1,.06,1)*3,squeeze=mix(1,.7,ease(on(2,.02,.95))),full=21;
  const solid=blend('resin','ply-hi',cured);
  let o=shape('tool',[[455,24],...m.edge(0),[455,276],[545,276],[545,24]])+layer('gel',m.strip(0,base));
  // Laminate position under the spray. The gun turns about its wrist to follow it.
  const aimAt=q=>{const k=Math.min(2,Math.floor(q));return k%2?1-q+k:q-k};
  const pass=Math.min(2,Math.floor(passes)),aim=aimAt(passes),wrist=[235,150];
  const target=u=>m.point(clamp(u),base+(pass+.5)*full/3);
  const angleAt=u=>{const [x,y]=m.point(clamp(u),base+10);return Math.atan2(y-wrist[1],x-wrist[0])},turn=angleAt(aim);
  const place=(x,y,a=turn)=>[wrist[0]+x*Math.cos(a)-y*Math.sin(a),wrist[1]+x*Math.sin(a)+y*Math.cos(a)];
  // Supply lines. Fixed pipes end in short flexible hoses, so the gun can turn.
  const pipes=[[[51,232],[51,97],[178,97]],[[113,232],[113,150],[178,150]],[[175,232],[175,203],[184,203]]].map((q,i)=>{
    const a=q[2],b=place(-4,(i-1)*40),c=place(-24,(i-1)*40),bend=[a[0]+22,a[1]];
    return [...q,...Array.from({length:8},(_,j)=>{const v=(j+1)/8,w=1-v;return [0,1].map(k=>w*w*w*a[k]+3*w*w*v*bend[k]+3*w*v*v*c[k]+v*v*v*b[k])})];
  });
  const resinOn=on(1,0,.06),roving=on(0,.04,.5),gunOut=on(2,0,.08),show=1-gunOut*.65;
  let gun=rect('tank',30,232,42,58,2)+rect('tank',154,232,42,58,2)+fiberPack(92,232,42,58)+pipes.map(q=>trace('pipe',q)).join('');
  gun+=pipes.map((q,i)=>i===1?(step===1||step===0?feed('fiber',q,roving,t,50):trace('fiber',q)):step===1?feed('resinLine',q,resinOn,t,50):step>1?trace('resinLine',q):'').join('');
  // The two chopper wheels turn toward each other and drive the roving out at the speed it is fed.
  const spin=step===1?t*50/(TAU*10):0;
  gun+=group(rect('steel',-3,-40,6,80)+[-1,1].map(k=>group(rect('gun',-10,-8,30,16,2),{y:k*40,turn:-k*14})).join('')+rect('gun',-8,-10,26,20,2)+
    [-1,1].map(k=>group(list(8,j=>line('blade',0,0,10*Math.cos(j*TAU/8),10*Math.sin(j*TAU/8)))+circle('gun',0,0,5),{x:29,y:k*10,turn:k*spin*360})).join(''),{x:wrist[0],y:wrist[1],turn:turn*360/TAU});
  o+=group(gun,{fade:show});
  // Laminate built from resin and randomly oriented chopped fiber.
  if(step>=1){
    for(let k=0;k<3;k++){
      const c=clamp(passes-k);if(c<=0)continue;
      const d=base+k*full/3*squeeze,h=full/3*squeeze;
      o+=layer('wet',k%2?m.strip(d,d+h,1-c,1):m.strip(d,d+h,0,c),solid);
    }
    o+=list(110,i=>{
      const k=i%3,u=.015+.97*scatter(i),c=clamp(passes-k);
      if(k%2?u<1-c:u>c)return '';
      const [x,y]=m.point(u,base+(k+.2+.6*scatter(i+300))*full/3*squeeze),a=scatter(i+600)*Math.PI;
      return line('chip',x-4*Math.cos(a),y-4*Math.sin(a),x+4*Math.cos(a),y+4*Math.sin(a));
    });
    if(step<3)o+=list(7,i=>{
      const u=.12+i*.125,gone=seg(.5-.44*Math.cos(on(2,.06,.51)*Math.PI),u,u+.06),c=clamp(passes-1);
      if(u<1-c||gone>=1)return '';
      const [x,y]=m.point(u,base+full*.45*squeeze+gone*20);return circle('air',x,y,2.6,{opacity:1-gone});
    });
  }
  if(step===1&&resinOn===1&&passes<3){
    const edge=Array.from({length:13},(_,i)=>target(aim+(i-6)*.024));
    o+=[-1,1].map(k=>shape('mist',[place(21,k*33),...edge,place(20,k*37)],{opacity:.32})).join('');
    // Each chopped strand flies straight from where the gun pointed when it was cut.
    o+=list(46,i=>{
      const q=(t*2.6+scatter(i+80))%1,cutAt=passes-q*3/(2.6*8.46);
      if(cutAt<0)return '';
      const u=aimAt(cutAt),[sx,sy]=place(42,0,angleAt(u)),[tx,ty]=target(u+(scatter(i+20)-.5)*.27);
      const x=mix(sx,tx,q),y=mix(sy,ty,q),a=scatter(i+50)*Math.PI+t*3;
      return line('chip',x-4*Math.cos(a),y-4*Math.sin(a),x+4*Math.cos(a),y+4*Math.sin(a));
    });
    o+=label(236,34,'Chopped roving',...place(66,0));
  }
  if(step===2){
    const u=.5-.44*Math.cos(on(2,.06,.96)*TAU),[x,y]=m.point(u,base+full*squeeze+13);
    o+=handRoller(x,y,-90+30*(u-.5),-3*u,gunOut);
  }
  if(step===0)o+=label(134,318,'Continuous strand roving',113,291)+label(300,258,'Chopper / spray gun',...place(29,10));
  if(step===1)o+=words(113,322,'Catalyzed resin')+line('lead',78,306,53,292)+line('lead',148,306,173,292)+label(400,26,'Laminate',...m.point(.05,base+3))+label(500,308,'Contact mold',515,277);
  if(step===2)o+=label(330,300,'Roller densifies the layers',...m.point(.93,base+12));
  if(step===3)o+=clock(330,116,t*.8)+words(330,170,'Curing')+label(400,308,'Gel coat',...m.point(.97,2));
  return o;
}

// Prepreg manufacturing line, slide 10. The whole line moves together: "lead" is how far the front of the fiber has come.
function prepregLine(frame){
  if(frame.step>=4)return autoclave(frame);
  const {step,t,on}=frame;
  const packs=[[38,232],[84,236],[130,240]];
  const threaded=roll=>web([[222,220],[258,226,6],[270,290,6,-1],[304,290,6,-1],[316,64,6],[402,64,6],[414,252,6,-1],[458,252,6,-1],[493,224,6],[548,234,roll]]);
  const base=threaded(12),[,r1,dip,r3,r4,r5,r6,r7,r8]=base.at,end=base.length,meter=r3+62,exit=r5+120;
  const lead=-184+(184+r1)*on(0,.03,1)+(meter-r1)*on(1)+(exit-meter)*on(2)+(end-exit+250)*on(3);
  const take=reel(12,5,lead-end),route=threaded(take.rad);
  let o='';
  // Fiber packages and collimator.
  packs.forEach(([x,y])=>o+=spool(x,y,17,(lead+184)/(TAU*17)));
  packs.forEach(([x,y],i)=>{const q=web([[x,y,17],[170,215+i*5],[222,220]]);o+=run('fiber',q,0,q.length,lead+q.length)});
  o+=rect('steel',166,205,58,32,2)+list(3,i=>line('spoke',172,213+i*8,218,213+i*8));
  // Resin solution.
  o+=rect('bath',240,266,94,44,2)+rect('stream',242,278,90,31,1,{opacity:.75});
  // The metering device scrapes off the excess resin. The heating elements then partially cure the rest.
  const cured=x=>({style:'stroke:color-mix(in srgb,var(--resin) '+(100-x)+'%,var(--ply-hi))'});
  o+=run('fiber',route,0,dip,lead)+run('resinLine thick',route,dip,meter,lead);
  o+=roller(258,226,6,rolled(lead,r1,6))+roller(270,290,6,-rolled(lead,dip,6))+roller(304,290,6,-rolled(lead,r3,6));
  const glow=step===2?1:step>2?.55:0;
  o+=[[291,92],[389,92]].map(([x,y])=>rect('steel',x,y,38,92,2)+rect('glow',x+4,y+4,30,84,1,{fill:'var(--heat)',opacity:.3*glow})).join('');
  o+=run('resinLine',route,meter,r4-60,lead)+run('resinLine',route,r4-60,r5+60,lead,cured(22))+run('resinLine',route,r5+60,end+99,lead,cured(50));
  o+=shape('steel',[[299,216],[307,228],[299,240]])+shape('steel',[[321,216],[313,228],[321,240]]);
  if(glow)o+=heat(291,176,38,3,t,glow)+heat(389,176,38,3,t+1,glow)+heat(291,130,38,3,t+2,glow)+heat(389,130,38,3,t+3,glow);
  o+=roller(316,64,6,rolled(lead,r4,6))+roller(402,64,6,rolled(lead,r5,6))+roller(414,252,6,-rolled(lead,r6,6))+roller(458,252,6,-rolled(lead,r7,6))+roller(493,224,6,rolled(lead,r8,6));
  // Release film meets the prepreg on the take-up roll, where both surfaces move the same way.
  const film=web([[545,140,15],[573,131,6],[548,234,take.rad]]),fed=lead-end+film.length,supply=15-3*clamp(fed/330);
  o+=run('film',film,0,film.length,step===3?fed:0)+spool(545,140,supply,step===3?Math.max(0,fed)/(TAU*15):0,'filmRoll')+roller(573,131,6,step===3?rolled(fed,film.at[1],6):0);
  o+=(lead>end?circle('prepregRoll',548,234,take.rad)+list(Math.floor((take.rad-12)/4),i=>circle('ring',548,234,14+i*4)):circle('steel',548,234,12))+roller(548,234,8,take.turns);
  if(step===0)o+=label(84,284,'Fiber package',84,256)+label(196,176,'Fiber collimator',196,204);
  if(step===1)o+=words(287,332,'Resin solution')+label(268,184,'Metering device',303,224,'end');
  if(step===2)o+=words(359,34,'Controlled heating elements')+(on(2)>.87?words(407,214,'Partially cured','middle','small'):'');
  if(step===3)o+=label(590,84,'Back-up material\n(release film)',548,124,'end')+words(539,288,'Take-up\nroll');
  return o;
}

// A section through a flat lay-up. The bag stays sealed to the tool during the cure.
function autoclave({step,p,t,on,smooth}){
  const bag=on(5,.03,.22),vac=smooth(5,.26,.88),vessel=on(6,0,.12);
  const load=smooth(6,.14,.28)*(1-smooth(6,.87,.98));
  const hot=smooth(6,.18,.36)*(1-smooth(6,.69,.94)),cure=smooth(6,.35,.72);
  const h=16-3*vac-2*cure,base=218,top=base-3*h;
  let o=group(rect('steel',46,54,508,228,80)+rect('glass',58,66,484,204,68)+
    rect('oven',60,68,480,200,66,{opacity:hot})+rect('steel',160,236,12,30)+rect('steel',428,236,12,30)+heat(140,126,320,10,t,hot)+heat(140,269,320,10,t+1,hot),{fade:vessel});
  o+=rect('steel',106,220,388,16,3)+rect('gel',116,base,368,2);
  for(let i=0;i<3;i++){
    const q=clamp(on(4)*3-i),drop=ease(seg(q,0,.48)),roll=seg(q,.48,.96);
    const y=base-(i+1)*h-86*(1-drop);
    if(!drop)continue;
    const fibers=i===1?line('fiberSide',176,y+h/2,424,y+h/2,{'stroke-width':3}):
      list(18,j=>circle('fiberEnd',178+j*14.3,y+h/2,2.7));
    o+=group(rect('wet',170,y,260,h,1,blend('resin','ply-hi',cure))+fibers,{fade:seg(drop,0,.2)});
    if(step===4&&q<1){
      o+=list(6,j=>circle('air',193+j*42,y+h-1,3*(1-seg(roll,j/6,(j+1)/6))));
      if(drop===1)o+=handRoller(183+234*roll,y-13,12,3*roll);
      o+=words(300,34,'Ply '+(i+1)+'  ·  '+(i===1?'90°':'0°'));
    }
  }
  if(step===4){
    if(p===1)o+=words(300,34,'Example lay-up  ·  0° / 90° / 0°');
    return o+label(146,292,'Release agent',146,219)+label(410,292,'Tool plate',410,232);
  }
  const roof=top-12-42*(1-vac),port=408,tube=hose([port,roof-8],[567,86],182);
  o+=group(rect('foil',161,top-7,278,7,2)+
    path('bag','M126 218 Q144 '+roof+' 170 '+roof+' H430 Q456 '+roof+' 474 218Z')+
    rect('handle',121,211,16,8,2)+rect('handle',463,211,16,8,2)+
    trace('hoseWide',tube)+rect('steel',port-7,roof-8,14,10,2)+circle('dial',567,69,17)+
    line('hand',567,69,567+12*Math.cos(3.5*vac),69-12*Math.sin(3.5*vac)),{fade:bag});
  if(step===5){
    o+=group(label(156,53,'Vacuum bag',188,roof)+label(438,42,'Vacuum port',port,roof-3)+
      label(290,292,'Breather layer',280,top-4),{fade:bag});
    if(vac>0&&vac<1)o+=list(7,i=>{const [x,y]=pick(tube,measure(tube),(t*.35+i/7)%1);return circle('air',x,y,2)});
  }else{
    // Gas pressure acts on every side of the bag.
    o+=group(list(4,i=>arrow(196+i*62,104,196+i*62,roof-5))+arrow(88,196,130,196)+arrow(512,196,470,196),{fade:load})+
      words(300,33,'Autoclave')+words(300,318,p<.18?'Bagged lay-up':p<.69?'Heat and pressure':p<.95?'Gradual cooling':'Cured laminate');
  }
  return o;
}

// Filament winding, slide 13. The helical and hoop layers follow the vessel on slide 14.
// One sweep along the mandrel: distance and rate per turn after n turns. The band turns back gradually at each end.
function sweep(n,pitch,total,turnaround){
  const half=turnaround/2;
  return n<half?[pitch*n*n/turnaround,2*pitch*n/turnaround]:n>total-half?
    [pitch*(total-half)-pitch*(total-n)**2/turnaround,2*pitch*(total-n)/turnaround]:[pitch*(n-half/2),pitch];
}
// Four helical sweeps, then one hoop sweep that advances by the width of the band each turn.
const winding=(()=>{
  const from=135,travel=270,band=14,sweeps=4,each=2.75,end=.9,helical=sweeps*each,hoop=travel/band+.25;
  return {band,helical,total:helical+hoop,at(n){
    if(n>=helical){const [x,rate]=sweep(Math.min(hoop,n-helical),band,hoop,.5);return [from+x,rate]}
    const k=Math.floor(n/each),[x,rate]=sweep(n-k*each,travel/(each-end/2),each,end);
    return k%2?[from+travel-x,-rate]:[from+x,rate];
  }};
})();
const ribbon=(left,right)=>shape('band',[...left,...right.slice().reverse()])+trace('bandEdge',left)+trace('bandEdge',right);
function filamentWinding({step,p,t,on,smooth}){
  const y=246,R=33,bow=7,around=TAU*R,payout=112,{band,helical,total}=winding;
  // The mandrel turns throughout winding and keeps turning in the oven so the resin does not sag.
  const wound=motion([[0,0,0],[7,2.75,.6],[15,helical,1.5],[25,total,0]],7*on(1)+18*on(2)),turned=wound+1.5*smooth(3,.04,.56);
  const [contact,rate]=winding.at(wound),cured=smooth(3,.12,.5),clear=smooth(3,.6,.68),away=smooth(3,.7,1);
  const supply=1-on(3,0,.05),oven=Math.min(on(3,.05,.12),1-on(3,.54,.6));
  const layers=n=>R+.5+1.8*Math.min(1,n/helical)+1.7*seg(n,helical,helical+1),wall=layers(total);
  const colors='--towColor:color-mix(in srgb,var(--ply-hi) '+Math.round(cured*100)+'%,color-mix(in srgb,var(--resin) 82%,var(--green)))';
  // A tangent from the mandrel sets the payout position, so the carriage leads the band and passes it at each end.
  const eye=contact-bow+rate*(y-payout)/around;
  const shift=-500*away,left=100+shift,right=440+shift,face=412;
  let o=rect('steel',8,306,584,8,1);
  // Drive and mandrel.
  if(clear)o+=group(rect('steel',118,y-R-18,9,78+R)+[190,350].map(x=>shape('steel',[[x-18,306],[x+18,306],[x+11,y+wall],[x-11,y+wall]])).join(''),{fade:clear});
  o+=rect('steel',14+shift,204,44,102,3)+rect('steel',58+shift,226,14,40,2)+rect('steel',72+shift,y-6,34,12);
  const ends=(x1,x2,cls,rad)=>path(cls,'M'+r(x1)+' '+(y-rad)+'H'+r(x2)+'a'+bow+' '+rad+' 0 0 1 0 '+2*rad+'H'+r(x1)+'a'+bow+' '+rad+' 0 0 1 0 '+-2*rad+'Z');
  // Lines along the mandrel and spokes on its end show the rotation.
  const lines=(x1,x2)=>list(4,k=>{
    const a=(turned+k/4)*TAU,dx=-bow*Math.sin(a),dy=-R*Math.cos(a);
    return Math.sin(a)>0?line('spoke',x1+dx,y+dy,x2+dx,y+dy,{opacity:.45*Math.sin(a)}):'';
  });
  const endFace=node('ellipse','tube shaded',{cx:right,cy:y,rx:bow,ry:R})+list(4,k=>{
    const a=(turned+k/4)*TAU;return line('spoke',right,y,right-bow*.8*Math.sin(a),y-R*.8*Math.cos(a));
  })+rect('steel',right,y-6,40,12);
  o+=ends(left,right,'tube',R)+lines(left,right)+endFace;
  if(step<3)o+=path('push','M462 '+(y-20)+'A7 20 0 0 0 462 '+(y+20),{style:'fill:none'})+shape('pushHead',[[472,y+21],[461,y+14],[462,y+26]]);
  // Tailstock. It backs away before the mandrel is withdrawn.
  o+=group(shape('steel',[[476,y],[492,y-11],[492,y+11]])+rect('steel',492,212,36,94,3),{x:56*clear});
  // The band is drawn as a flat strip, so it narrows toward the edges of the mandrel and never sticks out past them.
  const strip=laid(n=>winding.at(n)[0],turned,wound,y,(x,n)=>layers(n),bow).map(q=>{
    const width=([, ,n])=>band*1.03*Math.hypot(1,winding.at(n)[1]/around)/2;
    const edge=s=>q.map(v=>[v[0]+s*width(v),v[1]]);
    return ribbon(edge(-1),edge(1))+trace('bandFiber',edge(-.4))+trace('bandFiber',edge(.4));
  }).join('');
  o+='<g style="'+colors+'">'+(cured>0?group(ends(128,face,'band',wall),{fade:cured}):'')+strip+'</g>';
  if(cured>0){
    // End of the finished tube, with the mandrel or the hollow bore inside it.
    let end=node('ellipse','cured',{cx:face,cy:y,rx:bow*wall/R,ry:wall});
    if(right>face)end+=path('tube','M'+face+' '+(y-R)+'H'+r(right)+'V'+(y+R)+'H'+face+'a'+bow+' '+R+' 0 0 1 0 '+-2*R+'Z')+lines(face,right)+endFace;
    else end+=node('ellipse','hollow',{cx:face,cy:y,rx:bow,ry:R})+(right+40>face?rect('steel',face,y-6,right+40-face,12):'');
    o+=group(end,{fade:cured});
  }
  if(supply>0){
    // Fiber runs from a fixed spool through the bath on the carriage. All of it moves at the speed of the mandrel surface.
    const route=web([[574,28,16,-1],[eye+58,30,7,-1],[eye+34,64,7,1],[eye+7,30,7,-1],[eye,payout],[contact-bow,y]]);
    const [,entry,dip,exit,ring]=route.at,lay=n=>Math.min(n,helical)*Math.hypot(around,105)+Math.max(0,n-helical)*around;
    const lead=step===0?route.length*on(0,.05,.9):route.length+lay(wound),reached=Math.min(lead,route.length);
    let c=rect('steel',8,88,584,5,1)+rect('steel',571,28,6,60)+spool(574,28,16,-lead/(TAU*16));
    c+=rect('steel',eye+56,30,4,56)+rect('steel',eye+5,30,4,56)+rect('steel',eye-44,84,118,13,2);
    c+=rect('bath',eye+13,46,57,36,2)+rect('stream',eye+15,56,53,24,1,{opacity:.68});
    c+=arrow(eye-50,104,eye-76,104,rate<0||!rate?'push':'pushFaint')+arrow(eye+80,104,eye+106,104,rate>0||!rate?'push':'pushFaint');
    c+=trace('fiber supply',route.cut(0,Math.min(dip,reached)))+'<g style="'+colors+'">'+trace('wetTow',route.cut(dip,Math.min(ring,reached)));
    // Below the payout ring the band turns flat against the mandrel.
    const q=seg(reached,ring,route.length),half=band*1.03*Math.hypot(1,rate/around)/2;
    if(q>0){
      const x=mix(eye,contact-bow,q),depth=mix(payout,y,q),w=mix(2.5,half,q);
      c+=ribbon([[eye-2.5,payout],[x-w,depth]],[[eye+2.5,payout],[x+w,depth]]);
    }
    c+='</g>'+flow(route.cut(0,reached),lead,'long');
    // One spoke each, because a cross would seem to turn backward at this speed.
    c+=[[58,30,entry,-1],[34,64,dip,1],[7,30,exit,-1]].map(([x,top,at,way])=>circle('steel',eye+x,top,7)+
      group(line('spoke',0,0,0,-5),{x:eye+x,y:top,turn:way*rolled(lead,at,7)*360})).join('');
    c+=rect('steel',eye-9,payout-10,18,10,3);
    o+=group(c,{fade:supply});
  }
  if(oven>0)o+=group(rect('oven',84,188,372,114,6)+heat(100,300,340,12,t)+heat(100,224,340,12,t+3),{fade:oven});
  if(step===0)o+=label(262,62,'Resin bath',eye+66,64,'start')+words(574,66,'Fiber','middle','small')+(p>.88?label(190,168,'Impregnated tow',eye+5,160,'start'):'');
  if(step===1)o+=words(8,36,'Traversing\ncarriage','start')+words(270,333,'Rotating mandrel');
  if(step===2)o+=words(270,333,wound<helical?'Helical windings cross over':'Hoop windings lie side by side');
  if(step===3)o+=p<.6?words(270,174,'Oven cure'):words(270,174,away<1?'Withdraw the mandrel':'Mandrel removed')+(right<face?label(462,190,'Hollow part',face+2,y-10,'start'):'');
  return o;
}

// Pultrusion, slide 15. Keep the line, belts and saw on the same time scale.
const pullSeconds=5,cutSeconds=9;
function pultrusion({step,t,on}){
  const y=165,v=30,first=1.1,cycle=2.5,saw=530,travel=.8,exit=422;
  const pulling=on(3)*pullSeconds,cutting=on(4)*cutSeconds;
  // The saw reaches the far face at phase zero. Its clamp tracks the same point on the profile.
  const now=cutting-first,phase=now-Math.round(now/cycle)*cycle;
  const since=phase<0?phase+cycle:phase;
  // One pull moves everything. "moved" is how far the front of the material has come, station by station.
  const moved=-14+122*on(0,.05,1)+92*on(1)+(exit-226)*on(2)+v*(pulling+cutting);
  const lead=step===4?saw+v*since:26+moved;
  // Mats and surfacing material unwind and join the rovings along a smooth curve.
  const joins=(x,top,rad,bend,at)=>[1,-1].map(k=>web([[x,y+k*(top-y),rad,k],[bend,y-k*18,14,-k],[at,y-k*4]]));
  const mats=joins(50,84,16,92,106),faces=joins(243,114,14,271,278);
  const joined=(cls,q,at)=>run(cls,q,0,q.length,q.length+26+moved-at);
  const ghost=k=>step>=k?1:.32;
  let o='<defs><linearGradient id="cureZone" gradientUnits="userSpaceOnUse" x1="326" y1="0" x2="412" y2="0"><stop class="resinStop"/><stop offset="1" class="curedStop"/></linearGradient></defs>';
  // Creels.
  o+=rect('dry',12,96,24,52)+rect('dry',12,182,24,52)+list(5,i=>line('strand',12,104+i*9,36,98+i*9)+line('strand',12,190+i*9,36,184+i*9));
  const matTurns=(moved+14)/(TAU*16);
  o+=trace('fiber wide',[[24,148],[24,y],[24,182]])+mats.map(q=>joined('fiber wide',q,106)).join('')+spool(50,84,16,matTurns)+spool(50,2*y-84,16,-matTurns);
  // Stations.
  o+=rect('steel',108,y-15,22,30)+rect('steel',124,y-26,7,52);
  o+=group(rect('bath',150,y-22,72,44,2)+rect('stream',154,y-18,64,36,1,{opacity:.55})+(step===1?list(12,i=>{
    const q=(t*.9+i/12)%1,up=i%2?1:-1;return circle('tank',160+(i%6)*11,y+up*mix(17,5,q),2,{opacity:1-q})}):''),{fade:ghost(1)});
  // Surfacing material, preformer and die.
  const faceTurns=Math.max(0,moved+26-278+faces[0].length)/(TAU*14);
  o+=group(faces.map(q=>joined('film',q,278)).join('')+spool(243,114,14,faceTurns,'filmRoll')+spool(243,2*y-114,14,-faceTurns,'filmRoll')+
    rect('steel',280,y-17,46,34)+rect('die',326,y-21,90,42)+rect('dieGap',280,y-5,136,10),{fade:ghost(2)});
  // Keep a single continuous profile through the guides, bath, die and puller.
  if(lead>26)o+=line('fiber core',26,y,Math.min(lead,152),y);
  if(lead>152)o+=line('resinLine core',152,y,Math.min(lead,326),y);
  if(lead>326)o+=line('coreEdge',326,y,lead,y)+line('core',326,y,lead,y,{stroke:'url(#cureZone)'});
  if(lead>26)o+=flow([[26,y],[lead,y]],moved);
  if(step>=2)o+=group(heat(328,y-24,86,6,t)+heat(328,y+50,86,6,t+2),{fade:step===2?1:.5});
  // Pull blocks grip the cured profile.
  const grip=on(3,.12,.28),gap=mix(9,0,grip),belt=v*(Math.max(0,pulling-.12*pullSeconds)+cutting);
  const block=side=>{
    const c=y+side*(21+gap),track=[];
    for(let i=0;i<10;i++){
      const s=(i*13.2+belt)%132;
      // Position on a belt with two straight runs and two rounded ends. The inner run moves with the profile.
      const [bx,by]=s<42.9?[437+s,side*-13]:s<66?[480+7*Math.sin((s-42.9)/23.1*Math.PI),side*-13*Math.cos((s-42.9)/23.1*Math.PI)]:s<108.9?[480-(s-66),side*13]:[437-7*Math.sin((s-108.9)/23.1*Math.PI),side*13*Math.cos((s-108.9)/23.1*Math.PI)];
      track.push(rect('tread',bx-4,c+by-2.5,8,5,1));
    }
    return track.join('')+rect('puller',432,c-10,53,20,10);
  };
  o+=group(block(-1)+block(1),{fade:ghost(3)});
  // The saw moves with the profile during each cut, so pulling never stops.
  let bladeX=saw-v*travel,bladeY=96;
  if(step===4){
    if(now>=0){
      const x=saw+3+since*v*2.1;
      if(x<600)o+=rect('cured',x,y-6,v*cycle-3,12)+line('strand',x+3,y,x+v*cycle-6,y);
    }
    bladeX=phase<=.25?saw+v*Math.max(-travel,phase):mix(saw+v*.25,bladeX,ease(seg(phase,.25,1)));
    const clampGap=9*(1-seg(phase,-travel,-.56)+seg(phase,.12,.25));
    o+=rect('steel',bladeX-15,y-13-clampGap,9,7)+rect('steel',bladeX-15,y+6+clampGap,9,7);
    bladeY=mix(96,y-13,ease(seg(phase,-.56,0))*(1-ease(seg(phase,0,.25))));
    if(bladeY+20>y-6&&phase<0)o+=list(6,i=>circle('chipDust',bladeX+(scatter(i+Math.floor(t*12))-.5)*18,y-4-scatter(i+9+Math.floor(t*12))*14,1.4));
  }
  o+=group(rect('steel',-9,-34,18,24,2)+shape('sawBlade',[[-7,-10],[7,-10],[7,8],[0,20],[-7,8]]),{x:bladeX,y:bladeY,fade:ghost(4)});
  if(step===0)o+=label(86,60,'Mat creels',62,76,'start')+label(8,274,'Roving creels',24,235,'start')+label(150,106,'Guide',129,138,'start');
  if(step===1)o+=label(186,250,'Resin impregnator',186,188);
  if(step===2)o+=words(243,80,'Surfacing material')+label(286,274,'Preformer',303,183)+label(382,80,'Forming and\ncuring die',372,143,'start');
  if(step===3)o+=label(458,250,'Pull blocks',458,204);
  if(step===4)o+=words(514,46,'Cut-off saw')+words(522,236,'Cut to length');
  return o;
}

// Resin transfer molding, slides 17 and 18.
function resinTransfer({step,p,t,on,smooth}){
  const closed=smooth(1,.1,.85)-smooth(4,.05,.5),up=-112*(1-closed),fill=on(2,.22,.92),cured=smooth(3,.2,.9),eject=smooth(4,.45,.95);
  const outer=[[258,262],[280,262],[305,322],[405,322],[430,262],[452,262]],inner=[[258,250],[288,250],[313,310],[397,310],[422,250],[452,250]];
  const marks=measure(outer),place=step===0?mix(-62,0,smooth(0,.25,.85)):-70*eject;
  const part=(cls,a,b,extra)=>shape(cls,[...section(outer,marks,a,b),...section(inner,marks,a,b).reverse()].map(([x,y])=>[x,y+place]),extra);
  const bore=(x,y,w,h)=>rect('bore',x,y,w,h);
  let o='';
  // Lower mold with its heating arrangement.
  o+=shape('tool',[[240,262],[280,262],[305,322],[405,322],[430,262],[470,262],[470,356],[240,356]]);
  const hot=step===3?on(3,.08,.22):step===4?1-on(4,0,.4):0,coils=[[268,276],[274,291],[280,306],[287,321],...Array.from({length:8},(_,i)=>[304+i*14.6,333]),[423,321],[430,306],[436,291],[442,276]];
  o+=coils.map(([x,y])=>circle('coil',x,y,4.6,blend('matrix','heat',hot))).join('');
  // Ejector pins lift the finished part.
  o+=[326,384].map(x=>bore(x-2.5,322,5,34)+rect('steel',x-2,322-70*eject,4,34+40*eject)).join('');
  // Reinforcement, wetted outward from the injector.
  const material=part('dry',0,1)+(fill>0?part('wet',.5-fill*.5,.5+fill*.5,blend('resin','ply-hi',cured)):'')+
    trace('strand',section(outer.map(([x,y],i)=>[(x+inner[i][0])/2,(y+inner[i][1])/2+place]),marks,0,1));
  o+=material;
  if(hot)o+=heat(296,354,118,6,t,hot);
  // Upper mold, vent, injector and mixing head move together.
  const top=[[240,212],[470,212],[470,262],[452,262],[452,250],[422,250],[397,310],[313,310],[288,250],[258,250],[258,262],[240,262]].map(([x,y])=>[x,y+up]);
  o+=shape('tool',top)+bore(442,212+up,7,38)+bore(261,212+up,7,38);
  const flowing=step===2&&fill<1,charged=on(2,0,.12),sealed=on(3,0,.08);
  o+=rect('steel',348,168+up,14,44)+bore(352,168+up,6,142)+(charged>0?rect('stream',352.5,168+up,5,142*on(2,.12,.22),0,blend('resin','ply-hi',cured)):'')+rect('steel',328,150+up,54,18,2);
  // Containers and supply lines.
  // Rigid pipes rise from the containers. Flexible hoses follow the mixing head as the mold opens and closes.
  const head=159+up,resin=[[62,316],[92,316],[92,92],...hose([215,92],[328,head-4],131)],catalyst=[[136,316],[116,316],[116,132],...hose([215,132],[328,head+4],141)];
  o+=rect('bath',20,276,158,80,2)+[[32,288,30,56,'resin'],[136,298,24,40,'c4']].map(([x,y,w,h,color])=>{
    const used=h*.45*fill;
    return rect('bore',x,y,w,h,1)+rect('stream',x+.5,y+used,w-1,h-used-.5,1,{style:'fill:var(--'+color+')'})+rect('outline',x,y,w,h,1);
  }).join('');
  o+=trace('hose',resin)+trace('hose',catalyst);
  if(flowing)o+=feed('resinLine thinLine',resin,charged,t,70)+feed('catalystLine',catalyst,charged,t,70);
  else if(charged)o+=trace('resinLine thinLine',resin)+trace('catalystLine',catalyst);
  if(flowing)o+=arrow(104,250,104,214)+arrow(128,80,160,80)+arrow(122,147,148,147);
  if(step===1&&closed<1&&p>.05)o+=arrow(222,196+up,222,228+up)+arrow(484,196+up,484,228+up);
  // Air leaves through the vent. Then the ports are closed.
  if(flowing&&fill>0)o+=list(5,i=>{const q=(t*.8+i/5)%1;return [445.5,264.5].map(x=>circle('air',x,240-q*62,2.4,{opacity:1-q})).join('')});
  if(sealed>0&&step<4)o+=rect('plug',440,mix(192,207,sealed),11,9,2)+rect('plug',259,mix(192,207,sealed),11,9,2)+rect('plug',346,mix(158,171,sealed),18,7,2);
  if(step===0)o+=label(228,240+place,'Reinforcement',262,256+place,'end')+label(488,130,'Upper\nmold',462,112,'start')+label(488,300,'Lower\nmold',462,320,'start');
  if(step===1)o+=label(400,24+(closed*70),'Mixing head',376,152+up,'start')+label(504,120+closed*60,'Vent',449,214+up,'start');
  if(step===2)o+=words(168,85,'Resin','start')+words(154,152,'Catalyst','start')+words(8,226,'Through\npump','start')+label(490,180,'Vent',449,216,'start')+label(400,130,'Resin injector',360,190,'start');
  if(step===3)o+=label(476,300,'Heating\narrangement',446,292,'start')+label(486,186,'Ports\nsealed',452,211,'start');
  if(step===4&&p>.5)o+=label(486,236,'Finished\npart',440,256+place,'start')+label(486,330,'Ejector pins',386,306,'start');
  return o;
}

// Diffusion bonding, slide 20.
function diffusionBonding({step,p,t,on,smooth}){
  const x=150,w=200,dx=100,dy=40,unit=26;
  let o='';
  // One layer: a boron fiber mat between two foils. top is the height of its upper front edge.
  const sandwich=(top,fibers,binder,spread=0,fade=1)=>{
    const mat=blend('matrix','resin',binder*.75);
    return group(slab('foil',x,top+20+14*spread,w,6,dx,dy)+slab('binder',x,top+6-42*spread,w,14,dx,dy,{fibers,extra:mat,top:spread>.05})+
      slab('foil',x,top-106*spread,w,6,dx,dy),{fade});
  };
  if(step===0){
    const apart=1-smooth(0,.35,.85);
    o+=sandwich(216,'dots',1,apart);
    if(apart>.5)o+=label(480,112,'Foil',430,187-106*apart,'start')+label(480,166,'Fiber mat',448,190-42*apart,'start')+label(480,222,'Foil',442,202+14*apart,'start')+
      words(300,298,'Boron fibers between aluminum foils')+words(300,326,'Each foil is about 0.05 mm thick','middle','minor');
    else if(apart<.02)o+=words(250,308,'Layer ready to stack');
  }
  if(step===1||step===2){
    const binder=step===1?1:1-smooth(2,.3,.88),fibers=['dots','lines','dots'],base=262;
    const drops=[1,smooth(1,.12,.4),smooth(1,.48,.76)];
    if(step===2)o+=slab('steel',96,base+4,310,12,120,48)+heat(110,base+50,290,11,t,on(2,.1,.3));
    fibers.forEach((f,i)=>{
      const settle=i?0:-20*(1-smooth(1,0,.1)),top=base-unit*(i+1)+settle-120*(1-drops[i]);
      o+=sandwich(top,f,binder,0,i?seg(drops[i],0,.15):1);
      if(drops[i]>=1&&step===1)o+=words(x-14,top+19,['0°','90°','0°'][i],'end');
    });
    if(step===1)o+=words(250,310,'Stack at the required angles');
    else{
      const show=on(2,0,.12);
      // The vacuum pulls the bag down onto the stack.
      const pump=smooth(2,.08,.4),loose=[118,206,128,180,148,172,246,134,300,126,440,126,458,142,474,156,474,200,476,224],tight=[140,258,142,190,147,181,248,140,300,140,440,140,453,141,457,150,456,212,476,224];
      const b=loose.map((a,i)=>r(mix(a,tight[i],pump))),port=[mix(466,456,pump),mix(150,160,pump)],pipe=hose(port,[540,120],98);
      o+=group(path('bag','M112 266C'+b.slice(0,6)+'L'+b.slice(6,8)+'C'+b.slice(8,14)+'C'+b.slice(14)+'L366 268Z')+
        trace('hoseWide',pipe)+circle('dial',560,120,20)+line('hand',560,120,560+13*Math.sin(-2+3*pump),120-13*Math.cos(-2+3*pump)),{fade:show});
      if(binder>0&&show>=1)o+=vapor(170,196,220,12,t,.9*Math.min(1,binder*3))+list(6,i=>{const [x,y]=pick(pipe,measure(pipe),(t*.7+i/6)%1);return circle('air',x,y,2)});
      o+=label(200,84,'Vacuum bag',250,132)+words(560,88,'Vacuum')+words(250,326,'Heat drives out the binder');
    }
  }
  if(step===3){
    const press=smooth(3,.12,.75),plies=3,foil=mix(5,4,press),mat=mix(14,10,press),h=plies*(foil*2+mat);
    const plate=press<.4?mix(166,66+h,press/.4):66+h,hot=on(3,.05,.25),solid=seg(press,.4,1);
    // Press frame. The rams lift the lower platen.
    o+=rect('steel',192,48,18,264)+rect('steel',390,48,18,264)+rect('steel',180,14,240,36,2)+rect('steel',236,50,128,16)+rect('steel',150,312,300,10,2);
    o+=rect('ram',234,plate+60,56,312-plate-60)+rect('ram',310,plate+60,56,312-plate-60)+rect('steel',236,plate,128,26)+rect('steel',180,plate+26,240,34,2);
    const y0=plate-h;
    for(let i=0;i<plies;i++){
      const y=y0+i*(foil*2+mat);
      o+=rect('foil plain',246,y,108,foil)+rect('foil plain',246,y+foil,108,mat,0,blend('matrix','foil',solid))+rect('foil plain',246,y+foil+mat,108,foil);
      o+=i===1?line('fiberSide',250,y+foil+mat/2,350,y+foil+mat/2,{'stroke-width':7}):list(8,j=>circle('fiberEnd',246+108*(j+.5)/8,y+foil+mat/2,4));
      o+=group(line('seam',246,y,354,y)+line('seam',246,y+foil,354,y+foil)+line('seam',246,y+foil+mat,354,y+foil+mat),{fade:1-solid*.85});
    }
    o+=rect('outline',246,y0,108,h)+heat(214,plate-6,22,2,t,hot)+heat(366,plate-6,22,2,t+1,hot);
    o+=label(428,256,'Heat and pressure',366,262,'start')+group(words(434,90,'About 500 °C','start')+words(434,116,'About 35 MPa','start'),{fade:hot});
    if(press>.02&&press<1)o+=arrow(262,306,262,plate+72)+arrow(338,306,338,plate+72);
  }
  if(step===4){
    const trim=smooth(4,.05,.35),finish=on(4,.5,.6),drawPart=(cls)=>rect(cls,215,42,170,44)+[0,1,2].map(i=>i===1?line('fiberSide',220,64,380,64,{'stroke-width':7}):list(12,j=>circle('fiberEnd',215+170*(j+.5)/12,50+i*14,4))).join('');
    o+=drawPart('foil')+group(rect('foil',199,42,16,44),{y:trim*50,x:-trim*16,fade:1-trim})+group(rect('foil',385,42,16,44),{y:trim*50,x:trim*16,fade:1-trim});
    if(trim>0&&trim<1)o+=line('cutLine',215,30,215,mix(34,98,trim))+line('cutLine',385,30,385,mix(34,98,trim));
    o+=arrow(300,96,300,136)+box(300,164,210,50,'Clean and trim\n+ NDE',1,14)+group(arrow(300,192,300,232)+box(300,256,210,42,'Secondary fabrication',finish),{fade:Math.max(.3,finish)});
    o+=words(300,320,'NDE: nondestructive evaluation','middle','minor');
  }
  return o;
}

// Hot pressing by slurry infiltration, slide 21.
function hotPressing({step,p,t,on,smooth}){
  let o='';
  const tapeColor=x=>blend('resin','comp',.35+.65*x);
  if(step<2){
    // The drum pulls the tow through at a steady speed and grows as the tape builds up.
    const threaded=drum=>web([[80,160],[88,66,9],[176,66,9],[248,180,9,-1],[318,66,9],[450,97,drum]]);
    const base=threaded(38),[,r1,r2,dip,r4]=base.at,end=base.length,lead=end*on(0,.03,1)+470*on(1);
    const roll=reel(38,6,lead-end),route=threaded(roll.rad),wetted=r2+(dip-r2)*.66;
    o+=fiberPack(40,160,80,72);
    o+=rect('slurry',196,138,104,94)+list(26,i=>circle('grainA',202+92*scatter(i)+3*Math.sin(t*1.5+i),146+78*scatter(i+30)+3*Math.cos(t*1.2+i),1.8))+
      shape('steel',[[184,110],[196,110],[196,232],[300,232],[300,110],[312,110],[312,244],[184,244]]);
    const coat=route.cut(wetted,Math.min(end,lead));
    o+=(coat.length?trace('coated',coat):'')+run('fiber',route,0,end,lead);
    o+=roller(88,66,9,rolled(lead,r1,9))+roller(176,66,9,rolled(lead,r2,9))+roller(248,180,9,-rolled(lead,dip,9))+roller(318,66,9,rolled(lead,r4,9));
    o+=rect('steel',352,20,20,29)+rect('steel',352,64,20,28);
    o+=(lead>end?circle('slurry',450,97,roll.rad,tapeColor(1))+list(Math.floor((roll.rad-38)/3),i=>circle('ring',450,97,40+i*3)):'')+circle('steel',450,97,38)+roller(450,97,22,roll.turns);
    if(step===1)o+=heat(395,172,110,7,t,on(1,.15,.3));
    if(step===0)o+=words(80,258,'Fibers')+words(248,272,'Glass slurry tank')+words(248,300,'powder, solvent and binder','middle','minor');
    else o+=words(450,202,'Glass impregnated\nfiber tape')+words(450,250,'wound and dried','middle','minor');
  }
  if(step===2){
    for(let i=0;i<3;i++){
      const q=smooth(2,.05+i*.28,.3+i*.28);
      o+=group(slab('tape',150,232-i*17-110*(1-q),190,17,95,48,{fibers:'dots',dots:5,extra:tapeColor(1),top:true}),{fade:seg(q,0,.15)});
    }
    o+=words(290,290,'Stack of glass impregnated\nfiber tapes');
  }
  if(step===3){
    const out=smooth(3,.25,.95),hot=on(3,.05,.2);
    // The tapes rest on each other between two plates, and the binder escapes as gas from their edges.
    o+=rect('oven',140,84,320,206,6,{opacity:hot})+rect('steel',190,238,220,30,2)+rect('steel',190,124,220,30,2);
    for(let i=0;i<3;i++)o+=rect('tape',212,154+i*28,176,28,0,blend('comp','matrix',out*.35))+list(7,j=>circle('fiberEnd',212+176*(j+.5)/7,168+i*28,6));
    o+=heat(150,284,300,10,t,hot)+[182,392].map((x,k)=>list(12,i=>{
      const q=(t*.4+scatter(i+k*20))%1,side=k?1:-1;
      return circle('vapor',x+(k?0:26)+side*(6+30*Math.sqrt(q)),160+72*scatter(i+k*20+7)-46*q*q,2+3*q,{opacity:Math.sin(q*Math.PI)*.8*hot*(1-out)});
    })).join('');
    o+=words(300,314,'Binder burnout')+words(300,338,'500 °C');
  }
  if(step===4){
    const lower=smooth(4,.05,.25),press=smooth(4,.28,.66),h=mix(24,15,press),top=262-3*h,face=mix(134,top,lower);
    o+=shape('steel',[[110,96],[140,96],[140,262],[270,262],[270,96],[300,96],[300,290],[110,290]]);
    for(let i=0;i<3;i++){const y=262-(i+1)*h;o+=rect('tape',142,y,126,h,0,blend('comp','ply-hi',press))+list(5,j=>circle('fiberEnd',142+126*(j+.5)/5,y+h/2,5))}
    o+=rect('punch',142,face-124,126,124);
    const hot=on(4,.12,.3)*(1-on(4,.68,.76));
    o+=heat(74,276,32,3,t,hot)+heat(304,276,32,3,t+1,hot);
    if(lower>=1&&press<1)o+=line('onDark',205,face-112,205,face-34)+shape('onDarkHead',[[205,face-22],[198,face-36],[212,face-36]]);
    o+=label(322,40,'Pressure · 7–14 MPa',250,face-100,'start')+words(205,312,'Hot pressing\n800–925 °C');
    const done=on(4,.74,.84);
    if(done>0){
      let part=arrow(316,200,352,200)+slab('cured',374,186,130,84,72,52);
      part+=[[.12,.2],[.4,.16],[.66,.22],[.88,.18],[.2,.52],[.5,.46],[.74,.56],[.9,.5],[.1,.82],[.36,.8],[.6,.84],[.86,.82]].map(([a,b])=>circle('fiberEnd',374+130*a,186+84*b,6)).join('');
      o+=group(part+words(470,300,'Fiber/glass composite'),{fade:done});
    }
  }
  return o;
}

// Low-pressure carbonization, the flow chart on slides 22 and 23 with a magnified view of the material.
const cloth={x:26,w:190,rows:5,h:28,bottom:304};
const warpAt=(i,j)=>[cloth.x+cloth.w*(j+.5)/6,cloth.bottom-cloth.h*(i+.5)+(j%2^i%2?6.5:-6.5)];
// Pores form in the matrix, so keep them clear of the fiber bundles. depth runs from 0 at the surface to 1 at the center.
const pores=Array.from({length:34},(_,i)=>{
  const {x,w,rows,h,bottom}=cloth,cy=bottom-6-(rows*h-12)*((i+.5)/34),rx=4+5*scatter(i+60);
  const hits=cx=>Array.from({length:rows*6},(_,k)=>warpAt(Math.floor(k/6),k%6)).some(([a,b])=>((cx-a)/(9.5+rx))**2+((cy-b)/(4.7+rx*.6))**2<1);
  let cx,k=0;
  do cx=x+9+(w-18)*scatter(i+3+k*97);while(hits(cx)&&++k<40);
  return {cx,cy,rx,depth:Math.min(cx-x,x+w-cx,bottom-cy,cy-bottom+rows*h)/(rows*h/2)};
});
function carbonization({step,p,t,on,smooth}){
  const cycles=3,run=on(3,.02,.94)*cycles,cycle=Math.min(cycles-1,Math.floor(run)),part=run-cycle;
  // Within a cycle, resin fills the pores, then pyrolysis turns it to carbon and leaves smaller pores.
  const filling=step===3&&part<.48,converted=ease(seg(part,.55,.92));
  const size=step<2?0:step===2?smooth(2,.3,.95):Math.pow(.62,cycle+converted);
  const char=step<2?0:step===2?smooth(2,.15,.9):1;
  const active=step===0?0:step===1?1:step===2||(step===3&&!filling)?2:step===3?5:p<.5?3:4;
  const boxes=[[60,64,104,72,'Graphite /\nphenolic\nprepreg'],[176,64,84,62,'Lay-up\nand cure'],[300,64,104,46,'Pyrolysis'],[426,64,92,40,'Coating'],[544,64,84,40,'Sealing'],[300,178,128,54,'Resin\nimpregnation']];
  const chart=boxes.map(([x,y,w,h,str],i)=>box(x,y,w,h,str,i===active?1:0)+(i===active?rect('active',x-w/2,y-h/2,w,h,3):'')).join('');
  let o=chart+arrow(113,64,133,64,'chartArrow')+arrow(219,64,247,64,'chartArrow')+arrow(353,64,379,64,'chartArrow')+arrow(473,64,501,64,'chartArrow')+
    arrow(320,88,320,150,'chartArrow')+arrow(280,150,280,88,'chartArrow');
  if(run===cycles)o+=label(388,120,'After three cycles',366,64,'start');
  // Magnified cross section: woven graphite cloth in a matrix.
  const {x,w,rows,h,bottom}=cloth,shown=step===0?1:rows,shrink=1-.05*char;
  const cured=smooth(1,.65,.84),trim=smooth(1,.85,.99),matrixStyle=char>0?blend('ply-hi','carbon',char):blend('resin','ply-hi',cured);
  let view='';
  if(step===1){
    view+=group(rect('tool',x-16,bottom,w+32,10)+rect('tool',x-16,159,9,145)+rect('tool',x+w+7,159,9,145),{fade:1-on(1,.78,.85)});
  }
  for(let i=0;i<shown;i++){
    const drop=step===1&&i?smooth(1,.05+i*.12,.17+i*.12):1,y=bottom-h*(i+1)-55*(1-drop);
    if(drop<=0)continue;
    const wet=step===0?on(0,.25,.95):1,wave=Array.from({length:33},(_,j)=>[x+j*w/32,y+h/2+6*Math.sin(j/32*Math.PI*6+(i%2)*Math.PI)]);
    const extra=step===1?7*(1-trim):0;
    view+=group(rect('paperFill',x-extra,y,w+extra*2,h)+rect('matrixFill',x-extra,y,(w+extra*2)*wet,h,0,matrixStyle)+trace('weft',wave)+
      list(6,j=>{const [cx,cy]=warpAt(i,j);return node('ellipse','warp',{cx,cy:cy+y+h*(i+1)-bottom,rx:9,ry:4.2})}),{fade:seg(drop,0,.2)});
  }
  if(step===1&&trim>0&&trim<1)view+=[x,x+w].map(a=>line('cutLine',a,150,a,150+170*trim)).join('');
  if(size>0)view+=pores.map(({cx,cy,rx,depth})=>{
    const o={cx,cy,rx:rx*Math.sqrt(size),ry:rx*.6*Math.sqrt(size)},resin=step===3?seg(part,.1+.2*depth,.2+.2*depth)*(1-converted):0;
    return node('ellipse','pore',o)+(resin>0?node('ellipse','poreFill',{...o,opacity:resin}):'');
  }).join('');
  const coat=step===4?smooth(4,.05,.42):0,seal=step===4?smooth(4,.55,.92):0,top=bottom-rows*h;
  if(coat)view=rect('coating',x-7*coat,top-7*coat,w+14*coat,rows*h+14*coat,3)+view;
  if(seal)view=rect('sealant',x-11*seal,top-11*seal,w+22*seal,rows*h+22*seal,5)+view;
  // The part soaks in a bath of furfuryl alcohol, which is drained before pyrolysis.
  const bath=filling?seg(part,0,.09)*(1-seg(part,.41,.48)):0;
  if(bath){
    const level=mix(bottom,top-10,bath);
    o+=group(rect('stream',x-9,level,w+18,bottom-level,0,{opacity:.6})+rect('tool',x-16,bottom,w+32,10)+rect('tool',x-16,150,9,154)+rect('tool',x+w+7,150,9,154),{fade:Math.min(1,bath*3)});
  }
  o+=group(view,{x:(x+w/2)*(1-shrink),y:bottom*(1-shrink),scale:shrink});
  const firing=step===2?on(2,.05,.2):step===3&&!filling?1-converted:0;
  if(firing)o+=heat(20,326,200,9,t,firing)+(size<1||step===3?vapor(40,top+20,160,9,t,firing*.9):'');
  if(step===0)o+=label(330,284,'Graphite cloth\nsoaked with resin',214,290,'start');
  if(step===1)o+=words(250,268,p<.65?'Cloth layers\nin a mold':p<.85?'Curing':p<.99?'Trimming':'Cured and trimmed','start');
  if(step===2)o+=words(250,262,'1000–1500 °C\nin nitrogen or argon','start')+(p>.55?words(250,312,'Shrinkage leaves pores','start','minor'):'');
  if(step===3){
    o+=words(388,184,'Cycle '+(cycle+1)+' of '+cycles,'start')+
      words(388,212,filling?'Furfuryl alcohol':run===cycles?'Complete':'Pyrolysis','start','minor')+
      words(388,252,'Porosity','start','small')+words(388,300,'Density','start','small');
    o+=rect('meter',388,260,180,9,4)+rect('meterFill',388,260,180*size*.8,9,4)+rect('meter',388,308,180,9,4)+rect('meterFill',388,308,180*(.95-size*.5),9,4);
  }
  if(step===4)o+=label(330,250,p<.5?'Coating':'Sealant',x+w+(p<.5?4:9),250,'start');
  return o;
}

return {
  glassFiber:{height:565,seconds:[5,5,6,5,9,7],draw:glassFiber},
  handLayup:{height:340,seconds:[7,7,11,7],draw:handLayup},
  sprayUp:{height:340,seconds:[5,9,7,5],draw:sprayUp},
  prepregLine:{height:340,seconds:[6,6,6,7,12,6,10],draw:prepregLine},
  filamentWinding:{height:340,seconds:[5,7,18,10],draw:filamentWinding},
  pultrusion:{height:310,seconds:[6,5,8,pullSeconds,cutSeconds],draw:pultrusion},
  resinTransfer:{height:370,seconds:[6,6,9,6,6],draw:resinTransfer},
  diffusionBonding:{height:340,seconds:[7,7,7,8,6],draw:diffusionBonding},
  hotPressing:{height:350,seconds:[8,6,6,6,10],draw:hotPressing},
  carbonization:{height:340,seconds:[5,7,7,14,7],draw:carbonization}
};
})();
