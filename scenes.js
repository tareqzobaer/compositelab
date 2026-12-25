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
  const turns=route(now)[1];let d='',pen=false;
  for(let i=0;i<=samples;i++){
    const [x,laid]=route(mix(from,to,i/samples)),a=(turns-laid)*TAU,front=Math.sin(a)>=-.02;
    if(front)d+=(pen?'L':'M')+r(x)+' '+r(y-(typeof radius==='function'?radius(x):radius)*Math.cos(a));
    pen=front;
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
  const melt=smooth(1,.1,.8),draw=smooth(2,.05,.55),sized=on(3,.1,.4),wind=on(4,0,.72),dry=on(4,.74,1);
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
  // About 200 filaments leave the bushing. Fifteen are drawn.
  if(draw>0){
    o+='<defs><linearGradient id="cooling" gradientUnits="userSpaceOnUse" x1="0" y1="124" x2="0" y2="190"><stop class="hotStop"/><stop offset="1" class="fiberStop"/></linearGradient></defs>';
    o+=list(15,i=>{const x=177+i*146/14,q=draw;return line('filament',x,124,mix(x,250,q),mix(124,214,q),{stroke:'url(#cooling)'})});
    if(draw>=1)o+=list(15,i=>line('flow',177+i*146/14,124,250,214,{'stroke-dashoffset':-(t*60+i*5)%14}));
  }
  if(step>=2)o+=rect('steel',243,214,14,12,1);
  // Sizing spray.
  // Parts that come later in the process stay faint until they are reached.
  o+=group(path('steel','M318 172L404 197Q398 210 402 216L313 188Z'),{fade:Math.max(.3,sized)});
  if(sized>0){
    o+=group(list(18,i=>{
      const q=(t*1.4+scatter(i))%1;
      return circle('drop',mix(312,mix(262,300,scatter(i+7)),q),mix(180,150+scatter(i+2)*52,q),1.8,{opacity:1-q*.6});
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
      tube+=path('towEdge',wound(route,now,0,now,310,barrel,Math.ceil(now*190)+2))+path('tow thin',wound(route,now,0,now,310,barrel,Math.ceil(now*190)+2));
      const [cx]=route(now);
      tube+=path('fiber','M250 226C250 250 '+r(cx-20)+' 250 '+r(cx)+' '+r(310-barrel(cx)));
    }
    if(step===4&&dry>0)tube+=heat(215,300,206,9,t,Math.sin(dry*Math.PI)**.4);
    o+=group(tube,{fade});
  }
  if(draw>=1&&wind<=0)o+=line('fiber',250,226,250,mix(226,262,on(2,.55,.8)));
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
  if(step===0)o+=label(338,30,'Glass feedstock',300,38,'start')+words(338,52,'sand, limestone, alumina','start','minor');
  if(step===1)o+=label(352,76,'Electrically heated\nfurnace',330,100,'start')+words(155,108,'About 1400 °C','end');
  if(step===2)o+=label(158,176,'Glass filaments',216,170,'end')+(p>.55?label(300,232,'Filaments collected\nto form a strand',257,220,'start'):'');
  if(step===3)o+=label(340,136,'Protective sizing\nwater or solvent based',350,184,'start');
  if(step===4)o+=p<.74?label(396,240,'Glass strand wound\nonto a forming tube',385,274,'start'):label(396,240,'Oven drying removes\nwater or solvent',385,274,'start');
  return o;
}

// Hand lay-up, slide 6.
function handLayup({step,p,t,on,smooth}){
  const m=openMold({mid:300,top:170,bottom:262,wide:122,narrow:84}),T=9,base=7;
  const cured=smooth(3,0,.55),lift=-64*smooth(3,.64,1),raise=pts=>pts.map(([x,y])=>[x,y+lift]);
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
  const pour=on(1,.5,.95),rolls=[on(2,.02,.34),on(2,.48,.66),on(2,.8,.98)];
  const across=i=>i===0?.5-.46*Math.cos(rolls[0]*TAU):.5-.46*Math.cos(rolls[i]*Math.PI);
  o+=ply(0,drop[0],step>1?1:pour)+ply(1,drop[1],step>2?1:rolls[1]>0?across(1)+.04:0)+ply(2,drop[2],step>2?1:rolls[2]>0?across(2)+.04:0);
  // Air pockets leave as the roller passes.
  if(pour>=1&&step<3)o+=list(9,i=>{
    const u=.08+i*.105,passed=rolls[0]>=.5?1:seg(across(0)-u,0,.12),[x,y]=m.point(u,base+3+scatter(i)*3);
    return passed>=1?'':circle('air',x,y-passed*26,2.6+passed,{opacity:1-passed});
  });
  if(step===1&&p>.42){
    const [x,y]=m.point(pour,base+T),bx=mix(m.point(0,16)[0],m.point(1,16)[0],pour),show=Math.min(on(1,.42,.48),1-on(1,.96,1));
    o+=group((pour>0&&pour<1?rect('stream',x-3,78,6,y-78):'')+group(shape('glass',[[-46,-34],[0,-34],[0,0],[-46,0]])+shape('stream',[[-46,-6],[0,-20],[0,0],[-46,0]]),{x:bx+4,y:80,turn:26})+
      words(Math.max(110,Math.min(500,bx)),24,'Resin'),{fade:show});
  }
  if(step===2){
    const active=rolls[2]>0?2:rolls[1]>0?1:0,going=[[.0,.36],[.47,.68],[.79,1]][active],show=p>=going[0]&&p<=going[1]?1:0;
    const [x,y]=m.point(across(active),base+T*(active+1)+13);
    if(show)o+=group(path('steel','M-15 -4V-22H15V-4')+rect('handle',-3,-72,6,50,3,{transform:'rotate(8 0 -22)'})+rect('rollerBody',-17,-13,34,26,6)+
      list(3,i=>{const q=(t*1.5+i/3)%1;return line('spoke',-14,13-26*q,14,13-26*q,{opacity:Math.sin(q*Math.PI)})}),{x,y})+words(Math.max(100,Math.min(500,x+12)),y-82,'Hand roller');
  }
  if(step===0)o+=p<.48?label(300,96,'Release agent',...m.point(.42,2)):label(300,96,'Gel coat',...m.point(.62,5));
  if(step===0)o+=words(300,298,'Contact mold');
  if(step===1&&p<.42)o+=words(300,mix(78,40,drop[0]),'Reinforcement');
  if(step===2&&p<.3)o+=label(20,110,'Trapped air',...m.point(.29,base+4),'start');
  if(step===2&&p>.36&&p<.48)o+=words(300,60,'Second layer');
  if(step===2&&p>.68&&p<.8)o+=words(300,60,'Third layer');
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
  const resinOn=on(1,0,.06),roving=on(0,.04,.5),chop=step>0?1:on(0,.52,.6),gunOut=on(2,0,.08),show=1-gunOut*.65;
  let gun=rect('tank',30,232,42,58,2)+rect('tank',154,232,42,58,2)+fiberPack(92,232,42,58)+pipes.map(q=>trace('pipe',q)).join('');
  gun+=pipes.map((q,i)=>i===1?(step===1||step===0?feed('fiber',q,roving,t,50):trace('fiber',q)):step===1?feed('resinLine',q,resinOn,t,50):step>1?trace('resinLine',q):'').join('');
  gun+=group(rect('gun',-14,-9,28,18,2),{x:247,y:98,turn:14})+rect('gun',229,140,26,20,2)+group(rect('gun',-14,-9,28,18,2),{x:247,y:202,turn:-14});
  const spin=(step===0&&chop>0)||step===1?t*2:0;
  gun+=[140,160].map((y,i)=>group(list(8,k=>line('blade',0,0,10*Math.cos(k*TAU/8),10*Math.sin(k*TAU/8)))+circle('gun',0,0,5),{x:267,y,turn:(i?-1:1)*spin*360})).join('');
  o+=group(gun,{fade:show});
  // Laminate built from resin and randomly oriented chopped fiber.
  const stop=k=>k%2?1-clamp(passes-k):clamp(passes-k),aim=step===1?(passes>=3?1:stop(Math.floor(passes))):.5;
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
      const u=.12+i*.125,gone=seg(on(2,.08,.5),u*.9,u*.9+.1),c=clamp(passes-1);
      if(u<1-c||gone>=1)return '';
      const [x,y]=m.point(u,base+full*.45*squeeze+gone*20);return circle('air',x,y,2.6,{opacity:1-gone});
    });
  }
  if(step===1&&passes<3){
    const [x,y]=m.point(aim,base+full*.5);
    o+=shape('mist',[[259,92],[x,Math.max(48,y-46)],[x,Math.min(252,y+46)],[259,208]],{opacity:.45*resinOn});
  }
  // Chopped roving leaves the gun.
  if((step===0&&chop>0)||(step===1&&passes<3))o+=group(list(46,i=>{
    const q=(t*(.9+.3*scatter(i))+scatter(i+80))%1,[tx,ty]=m.point(aim,base+full*.6),reach=step===0?.38:1;
    const x=mix(276,tx,q*reach),y=150+(ty-150)*q*reach+(scatter(i+20)-.5)*mix(6,step===0?46:88,q),a=scatter(i+50)*Math.PI+t*3;
    return line('chip',x-4*Math.cos(a),y-4*Math.sin(a),x+4*Math.cos(a),y+4*Math.sin(a),{opacity:step===0?1-q:1});
  }),{fade:chop});
  if(step===2){
    const u=.5-.44*Math.cos(on(2,.06,.96)*TAU),[x,y]=m.point(u,base+full*squeeze+11);
    o+=group(line('rod',-10,0,-56,24)+rect('handle',-92,20,40,8,4,{transform:'rotate(-27 -56 24)'})+rect('rollerBody',-11,-18,22,36,6),{x,y,fade:gunOut});
  }
  if(step===0)o+=label(134,318,'Continuous strand roving',113,291)+(p>.5?label(300,40,'Chopped roving',296,142):label(330,238,'Chopper / spray gun',262,168));
  if(step===1)o+=words(113,322,'Catalyzed resin')+line('lead',78,306,53,292)+line('lead',148,306,173,292)+label(400,26,'Laminate',...m.point(.05,base+3))+label(500,308,'Contact mold',515,277);
  if(step===2)o+=label(330,300,'Roller densifies the layers',...m.point(.93,base+12));
  if(step===3)o+=clock(330,116,t*.8)+words(330,170,'Curing')+label(400,308,'Gel coat',...m.point(.97,2));
  return o;
}

// Prepreg manufacturing line, slide 10.
function prepregLine({step,p,t,on,smooth}){
  const packs=[[38,232],[84,236],[130,240]],T=[0,1,2].map(i=>[[packs[i][0],packs[i][1]-17],[170,215+i*5],[222,220]]);
  const dry=[[222,220],[258,220],[264,226],[264,290]],bath=[[264,290],[270,296],[304,296],[310,290],[310,228]];
  const hot=[[310,228],[310,64],[316,58],[402,58],[408,64],[408,184]];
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
  o+=feed('resinLine',bath,on(1,.02,.55),t)+feed('resinLine',hot.slice(0,2),on(1,.55,1),t);
  o+=roller(258,226,6,turning(0))+roller(270,290,6,-turning(1))+roller(304,290,6,-turning(1));
  o+=shape('steel',[[299,216],[321,240],[299,240],[321,216]]);
  // The heating elements partially cure the resin.
  const cure=on(2,.05,1),glow=step===2?1:step>2?.55:.0;
  o+=[[291,92],[389,92]].map(([x,y])=>rect('steel',x,y,38,92,2)+rect('glow',x+4,y+4,30,84,1,{fill:'var(--heat)',opacity:.3*glow})).join('');
  o+=feed('resinLine',hot.slice(1),on(2,.02,1),t);
  if(step>1||(step===1&&on(1,.55,1)>0))o+=grow('resinLine',hot.slice(0,2),step>1?1:on(1,.55,1));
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
  if(step===2)o+=words(359,34,'Controlled heating elements')+(cure>.6?words(359,214,'Partially\ncured','middle','small'):'');
  if(step===3)o+=label(590,86,'Back-up material\n(release film)',548,124,'end')+words(548,288,'Take-up\nroll');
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
  const [cx,turns]=windingRoute(w),ahead=(windingRoute(w+.05)[0]-windingRoute(w-.05)[0])/28,eye=cx+48*Math.max(-1,Math.min(1,ahead||(step===0?1:0)));
  const cured=smooth(3,.12,.55),away=smooth(3,.68,1),supply=1-on(3,0,.1),oven=Math.min(on(3,.04,.14),1-on(3,.56,.66));
  let o='';
  // Mandrel, drawn with broken ends as on the slide.
  const shift=-420*away,left=64+shift,right=476+shift;
  o+=path('tube','M'+left+' '+(y-R)+'H'+right+'q9 '+R*.5+' 0 '+R+'q-9 '+R*.5+' 0 '+R+'H'+left+'q-9 -'+R*.5+' 0 -'+R+'q9 -'+R*.5+' 0 -'+R+'Z');
  o+=list(3,k=>{const a=(turns+k/3)*TAU;return Math.sin(a)>0?line('spoke',left+5,y-R*Math.cos(a),right-5,y-R*Math.cos(a),{opacity:.45*Math.sin(a)}):''});
  // Finished tube around the mandrel.
  if(away>0)o+=path('cured','M124 '+(y-R-4)+'H416a8 '+(R+4)+' 0 0 1 0 '+(2*R+8)+'H124a8 '+(R+4)+' 0 0 1 0 -'+(2*R+8)+'Z');
  // Each pass sits on the ones before it. Tows cross between helical passes and lie side by side in a hoop layer.
  const passes=[[0,1.1,R],[1.1,2.1,R+1],[2.1,3.1,R+2],[3.1,4.15,R+3],[4.15,5.4,R+4]];
  o+='<g style="--towColor:color-mix(in srgb,var(--ply-edge) '+Math.round(cured*100)+'%,var(--green))">'+passes.map(([a,b,rad])=>{
    if(w<=a)return '';
    const d=wound(windingRoute,w,a,Math.min(b,w),y,rad,Math.ceil((windingRoute(Math.min(b,w))[1]-windingRoute(a)[1])*18)+2);
    return path('towEdge',d)+path('tow',d);
  }).join('')+'</g>';
  if(away>0)o+=node('ellipse','cured',{cx:416,cy:y,rx:9,ry:R+4})+node('ellipse',right>420?'tube':'hollow',{cx:416,cy:y,rx:6.5,ry:R-2});
  // Traversing carriage, resin-impregnated fibers and the tow under tension.
  if(supply>0){
    const run=on(0,.05,.6),wet=on(0,.35,.95),strands=(cls,q)=>list(9,i=>grow(cls,[[eye+128+i*2,30],[eye+22+i*7,92]],q));
    let c=strands('fiber',run)+group(strands('resinThin',wet));
    c+=shape('steel',[[eye-44,108],[eye-4,84],[eye+88,84],[eye+48,108]])+rect('steel',eye-44,108,92,15)+shape('steel shaded',[[eye+48,108],[eye+88,84],[eye+88,99],[eye+48,123]]);
    const tow=[[eye,122],[cx,y-R]],pull=on(0,.7,1);
    c+=grow('towEdge',tow,pull)+grow('tow',tow,pull)+(pull>=1&&w>0?flow(tow,t,60):'');
    c+=arrow(eye-54,104,eye-84,104)+arrow(eye+94,104,eye+122,104);
    o+=group(c,{fade:supply});
  }
  if(oven>0)o+=group(rect('oven',44,178,450,146,6)+heat(60,322,420,14,t)+heat(60,212,420,14,t+3),{fade:oven});
  if(step===0)o+=words(18,40,'Resin-impregnated\nfibers','start')+line('lead',188,40,eye+104,44)+circle('leadDot',eye+104,44,2.2);
  if(step===1)o+=words(18,40,'Traversing carriage','start')+words(270,312,'Rotating mandrel');
  if(step===2)o+=p<.55?words(270,312,'Helical windings cross over'):words(270,312,'Hoop windings lie side by side');
  if(step===3)o+=p<.6?words(270,160,'Cured in an oven'):p>.68?words(270,196,'Mandrel removed')+label(480,316,'Hollow part',418,y+8,'start'):'';
  return o;
}

// Pultrusion, slide 15.
function pultrusion({step,p,t,on,smooth}){
  const y=165,v=34,first=1.1,cycle=2.5,saw=524,cut=9;
  const mats=[[[62,82],[82,y-3]],[[62,232],[82,y+3]]],faces=[[[252,112],[268,y-4]],[[252,218],[268,y+4]]];
  // The leading end of the material, station by station.
  const lead=step===0?mix(30,134,on(0,.25,1)):step===1?mix(134,226,on(1,0,.9)):step===2?mix(226,420,on(2,.2,1)):step===3?mix(420,saw+v*(cycle-first),on(3,.05,1)):600;
  const ghost=k=>step>=k?1:.32,moving=step===3?on(3,.3,.31):1;
  let o='<defs><linearGradient id="cureZone" gradientUnits="userSpaceOnUse" x1="326" y1="0" x2="412" y2="0"><stop class="resinStop"/><stop offset="1" class="curedStop"/></linearGradient>'+
    '<clipPath id="soFar"><rect x="0" y="0" width="'+r(lead)+'" height="340"/></clipPath></defs>';
  // Creels.
  o+=rect('dry',12,96,24,52)+rect('dry',12,182,24,52)+list(5,i=>line('strand',12,104+i*9,36,98+i*9)+line('strand',12,190+i*9,36,184+i*9));
  const mat=on(0,.05,.5);
  o+=trace('fiber wide',[[24,148],[24,y],[24,182]])+mats.map(q=>feed('fiber wide',q,mat,t)).join('')+spool(50,84,16,t*.25)+spool(50,230,16,-t*.25);
  // Stations.
  o+=rect('steel',108,y-15,22,30)+rect('steel',124,y-26,7,52);
  o+=group(rect('bath',150,y-22,72,44,2)+rect('stream',154,y-18,64,36,1,{opacity:.55})+(step===1?list(12,i=>{
    const q=(t*.9+i/12)%1,up=i%2?1:-1;return circle('tank',160+(i%6)*11,y+up*mix(17,5,q),2,{opacity:1-q})}):''),{fade:ghost(1)});
  // Material: dry, then wet, then curing inside the die.
  o+='<g clip-path="url(#soFar)">'+line('fiber core',26,y,152,y)+line('resinLine core',152,y,330,y)+
    line('coreEdge',326,y,step===4?600:saw+80,y)+line('core',326,y,step===4?600:saw+80,y,{stroke:'url(#cureZone)'})+
    trace('flow',[[26,y],[326,y]],{'stroke-dashoffset':-(t*v)%14})+trace('flow',[[326,y],[600,y]],{'stroke-dashoffset':-(t*v)%14})+'</g>';
  // Surfacing material, preformer and die.
  const surf=on(2,.02,.3);
  o+=group(faces.map(q=>feed('film',q,step>2?1:surf,t)).join('')+spool(243,114,14,step>1?t*.25:0,'filmRoll')+spool(243,216,14,step>1?-t*.25:0,'filmRoll')+
    rect('steel',280,y-17,46,34)+rect('die',326,y-21,90,42)+rect('dieGap',280,y-5,136,10),{fade:ghost(2)});
  if(step>=2)o+='<g clip-path="url(#soFar)">'+line('resinLine core',281,y,330,y)+line('core',326,y,416,y,{stroke:'url(#cureZone)'})+trace('flow',[[281,y],[416,y]],{'stroke-dashoffset':-(t*v)%14})+'</g>'+
    group(heat(328,y-24,86,6,t)+heat(328,y+50,86,6,t+2),{fade:step===2?1:.5});
  // Pull blocks grip the cured profile.
  const grip=on(3,.12,.28),gap=mix(9,0,step>3?1:grip),run=step>=3?t*v*(step===3?moving:1):0;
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
  let bladeX=saw,bladeY=96;
  if(step===4){
    const now=p*cut,n=Math.floor((now-first)/cycle),since=now-first-n*cycle,travel=.6;
    const until=cycle-since,front=saw+v*since; // Time to the next cut, and the free end of the profile.
    o+=rect('eraser',front,y-9,600-front,18);
    for(let k=0;k<=n;k++){const x=saw+3+(now-first-k*cycle)*v*2.1;o+=rect('cured',x,y-6,v*cycle-3,12)+line('strand',x+3,y,x+v*cycle-6,y)}
    if(n<0){const start=saw+v*(now-first+cycle);o+=rect('eraser',start,y-9,600-start,18)+rect('cured',saw-20,y-6,Math.max(0,start-saw+20),12)+line('strand',saw-17,y,start-3,y)}
    if(until<travel){bladeX=saw-v*until;bladeY=mix(128,112,until/travel)+22*(1-until/travel)*.6}
    else if(since<.7){const q=ease(since/.7);bladeX=mix(saw,saw-v*travel,q);bladeY=mix(141,96,Math.min(1,q*1.6))}
    else{bladeX=saw-v*travel}
    if(until<.3)o+=list(6,i=>circle('chipDust',bladeX+(scatter(i+Math.floor(t*12))-.5)*18,y-4-scatter(i+9+Math.floor(t*12))*14,1.4));
  }
  o+=group(rect('steel',-9,-34,18,24,2)+shape('sawBlade',[[-7,-10],[7,-10],[7,8],[0,20],[-7,8]]),{x:bladeX,y:bladeY,fade:ghost(4)});
  if(step===0)o+=label(86,60,'Mat creels',62,76,'start')+label(8,274,'Roving creels',24,235,'start')+label(150,106,'Guide',129,138,'start');
  if(step===1)o+=label(186,250,'Resin impregnator',186,188);
  if(step===2)o+=words(243,80,'Surfacing material')+label(286,274,'Preformer',303,183)+label(382,80,'Forming and\ncuring die',372,143,'start');
  if(step===3)o+=label(458,250,'Pull blocks',458,204);
  if(step===4)o+=words(514,46,'Cut-off saw')+words(528,214,'Cut to length');
  return o;
}

// Resin transfer molding, slides 17 and 18.
function resinTransfer({step,p,t,on,smooth}){
  const closed=smooth(1,.1,.85)-smooth(4,.05,.5),up=-112*(1-closed),fill=on(2,.22,.92),cured=smooth(3,.2,.9),eject=smooth(4,.45,.95);
  const outer=[[258,262],[280,262],[305,322],[405,322],[430,262],[452,262]],inner=[[258,250],[288,250],[313,310],[397,310],[422,250],[452,250]];
  const marks=measure(outer),place=step===0?mix(-62,0,smooth(0,.25,.85)):-58*eject;
  const part=(cls,a,b,extra)=>shape(cls,[...section(outer,marks,a,b),...section(inner,marks,a,b).reverse()].map(([x,y])=>[x,y+place]),extra);
  const bore=(x,y,w,h)=>rect('bore',x,y,w,h);
  let o='';
  // Lower mold with its heating arrangement.
  o+=shape('tool',[[240,262],[280,262],[305,322],[405,322],[430,262],[470,262],[470,356],[240,356]]);
  const hot=step===3?on(3,0,.15):step===4?1-on(4,0,.4):0,coils=[[268,276],[274,291],[280,306],[287,321],...Array.from({length:8},(_,i)=>[304+i*14.6,333]),[423,321],[430,306],[436,291],[442,276]];
  o+=coils.map(([x,y])=>circle('coil',x,y,4.6,blend('matrix','heat',hot))).join('');
  // Reinforcement, wetted outward from the injector.
  const material=part('dry',0,1)+(fill>0?part('wet',.5-fill*.5,.5+fill*.5,blend('resin','ply-hi',cured)):'')+
    trace('strand',section(outer.map(([x,y],i)=>[(x+inner[i][0])/2,(y+inner[i][1])/2+place]),marks,0,1));
  o+=material;
  if(hot)o+=heat(300,316+place,110,6,t,step===3?hot:0);
  // Upper mold, vent, injector and mixing head move together.
  const top=[[240,212],[470,212],[470,250],[422,250],[397,310],[313,310],[288,250],[240,250]].map(([x,y])=>[x,y+up]);
  o+=shape('tool',top)+bore(442,212+up,7,38);
  const flowing=step===2&&p>.06&&fill<1,charged=on(2,0,.2),sealed=on(3,0,.08);
  o+=rect('steel',348,168+up,14,44)+bore(352,168+up,6,142)+(charged>0&&cured<1?rect('stream',352.5,160+up,5,mix(0,150,on(2,.12,.22))):'')+rect('steel',328,150+up,54,18,2);
  // Containers and supply lines.
  const head=159+up,resin=[[62,316],[92,316],[92,head-4],[328,head-4]],catalyst=[[136,316],[116,316],[116,head+26],[348,head+26]];
  o+=rect('bath',20,276,158,80,2)+rect('tank',32,288,30,56,1)+rect('catalyst',136,298,24,40,1);
  o+=trace('hose',resin)+trace('hose',catalyst)+(step===2?feed('resinLine thinLine',resin,charged,t,70)+feed('catalystLine',catalyst,charged,t,70):'');
  if(flowing)o+=arrow(104,250,104,214)+arrow(180,head-18,212,head-18)+arrow(180,head+42,212,head+42);
  if(step===1&&closed<1&&p>.05)o+=arrow(222,196+up,222,228+up)+arrow(484,196+up,484,228+up);
  // Air leaves through the vent. Then the ports are closed.
  if(flowing)o+=list(5,i=>{const q=(t*.8+i/5)%1;return circle('air',445.5,240-q*62,2.4,{opacity:1-q})});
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
    if(apart>.5)o+=label(480,112,'Foil',430,86-16*(1-apart),'start')+label(480,166,'Fiber mat',448,146,'start')+label(480,222,'Foil',442,214,'start')+
      words(250,308,'Boron fibers between aluminum foils')+words(250,328,'about 0.05 mm thick','middle','minor');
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
    if(step===0)o+=words(80,258,'Fibers')+words(248,272,'Glass slurry tank')+words(248,294,'powder, solvent and binder','middle','minor');
    else o+=words(450,202,'Glass impregnated\nfiber tape')+words(450,250,'wound and dried','middle','minor');
  }
  if(step===2){
    for(let i=0;i<3;i++){
      const q=smooth(2,.05+i*.28,.3+i*.28);
      o+=group(slab('tape',150,232-i*24-110*(1-q),190,17,95,48,{fibers:'dots',dots:5,extra:tapeColor(1),top:true}),{fade:seg(q,0,.15)});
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
    const lower=smooth(4,.05,.25),press=smooth(4,.28,.66),h=mix(22,15,press),gap=mix(8,0,press),top=262-3*h-2*gap,face=mix(112,top,lower);
    o+=shape('steel',[[110,96],[140,96],[140,262],[270,262],[270,96],[300,96],[300,290],[110,290]]);
    for(let i=0;i<3;i++){const y=262-(i+1)*h-i*gap;o+=rect('tape',142,y,126,h,0,blend('comp','ply-hi',press))+list(5,j=>circle('fiberEnd',142+126*(j+.5)/5,y+h/2,5))}
    o+=rect('punch',142,face-124,126,124);
    const hot=on(4,.12,.3)*(1-on(4,.68,.76));
    o+=heat(74,276,32,3,t,hot)+heat(304,276,32,3,t+1,hot);
    if(lower>=1&&press<1)o+=line('onDark',205,face-112,205,face-34)+shape('onDarkHead',[[205,face-22],[198,face-36],[212,face-36]]);
    o+=label(330,60,'Pressure',250,Math.max(20,face-100),'start')+words(205,316,'Hot pressing\n800–925 °C');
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
  const cycles=3,run=step===3?Math.min(cycles-.001,on(3,.02,.98)*cycles):step>3?cycles-.001:0,cycle=Math.floor(run),part=run-cycle;
  // Within a cycle, resin fills the pores, then pyrolysis turns it to carbon and leaves smaller pores.
  const filling=step===3&&part<.48,filled=step===3?(part<.48?seg(part,.08,.42):1-seg(part,.55,.92)):0;
  const keep=.62,size=step<2?0:step===2?smooth(2,.3,.95):Math.pow(keep,cycle+(part>=.48?1:0));
  const char=step<2?0:step===2?smooth(2,.15,.9):1;
  const active=step===0?0:step===1?1:step===2||(step===3&&!filling)?2:step===3?5:p<.5?3:4;
  const boxes=[[60,64,104,62,'Standard\nGr/phenolic\nprepreg'],[176,64,84,62,'Lay-up\nand cure'],[300,64,104,46,'Pyrolysis'],[426,64,92,40,'Coating'],[544,64,84,40,'Sealing'],[300,178,128,48,'Resin\nimpregnation']];
  const chart=boxes.map(([x,y,w,h,str],i)=>box(x,y,w,h,str,i===active?1:0)+(i===active?rect('active',x-w/2,y-h/2,w,h,3):'')).join('');
  let o=chart+arrow(113,64,133,64,'chartArrow')+arrow(219,64,247,64,'chartArrow')+arrow(353,64,379,64,'chartArrow')+arrow(473,64,501,64,'chartArrow')+
    arrow(320,88,320,153,'chartArrow')+arrow(280,153,280,88,'chartArrow');
  o+=words(176,24,'Step 1','middle','minor')+words(300,24,'Step 2','middle','minor')+words(426,24,'Step 4','middle','minor')+words(544,24,'Step 5','middle','minor')+words(300,224,'Step 3','middle','minor');
  if(step>=3)o+=words(374,112,'After 3\nimpregnations','start','small');
  // Magnified cross section: woven graphite cloth in a matrix.
  const x=26,w=190,rows=5,h=28,bottom=304,shown=step===0?1:rows,shrink=1-.05*char;
  const cured=smooth(1,.62,.95),matrixStyle=char>0?blend('ply-hi','carbon',char):blend('resin','ply-hi',cured);
  let view='';
  for(let i=0;i<shown;i++){
    const drop=step===1&&i?smooth(1,.05+i*.12,.17+i*.12):1,y=bottom-h*(i+1)-90*(1-drop);
    if(drop<=0)continue;
    const wet=step===0?on(0,.25,.95):1,wave=Array.from({length:33},(_,j)=>[x+j*w/32,y+h/2+6*Math.sin(j/32*Math.PI*6+(i%2)*Math.PI)]);
    view+=group(rect('paperFill',x,y,w,h)+rect('matrixFill',x,y,w*wet,h,0,matrixStyle)+trace('weft',wave)+
      list(6,j=>node('ellipse','warp',{cx:x+w*(j+.5)/6,cy:y+h/2+(j%2^i%2?6.5:-6.5),rx:9,ry:4.2})),{fade:seg(drop,0,.2)});
  }
  if(size>0)view+=list(34,i=>{
    const cx=x+8+(w-16)*scatter(i+3),cy=bottom-6-(rows*h-12)*((i+.5)/34),rx=(4+5*scatter(i+60))*Math.sqrt(size),ry=rx*.6;
    return node('ellipse','pore',{cx,cy,rx,ry})+(filled>0?node('ellipse','poreFill',{cx,cy,rx,ry,opacity:filled}):'');
  });
  const coat=step===4?smooth(4,.05,.42):0,seal=step===4?smooth(4,.55,.92):0,top=bottom-rows*h;
  if(coat)view=rect('coating',x-7*coat,top-7*coat,w+14*coat,rows*h+14*coat,3)+view;
  if(seal)view=rect('sealant',x-11*seal,top-11*seal,w+22*seal,rows*h+22*seal,5)+view;
  o+=group(view,{x:(x+w/2)*(1-shrink),y:bottom*(1-shrink),scale:shrink});
  const firing=step===2?on(2,.05,.2):step===3&&!filling?1:0;
  if(firing)o+=heat(20,326,200,9,t,firing)+(size<1||step===3?vapor(40,top+20,160,9,t,firing*.9):'');
  if(filling)o+=list(9,i=>{const q=(t*.9+scatter(i))%1;return circle('tank',x+w*scatter(i+12),mix(top-34,top+4,q),2.6,{opacity:Math.sin(q*Math.PI)})});
  if(step===0)o+=label(330,284,'Graphite cloth\nsoaked with resin',214,290,'start');
  if(step===1)o+=words(250,268,p<.62?'Cloth layers\nin a mold':'Cured\nand trimmed','start');
  if(step===2)o+=words(250,262,'1000–1500 °C\nin nitrogen or argon','start')+(p>.55?words(250,312,'Shrinkage leaves pores','start','minor'):'');
  if(step===3){
    const porosity=filling?size*(1-filled*.9):size;
    o+=words(388,196,'Cycle '+(cycle+1)+' of '+cycles,'start')+words(388,252,'Porosity','start','small')+words(388,300,'Density','start','small');
    o+=rect('meter',388,260,180,9,4)+rect('meterFill',388,260,180*porosity*.8,9,4)+rect('meter',388,308,180,9,4)+rect('meterFill',388,308,180*(.95-porosity*.5),9,4);
  }
  if(step===4)o+=label(330,250,p<.5?'Coating':'Sealant',x+w+(p<.5?4:9),250,'start');
  return o;
}

return {
  glassFiber:{height:565,seconds:[5,5,6,5,9,7],draw:glassFiber},
  handLayup:{height:340,seconds:[7,7,11,7],draw:handLayup},
  sprayUp:{height:340,seconds:[5,9,7,5],draw:sprayUp},
  prepregLine:{height:340,seconds:[6,6,6,7],draw:prepregLine},
  filamentWinding:{height:340,seconds:[5,6,13,9],draw:filamentWinding},
  pultrusion:{height:310,seconds:[6,5,8,5,9],draw:pultrusion},
  resinTransfer:{height:370,seconds:[6,6,9,6,6],draw:resinTransfer},
  diffusionBonding:{height:340,seconds:[7,7,7,8,6],draw:diffusionBonding},
  hotPressing:{height:350,seconds:[7,6,6,6,10],draw:hotPressing},
  carbonization:{height:340,seconds:[5,7,7,14,7],draw:carbonization}
};
})();
