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
// Draw the first part of a route, then moving dashes once material runs along all of it.
const grow=(cls,p,q)=>q<=0?'':trace(cls,p,q<1?{pathLength:1,'stroke-dasharray':r(q*1000)/1000+' 2'}:{});
const flow=(p,t,speed=36)=>trace('flow',p,{'stroke-dashoffset':-(t*speed)%14});
const feed=(cls,p,q,t,speed)=>grow(cls,p,q)+(q>=1?flow(p,t,speed):'');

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

// Tow laid on a turning cylinder. route(w) gives [axial position, turns so far]. Only the near side is visible.
function wound(route,now,from,to,y,radius,samples){
  const turns=route(now)[1],point=(x,a)=>r(x)+' '+r(y-(typeof radius==='function'?radius(x):radius)*Math.cos(Math.PI*a));
  let d='',lastX,lastHalf;
  for(let i=0;i<=samples;i++){
    const [x,laid]=route(mix(from,to,i/samples)),half=2*(turns-laid);
    const band=Math.floor(half),front=band%2===0;
    // Include the exact silhouette between samples so rotating turns don't blink at the edges.
    if(i&&band!==Math.floor(lastHalf)){
      const edge=mix(lastX,x,(lastHalf-band-1)/(lastHalf-half));
      d+=(front?'M':'L')+point(edge,band+1);
    }
    if(front)d+=(i?'L':'M')+point(x,half);
    lastX=x;lastHalf=half;
  }
  return d;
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
    o+='<defs><linearGradient id="cooling" gradientUnits="userSpaceOnUse" x1="0" y1="132" x2="0" y2="190"><stop class="hotStop"/><stop offset="1" class="fiberStop"/></linearGradient></defs>';
    o+=list(15,i=>{
      const x=177+i*146/14,end=250+(i-7)*6*(1-gather);
      return line('filament',x,132,mix(x,end,draw),mix(132,214,draw),{stroke:'url(#cooling)'})+
        (draw>=1&&running?line('flow',x,132,end,214,{'stroke-dashoffset':-(t*60+i*5)%14}):'');
    });
  }
  if(gather>0)o+=group(rect('steel',243,214,14,12,1),{fade:gather});
  // Sizing spray.
  // Parts that come later in the process stay faint until they are reached.
  o+=group(path('steel','M318 172L404 197Q398 210 402 216L313 188Z'),{fade:Math.max(.3,sized)});
  if(sized>0){
    o+=group(list(18,i=>{
      const q=(t*1.4+scatter(i))%1;
      return circle('drop',mix(312,mix(194,280,scatter(i+7)),q),mix(180,150+scatter(i+2)*52,q),1.8,{opacity:1-q*.6});
    }),{fade:sized});
  }
  // Strand wound on the forming tube, then dried.
  const barrel=x=>mix(25,42,Math.sqrt(clamp(1-((x-318)/103)**2)));
  const outline=(sign)=>Array.from({length:21},(_,i)=>{const x=215+i*10.3;return [x,310+sign*barrel(x)]});
  {
    const fade=Math.max(.3,on(4,0,.08));
    const route=w=>[318+78*Math.sin(w*TAU*.9-1.2),w*9],now=wind;
    let tube=rect('steel',178,288,40,44,5)+rect('steel',418,288,36,44,5)+shape('tube',[...outline(-1),...outline(1).reverse()]);
    if(now>0){
      const d=wound(route,now,0,now,310,barrel,Math.ceil(now*190)+2);
      tube+=path('towEdge',d)+path('tow thin',d);
    }
    const [cx]=route(now);
    if(gather===1&&running)tube+=group(grow('fiber',[[250,226],[cx,310-barrel(cx)]],on(4,.15,.2)),{fade:running});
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
    o+=rect('stream',x-3,78,6,y-78)+group(shape('glass',[[-46,-34],[0,-34],[0,0],[-46,0]])+
      shape('stream',[[-46,-5],[0,-27],[0,0],[-46,0]]),{x,y:80,turn:26})+words(x,24,'Resin');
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
  // Supply lines to the gun.
  const pipes=[[[51,232],[51,97],[236,97]],[[113,232],[113,150],[230,150]],[[175,232],[175,203],[236,203]]];
  const resinOn=on(1,0,.06),roving=on(0,.04,.5),gunOut=on(2,0,.08),show=1-gunOut*.65;
  let gun=rect('tank',30,232,42,58,2)+rect('tank',154,232,42,58,2)+fiberPack(92,232,42,58)+pipes.map(q=>trace('pipe',q)).join('');
  gun+=pipes.map((q,i)=>i===1?(step===1||step===0?feed('fiber',q,roving,t,50):trace('fiber',q)):step===1?feed('resinLine',q,resinOn,t,50):step>1?trace('resinLine',q):'').join('');
  gun+=group(rect('gun',-14,-9,28,18,2),{x:247,y:98,turn:14})+rect('gun',229,140,26,20,2)+group(rect('gun',-14,-9,28,18,2),{x:247,y:202,turn:-14});
  const spin=step===1?t*2:0;
  gun+=[140,160].map((y,i)=>group(list(8,k=>line('blade',0,0,10*Math.cos(k*TAU/8),10*Math.sin(k*TAU/8)))+circle('gun',0,0,5),{x:267,y,turn:(i?-1:1)*spin*360})).join('');
  o+=group(gun,{fade:show});
  // Laminate built from resin and randomly oriented chopped fiber.
  const pass=Math.min(2,Math.floor(passes)),aim=step===1?(pass%2?1-passes+pass:passes-pass):.5;
  const target=u=>m.point(clamp(u),base+(pass+.5)*full/3);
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
    o+=shape('mist',[[259,102],...edge,[259,198]],{opacity:.45});
    o+=list(46,i=>{
      const q=(t*(.9+.3*scatter(i))+scatter(i+80))%1,[tx,ty]=target(aim+(scatter(i+20)-.5)*.27);
      const x=mix(276,tx,q),y=mix(150,ty,q),a=scatter(i+50)*Math.PI+t*3;
      return line('chip',x-4*Math.cos(a),y-4*Math.sin(a),x+4*Math.cos(a),y+4*Math.sin(a));
    });
    o+=label(220,42,'Chopped roving',294,150+(target(aim)[1]-150)*.09);
  }
  if(step===2){
    const u=.5-.44*Math.cos(on(2,.06,.96)*TAU),[x,y]=m.point(u,base+full*squeeze+13);
    o+=handRoller(x,y,-90+30*(u-.5),-3*u,gunOut);
  }
  if(step===0)o+=label(134,318,'Continuous strand roving',113,291)+label(330,238,'Chopper / spray gun',267,160);
  if(step===1)o+=words(113,322,'Catalyzed resin')+line('lead',78,306,53,292)+line('lead',148,306,173,292)+label(400,26,'Laminate',...m.point(.05,base+3))+label(500,308,'Contact mold',515,277);
  if(step===2)o+=label(330,300,'Roller densifies the layers',...m.point(.93,base+12));
  if(step===3)o+=clock(330,116,t*.8)+words(330,170,'Curing')+label(400,308,'Gel coat',...m.point(.97,2));
  return o;
}

// Prepreg manufacturing line, slide 10.
function prepregLine(frame){
  if(frame.step>=4)return autoclave(frame);
  const {step,t,on}=frame;
  const packs=[[38,232],[84,236],[130,240]],T=[0,1,2].map(i=>[[packs[i][0],packs[i][1]-17],[170,215+i*5],[222,220]]);
  const dry=[[222,220],[258,220],[264,226],[264,290]],bath=[[264,290],[270,296],[304,296],[310,290],[310,228]];
  const hot=[[310,184],[310,64],[316,58],[402,58],[408,64],[408,184]];
  const out=[[408,184],[408,252],[414,258],[458,258],[464,254],[490,218],[497,216],[538,240]];
  const film=[[545,125],[573,125],[579,131],[560,230]];
  const turning=k=>on(k,.3,.31)>0||step>k?t:0;
  let o='';
  // Fiber packages and collimator.
  packs.forEach(([x,y])=>o+=spool(x,y,17,turning(0)*.35));
  T.forEach((q,i)=>o+=feed('fiber',q,on(0,.04+i*.05,.5+i*.05),t));
  o+=rect('steel',166,205,58,32,2)+list(3,i=>line('spoke',172,213+i*8,218,213+i*8));
  // Resin solution.
  o+=rect('bath',240,266,94,44,2)+rect('stream',242,278,90,31,1,{opacity:.75});
  o+=feed('fiber',dry,on(0,.7,1),t);
  o+=feed('resinLine',bath,on(1,.02,.68),t);
  o+=roller(258,226,6,turning(0))+roller(270,290,6,-turning(1))+roller(304,290,6,-turning(1));
  o+=shape('steel',[[299,216],[307,228],[299,240]])+shape('steel',[[321,216],[313,228],[321,240]]);
  // The heating elements partially cure the resin.
  const glow=step===2?1:step>2?.55:0;
  o+=[[291,92],[389,92]].map(([x,y])=>rect('steel',x,y,38,92,2)+rect('glow',x+4,y+4,30,84,1,{fill:'var(--heat)',opacity:.3*glow})).join('');
  o+=feed('resinLine',[[310,228],hot[0]],on(1,.68,1),t);
  o+=feed('resinLine',hot,on(2,0,.96),t);
  if(glow)o+=heat(291,176,38,3,t,glow)+heat(389,176,38,3,t+1,glow)+heat(291,130,38,3,t+2,glow)+heat(389,130,38,3,t+3,glow);
  o+=roller(316,64,6,turning(2))+roller(402,64,6,turning(2));
  // Release film meets the prepreg on the take-up roll.
  const laid=on(3,.04,.5),filmed=on(3,.1,.5),rolled=on(3,.5,1);
  o+=feed('prepreg',out,laid,t);
  o+=roller(414,252,6,-turning(3))+roller(458,252,6,-turning(3))+roller(493,224,6,turning(3));
  o+=feed('film',film,filmed,t)+spool(545,140,15,step===3?t*.4:0,'filmRoll')+roller(573,131,6,step===3?t:0);
  o+=(rolled>0?circle('prepregRoll',548,234,12+rolled*15)+list(3,i=>circle('ring',548,234,12+i*4*rolled)):circle('steel',548,234,12))+roller(548,234,8,step===3?-t*.4:0);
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
    rect('oven',60,68,480,200,66,{opacity:hot})+heat(140,126,320,10,t,hot)+heat(140,269,320,10,t+1,hot),{fade:vessel});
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
  const roof=top-12-42*(1-vac),port=408;
  o+=group(rect('foil',161,top-7,278,7,2)+
    path('bag','M126 218 Q144 '+roof+' 170 '+roof+' H430 Q456 '+roof+' 474 218Z')+
    rect('handle',121,211,16,8,2)+rect('handle',463,211,16,8,2)+
    trace('hoseWide',[[port,roof],[port,roof-12],[567,roof-12],[567,86]])+
    rect('steel',port-7,roof-6,14,8,2)+circle('dial',567,69,17)+
    line('hand',567,69,567+12*Math.cos(3.5*vac),69-12*Math.sin(3.5*vac)),{fade:bag});
  if(step===5){
    o+=group(label(156,53,'Vacuum bag',188,roof)+label(438,42,'Vacuum port',port,roof-3)+
      label(290,292,'Breather layer',280,top-4),{fade:bag});
    if(vac>0&&vac<1)o+=list(7,i=>circle('air',port+((t*55+i*22)%154),roof-12,2));
  }else{
    o+=group(list(4,i=>arrow(196+i*69,104,196+i*69,roof-5)),{fade:load})+
      words(300,33,'Autoclave')+words(300,318,p<.18?'Bagged lay-up':p<.69?'Heat and pressure':p<.95?'Gradual cooling':'Cured laminate');
  }
  return o;
}

// Filament winding, slide 13. The helical and hoop layers follow the vessel on slide 14.
const windingPlan=[[0,130,0],[1,410,3.5],[1.1,410,3.9],[2,130,7.4],[2.1,130,7.9],[3,410,11.4],[3.1,410,11.75],[4,130,15.25],[4.15,130,15.7],[5.4,268,29.5]];
function windingRoute(w){
  let i=1;while(i<windingPlan.length-1&&w>windingPlan[i][0])i++;
  const a=windingPlan[i-1],b=windingPlan[i],q=clamp((w-a[0])/(b[0]-a[0]));
  return [mix(a[1],b[1],q),mix(a[2],b[2],q)];
}
function filamentWinding({step,p,t,on,smooth}){
  const y=250,R=31,w=step<1?0:step===1?p:p<.55&&step===2?mix(1,4.1,p/.55):step===2?mix(4.1,5.4,on(2,.55,1)):5.4;
  const [cx,turns]=windingRoute(w),ahead=(windingRoute(w+.05)[0]-windingRoute(w-.05)[0])/28,eye=cx+42*Math.max(-1,Math.min(1,ahead));
  const cured=smooth(3,.12,.55),away=smooth(3,.68,1),supply=1-on(3,0,.1),oven=Math.min(on(3,.04,.14),1-on(3,.56,.66));
  let o='';
  // Mandrel, drawn with broken ends as on the slide.
  const shift=-500*away,left=64+shift,right=476+shift;
  o+=path('tube','M'+left+' '+(y-R)+'H'+right+'q9 '+R*.5+' 0 '+R+'q-9 '+R*.5+' 0 '+R+'H'+left+'q-9 -'+R*.5+' 0 -'+R+'q9 -'+R*.5+' 0 -'+R+'Z');
  o+=list(3,k=>{const a=(turns+k/3)*TAU;return Math.sin(a)>0?line('spoke',left+5,y-R*Math.cos(a),right-5,y-R*Math.cos(a),{opacity:.45*Math.sin(a)}):''});
  // Finished tube around the mandrel.
  if(cured>0)o+=path('cured','M124 '+(y-R-4)+'H416a8 '+(R+4)+' 0 0 1 0 '+(2*R+8)+'H124a8 '+(R+4)+' 0 0 1 0 -'+(2*R+8)+'Z',{opacity:cured});
  // Each pass sits on the ones before it. Tows cross between helical passes and lie side by side in a hoop layer.
  const passes=[[0,1.1,R],[1.1,2.1,R+1],[2.1,3.1,R+2],[3.1,4.15,R+3],[4.15,5.4,R+4]];
  o+='<g style="--towColor:color-mix(in srgb,var(--ply-edge) '+Math.round(cured*100)+'%,var(--green))">'+passes.map(([a,b,rad])=>{
    if(w<=a)return '';
    const d=wound(windingRoute,w,a,Math.min(b,w),y,rad,Math.ceil((windingRoute(Math.min(b,w))[1]-windingRoute(a)[1])*18)+2);
    return path('towEdge',d)+path('tow',d);
  }).join('')+'</g>';
  if(cured>0)o+=group(node('ellipse','cured',{cx:416,cy:y,rx:9,ry:R+4})+node('ellipse',right>416?'tube':'hollow',{cx:416,cy:y,rx:6.5,ry:R-2}),{fade:cured});
  // Traversing carriage, resin-impregnated fibers and the tow under tension.
  if(supply>0){
    const run=on(0,.03,.34),wet=on(0,.34,.7);
    let c=rect('bath',eye+44,32,88,40,2)+rect('stream',eye+46,45,84,25,1,{opacity:.68});
    c+=list(5,i=>grow('fiber',[[eye+132+i*2,12],[eye+92+i*3,57]],run)+
      grow('resinThin',[[eye+92+i*3,57],[eye+74+i*2,57],[eye+54+i*2,25],[eye+6+i*3,90]],wet));
    c+=roller(eye+88,50,7,t*.45)+roller(eye+52,31,6,-t*.45);
    c+=shape('steel',[[eye-44,108],[eye-4,84],[eye+88,84],[eye+48,108]])+rect('steel',eye-44,108,92,15)+shape('steel shaded',[[eye+48,108],[eye+88,84],[eye+88,99],[eye+48,123]]);
    const radius=passes.find(([,end])=>w<=end)[2];
    const tow=[[eye,122],[cx,y-radius]],pull=on(0,.7,1);
    c+=grow('towEdge',tow,pull)+grow('tow',tow,pull)+(pull>=1&&w>0?flow(tow,t,60):'');
    c+=arrow(eye-54,104,eye-84,104)+arrow(eye+94,104,eye+122,104);
    o+=group(c,{fade:supply});
  }
  if(oven>0)o+=group(rect('oven',44,178,450,146,6)+heat(60,322,420,14,t)+heat(60,212,420,14,t+3),{fade:oven});
  if(step===0)o+=label(356,48,'Resin bath',eye+122,62,'start')+(p>.7?label(262,158,'Impregnated tow',eye-9,164,'start'):'');
  if(step===1)o+=words(18,40,'Traversing carriage','start')+words(270,312,'Rotating mandrel');
  if(step===2)o+=p<.55?words(270,312,'Helical windings cross over'):words(270,312,'Hoop windings lie side by side');
  if(step===3)o+=p<.66?words(270,160,'Oven cure'):words(270,196,away<1?'Withdraw the mandrel':'Mandrel removed')+(right<416?label(472,316,'Hollow part',418,y+8,'start'):'');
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
  const mats=[[[62,82],[82,y-3]],[[62,232],[82,y+3]]],faces=[[[252,112],[268,y-4]],[[252,218],[268,y+4]]];
  // The leading end of the material, station by station.
  const lead=step===0?mix(30,134,on(0,.25,1)):step===1?mix(134,226,on(1,0,.9)):
    step===2?mix(226,exit,on(2,.1,1)):step===3?exit+v*pulling:saw+v*since;
  const ghost=k=>step>=k?1:.32;
  let o='<defs><linearGradient id="cureZone" gradientUnits="userSpaceOnUse" x1="326" y1="0" x2="412" y2="0"><stop class="resinStop"/><stop offset="1" class="curedStop"/></linearGradient></defs>';
  // Creels.
  o+=rect('dry',12,96,24,52)+rect('dry',12,182,24,52)+list(5,i=>line('strand',12,104+i*9,36,98+i*9)+line('strand',12,190+i*9,36,184+i*9));
  const mat=on(0,.05,.5);
  o+=trace('fiber wide',[[24,148],[24,y],[24,182]])+mats.map(q=>feed('fiber wide',q,mat,t)).join('')+spool(50,84,16,t*.25)+spool(50,230,16,-t*.25);
  // Stations.
  o+=rect('steel',108,y-15,22,30)+rect('steel',124,y-26,7,52);
  o+=group(rect('bath',150,y-22,72,44,2)+rect('stream',154,y-18,64,36,1,{opacity:.55})+(step===1?list(12,i=>{
    const q=(t*.9+i/12)%1,up=i%2?1:-1;return circle('tank',160+(i%6)*11,y+up*mix(17,5,q),2,{opacity:1-q})}):''),{fade:ghost(1)});
  // Surfacing material, preformer and die.
  const surf=on(2,.02,.29);
  o+=group(faces.map(q=>feed('film',q,step>2?1:surf,t)).join('')+spool(243,114,14,step>1?t*.25:0,'filmRoll')+spool(243,216,14,step>1?-t*.25:0,'filmRoll')+
    rect('steel',280,y-17,46,34)+rect('die',326,y-21,90,42)+rect('dieGap',280,y-5,136,10),{fade:ghost(2)});
  // Keep a single continuous profile through the guides, bath, die and puller.
  o+=line('fiber core',26,y,Math.min(lead,152),y);
  if(lead>152)o+=line('resinLine core',152,y,Math.min(lead,326),y);
  if(lead>326)o+=line('coreEdge',326,y,lead,y)+line('core',326,y,lead,y,{stroke:'url(#cureZone)'});
  o+=flow([[26,y],[lead,y]],t,v);
  if(step>=2)o+=group(heat(328,y-24,86,6,t)+heat(328,y+50,86,6,t+2),{fade:step===2?1:.5});
  // Pull blocks grip the cured profile.
  const grip=on(3,.12,.28),gap=mix(9,0,grip),run=v*(Math.max(0,pulling-.12*pullSeconds)+cutting);
  const block=side=>{
    const c=y+side*(21+gap),track=[];
    for(let i=0;i<10;i++){
      const s=(i*13.2+run)%132;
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
  // Reinforcement, wetted outward from the injector.
  const material=part('dry',0,1)+(fill>0?part('wet',.5-fill*.5,.5+fill*.5,blend('resin','ply-hi',cured)):'')+
    trace('strand',section(outer.map(([x,y],i)=>[(x+inner[i][0])/2,(y+inner[i][1])/2+place]),marks,0,1));
  o+=material;
  if(hot)o+=heat(296,354,118,6,t,hot);
  // Upper mold, vent, injector and mixing head move together.
  const top=[[240,212],[470,212],[470,262],[452,262],[452,250],[422,250],[397,310],[313,310],[288,250],[258,250],[258,262],[240,262]].map(([x,y])=>[x,y+up]);
  o+=shape('tool',top)+bore(442,212+up,7,38);
  const flowing=step===2&&fill<1,charged=on(2,0,.12),sealed=on(3,0,.08);
  o+=rect('steel',348,168+up,14,44)+bore(352,168+up,6,142)+(charged>0&&cured<1?rect('stream',352.5,168+up,5,142*on(2,.12,.22)):'')+rect('steel',328,150+up,54,18,2);
  // Containers and supply lines.
  const head=159+up,resin=[[62,316],[92,316],[92,head-4],[328,head-4]],catalyst=[[136,316],[116,316],[116,head+26],[312,head+26],[312,head+4],[328,head+4]];
  o+=rect('bath',20,276,158,80,2)+rect('tank',32,288,30,56,1)+rect('catalyst',136,298,24,40,1);
  o+=trace('hose',resin)+trace('hose',catalyst);
  if(flowing)o+=feed('resinLine thinLine',resin,charged,t,70)+feed('catalystLine',catalyst,charged,t,70);
  else if(charged)o+=trace('resinLine thinLine',resin)+trace('catalystLine',catalyst);
  if(flowing)o+=arrow(104,250,104,214)+arrow(180,head-18,212,head-18)+arrow(180,head+42,212,head+42);
  if(step===1&&closed<1&&p>.05)o+=arrow(222,196+up,222,228+up)+arrow(484,196+up,484,228+up);
  // Air leaves through the vent. Then the ports are closed.
  if(flowing&&fill>0)o+=list(5,i=>{const q=(t*.8+i/5)%1;return circle('air',445.5,240-q*62,2.4,{opacity:1-q})});
  if(sealed>0&&step<4)o+=rect('plug',440,mix(192,207,sealed),11,9,2)+rect('plug',346,mix(158,171,sealed),18,7,2);
  if(step===0)o+=label(228,240+place,'Reinforcement',262,256+place,'end')+label(488,130,'Upper\nmold',462,112,'start')+label(488,300,'Lower\nmold',462,320,'start');
  if(step===1)o+=label(400,24+(closed*70),'Mixing head',376,152+up,'start')+label(504,120+closed*60,'Vent',449,214+up,'start');
  if(step===2)o+=words(250,head-13,'Resin')+words(262,head+48,'Catalyst')+words(8,226,'Through\npump','start')+label(490,180,'Vent',449,216,'start')+label(400,130,'Resin injector',360,190,'start');
  if(step===3)o+=label(476,300,'Heating\narrangement',446,292,'start')+label(486,186,'Ports\nsealed',452,211,'start');
  if(step===4&&p>.5)o+=label(486,236,'Finished\npart',440,256+place,'start');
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
      o+=group(path('bag','M112 '+(base+4)+'C118 206 128 180 148 172L246 134C300 126 440 126 458 142C474 156 474 200 476 '+(base-38)+'L366 '+(base+6)+'Z')+
        path('hoseWide','M462 150C500 120 520 120 540 120')+circle('dial',560,120,20)+line('hand',560,120,560+13*Math.sin(-2+3*on(2,.05,.4)),120-13*Math.cos(-2+3*on(2,.05,.4))),{fade:show});
      if(binder>0&&show>=1)o+=vapor(170,196,220,12,t,.9*Math.min(1,binder*3))+list(6,i=>{const q=(t*.7+i/6)%1;return circle('vapor',mix(462,540,q),mix(150,120,Math.sqrt(q)),2.6)});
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
    const dry=[[80,160],[79,66],[88,57],[176,57],[186,70],[239,186]],wet=[[239,186],[248,190],[257,186],[308,70],[318,57],[450,58]];
    const a=on(0,.03,.42),b=on(0,.46,1),wind=on(1,.02,.95),turn=step===1?t*.35:0;
    o+=fiberPack(40,160,80,72);
    o+=rect('slurry',196,138,104,94)+list(26,i=>circle('grainA',202+92*scatter(i)+3*Math.sin(t*1.5+i),146+78*scatter(i+30)+3*Math.cos(t*1.2+i),1.8))+
      shape('steel',[[184,110],[196,110],[196,232],[300,232],[300,110],[312,110],[312,244],[184,244]]);
    o+=feed('fiber',dry,a,t)+(b>0?grow('coated',wet,b)+feed('fiber thinLine',wet,b,t):'');
    o+=roller(88,66,9,a>=1?t:0)+roller(176,66,9,a>=1?t:0)+roller(248,180,9,b>=1?-t:0)+roller(318,66,9,b>=1?t:0);
    o+=rect('steel',352,22,20,30)+rect('steel',352,62,20,30);
    o+=(wind>0?circle('slurry',450,97,38+wind*10,tapeColor(wind))+circle('ring',450,97,38+wind*7)+circle('ring',450,97,38+wind*3):'')+circle('steel',450,97,38)+roller(450,97,22,turn);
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
    o+=rect('steel',190,52,220,34,2)+rect('steel',190,238,220,34,2);
    for(let i=0;i<3;i++)o+=rect('tape',212,100+i*43,176,24,0,blend('comp','matrix',out*.35))+list(7,j=>circle('fiberEnd',212+176*(j+.5)/7,112+i*43,6));
    o+=heat(206,236,188,8,t,hot)+heat(424,250,40,3,t,hot)+heat(136,250,40,3,t+1,hot)+vapor(214,108,60,5,t,hot*(1-out))+vapor(326,150,60,5,t+2,hot*(1-out))+vapor(260,196,90,6,t+4,hot*(1-out));
    o+=words(300,304,'Binder burnout')+words(300,330,'500 °C');
  }
  if(step===4){
    const lower=smooth(4,.05,.25),press=smooth(4,.28,.66),h=mix(22,15,press),gap=mix(8,0,press),top=262-3*h-2*gap,face=mix(134,top,lower);
    o+=shape('steel',[[110,96],[140,96],[140,262],[270,262],[270,96],[300,96],[300,290],[110,290]]);
    for(let i=0;i<3;i++){const y=262-(i+1)*h-i*gap;o+=rect('tape',142,y,126,h,0,blend('comp','ply-hi',press))+list(5,j=>circle('fiberEnd',142+126*(j+.5)/5,y+h/2,5))}
    o+=rect('punch',142,face-124,126,124);
    const hot=on(4,.12,.3)*(1-on(4,.68,.76));
    o+=heat(74,276,32,3,t,hot)+heat(304,276,32,3,t+1,hot);
    if(lower>=1&&press<1)o+=line('onDark',205,face-112,205,face-34)+shape('onDarkHead',[[205,face-22],[198,face-36],[212,face-36]]);
    o+=label(322,40,'Pressure',250,face-100,'start')+words(205,312,'Fiber/glass example\n800–925 °C')+
      words(458,78,'Slide text','middle','small')+words(458,106,'Above 1000 °C  ·  7–14 MPa','middle','minor');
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
function carbonization({step,p,t,on,smooth}){
  const cycles=3,run=on(3,.02,.94)*cycles,cycle=Math.min(cycles-1,Math.floor(run)),part=run-cycle;
  // Within a cycle, resin fills the pores, then pyrolysis turns it to carbon and leaves smaller pores.
  const filling=step===3&&part<.48,converted=ease(seg(part,.55,.92));
  const filled=step===3?seg(part,.08,.42)*(1-converted):0;
  const size=step<2?0:step===2?smooth(2,.3,.95):Math.pow(.62,cycle+converted);
  const char=step<2?0:step===2?smooth(2,.15,.9):1;
  const active=step===0?0:step===1?1:step===2||(step===3&&!filling)?2:step===3?5:p<.5?3:4;
  const boxes=[[60,64,104,72,'Graphite /\nphenolic\nprepreg'],[176,64,84,62,'Lay-up\nand cure'],[300,64,104,46,'Pyrolysis'],[426,64,92,40,'Coating'],[544,64,84,40,'Sealing'],[300,178,128,54,'Resin\nimpregnation']];
  const chart=boxes.map(([x,y,w,h,str],i)=>box(x,y,w,h,str,i===active?1:0)+(i===active?rect('active',x-w/2,y-h/2,w,h,3):'')).join('');
  let o=chart+arrow(113,64,133,64,'chartArrow')+arrow(219,64,247,64,'chartArrow')+arrow(353,64,379,64,'chartArrow')+arrow(473,64,501,64,'chartArrow')+
    arrow(320,88,320,150,'chartArrow')+arrow(280,150,280,88,'chartArrow');
  if(run===cycles)o+=label(388,120,'After three cycles',366,64,'start');
  // Magnified cross section: woven graphite cloth in a matrix.
  const x=26,w=190,rows=5,h=28,bottom=304,shown=step===0?1:rows,shrink=1-.05*char;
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
      list(6,j=>node('ellipse','warp',{cx:x+w*(j+.5)/6,cy:y+h/2+(j%2^i%2?6.5:-6.5),rx:9,ry:4.2})),{fade:seg(drop,0,.2)});
  }
  if(step===1&&trim>0&&trim<1)view+=[x,x+w].map(a=>line('cutLine',a,150,a,150+170*trim)).join('');
  if(size>0)view+=list(34,i=>{
    const cx=x+8+(w-16)*scatter(i+3),cy=bottom-6-(rows*h-12)*((i+.5)/34),rx=(4+5*scatter(i+60))*Math.sqrt(size),ry=rx*.6;
    return node('ellipse','pore',{cx,cy,rx,ry})+(filled>0?node('ellipse','poreFill',{cx,cy,rx,ry,opacity:filled}):'');
  });
  const coat=step===4?smooth(4,.05,.42):0,seal=step===4?smooth(4,.55,.92):0,top=bottom-rows*h;
  if(coat)view=rect('coating',x-7*coat,top-7*coat,w+14*coat,rows*h+14*coat,3)+view;
  if(seal)view=rect('sealant',x-11*seal,top-11*seal,w+22*seal,rows*h+22*seal,5)+view;
  o+=group(view,{x:(x+w/2)*(1-shrink),y:bottom*(1-shrink),scale:shrink});
  const firing=step===2?on(2,.05,.2):step===3&&!filling?1-converted:0;
  if(firing)o+=heat(20,326,200,9,t,firing)+(size<1||step===3?vapor(40,top+20,160,9,t,firing*.9):'');
  if(filling)o+=list(9,i=>{const q=(t*.9+scatter(i))%1;return circle('tank',x+w*scatter(i+12),mix(top-34,top+4,q),2.6,{opacity:Math.sin(q*Math.PI)})});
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
  filamentWinding:{height:340,seconds:[5,6,13,9],draw:filamentWinding},
  pultrusion:{height:310,seconds:[6,5,8,pullSeconds,cutSeconds],draw:pultrusion},
  resinTransfer:{height:370,seconds:[6,6,9,6,6],draw:resinTransfer},
  diffusionBonding:{height:340,seconds:[7,7,7,8,6],draw:diffusionBonding},
  hotPressing:{height:350,seconds:[7,6,6,6,10],draw:hotPressing},
  carbonization:{height:340,seconds:[5,7,7,14,7],draw:carbonization}
};
})();
