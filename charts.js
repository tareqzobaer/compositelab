'use strict';
// SVG chart drawing.
// Keep the data in SVG coordinates so a pointer or keyboard selects the same sample.
const chartTip=document.getElementById('chartTip');
let inspected=null;
function hideInspection(){
  chartTip.hidden=true;
  if(inspected)inspected.querySelector('.probe')?.remove();
  inspected=null;
}
window.addEventListener('scroll',hideInspection,{passive:true});
window.addEventListener('resize',hideInspection);
document.addEventListener('pointerdown',e=>{if(!inspected?.contains(e.target))hideInspection()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideInspection()});

const bounded=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
function inspectChart(el,count,start,hit,sample,vertical=false){
  if(inspected===el)hideInspection();
  let index=start;
  el.setAttribute('tabindex','0');
  el.setAttribute('role','slider');
  el.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
  el.setAttribute('aria-valuemin','0');
  el.setAttribute('aria-valuemax',count-1);
  function read(){
    const point=sample(index);
    el.setAttribute('aria-valuenow',index);
    el.setAttribute('aria-valuetext',point.text.replaceAll('\n',', '));
    return point;
  }
  function show(i){
    if(!el.firstElementChild||!el.getScreenCTM())return;
    index=bounded(i,0,count-1);
    const point=read();
    hideInspection();
    inspected=el;
    const overlay=document.createElementNS('http://www.w3.org/2000/svg','g');
    overlay.setAttribute('class','probe');
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML=point.mark;
    el.append(overlay);
    const anchor=new DOMPoint(point.x,point.y).matrixTransform(el.getScreenCTM());
    chartTip.textContent=point.text;
    chartTip.hidden=false;
    const w=chartTip.offsetWidth,h=chartTip.offsetHeight;
    const minY=document.querySelector('.siteHeader').offsetHeight+6;
    const bottom=document.getElementById('resultDock').getBoundingClientRect().top||innerHeight;
    chartTip.style.left=bounded(anchor.x-w/2,8,innerWidth-w-8)+'px';
    chartTip.style.top=bounded(anchor.y-h-16<minY?anchor.y+16:anchor.y-h-16,minY,bottom-h-6)+'px';
  }
  function pointAt(e){
    const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse());
    show(hit(pos.x,pos.y));
  }
  read();
  el.onpointermove=e=>{if(e.pointerType!=='touch')pointAt(e)};
  el.onpointerdown=pointAt;
  el.onpointerleave=e=>{if(e.pointerType!=='touch'&&inspected===el)hideInspection()};
  el.onpointercancel=el.onblur=()=>{if(inspected===el)hideInspection()};
  el.onfocus=()=>show(index);
  el.onkeydown=e=>{
    const dir=vertical?1:-1;
    const keys={ArrowRight:1,ArrowLeft:-1,ArrowDown:dir,ArrowUp:-dir,Home:-count,End:count};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    show(index+keys[e.key]);
  };
}
function clearChart(el){
  if(inspected===el)hideInspection();
  el.replaceChildren();
  for(const attr of ['tabindex','aria-valuemin','aria-valuenow','aria-valuemax','aria-valuetext','aria-orientation'])el.removeAttribute(attr);
  el.setAttribute('role','img');
  el.onpointermove=el.onpointerdown=el.onpointerleave=el.onpointercancel=el.onblur=el.onfocus=el.onkeydown=null;
  plotObserver.unobserve(el);
  delete el.drawAt;
}

// Reduce the number of ticks on small screens instead of shrinking the labels.
const plotObserver=new ResizeObserver(entries=>{
  for(const {target,contentRect} of entries){
    const w=Math.round(contentRect.width);
    if(w&&w!==target.drawnWidth)target.drawAt?.(w);
  }
});
function responsiveChart(el,draw,min=290){
  el.drawAt=width=>{
    el.drawnWidth=width;
    draw(bounded(width,min,780));
  };
  el.drawAt(el.clientWidth||620);
  plotObserver.observe(el);
}
function plot(el,series,xmax,ymax,marker,xlabel){
  responsiveChart(el,W=>{
    const H=260,L=46,R=18,T=18,B=56,pw=W-L-R,ph=H-T-B;
    const X=x=>L+pw*x/xmax,Y=y=>T+ph-ph*y/ymax;
    let s='';
    for(let i=0;i<=4;i++){
      const v=ymax*i/4,y=Y(v);
      s+='<line class="grid" x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'"/><text x="'+(L-8)+'" y="'+(y+4)+'" text-anchor="end">'+fmt(v,1)+'</text>';
    }
    const ticks=W<380?3:6;
    for(let i=0;i<=ticks;i++){
      const v=xmax*i/ticks;
      s+='<text x="'+X(v)+'" y="'+(H-33)+'" text-anchor="middle">'+fmt(v,2)+'</text>';
    }
    s+='<line class="axis" x1="'+L+'" y1="'+Y(0)+'" x2="'+(W-R)+'" y2="'+Y(0)+'"/>';
    for(const line of series){
      const pts=Array.from({length:181},(_,i)=>{
        const x=xmax*i/180;
        return (i?'L':'M')+X(x).toFixed(2)+','+Y(line.fn(x)).toFixed(2);
      });
      s+='<path class="'+line.cls+'" d="'+pts.join('')+'"/>';
    }
    const cursor=x=>'<line class="guide" x1="'+X(x)+'" x2="'+X(x)+'" y1="'+T+'" y2="'+Y(0)+'"/>'+
      series.map(line=>'<circle cx="'+X(x)+'" cy="'+Y(line.fn(x))+'" r="5" fill="var(--'+(line.cls==='long'?'accent':'c2')+')" stroke-width="2"/>').join('');
    s+=cursor(marker)+'<text x="'+(L+pw/2)+'" y="'+(H-6)+'" text-anchor="middle">'+xlabel+'</text>';
    el.setAttribute('viewBox','0 0 '+W+' '+H);
    el.innerHTML=s;
    inspectChart(el,xmax+1,Math.round(marker),x=>Math.round(xmax*(x-L)/pw),x=>{
      const value=series[0].fn(x);
      const text=series.length===1?'|θ| = '+x+'°\nEₓ = '+fmt(value,3)+' GPa':
        'Fiber volume '+x+'%\nE₁ = '+fmt(value,3)+' GPa\nE₂ = '+fmt(series[1].fn(x),3)+' GPa';
      return {x:X(x),y:Y(value),text,mark:cursor(x)};
    });
  });
}
function niceTicks(lo,hi,n=5){
  const raw=(hi-lo)/n,mag=10**Math.floor(Math.log10(raw)),f=raw/mag,step=(f<1.5?1:f<3?2:f<7?5:10)*mag,out=[];
  for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+step*1e-9;v+=step)out.push(Math.abs(v)<step*1e-6?0:v);
  return out;
}
// Failure boundaries in the local sigma1-sigma2 plane. curves: [{n:1..4,pts}], pt: [sigma1,sigma2] or null.
function envelopeChart(el,curves,st,pt){
  responsiveChart(el,W=>{
  const H=W<440?300:360,L=67,R=22,T=16,B=56,pw=W-L-R,ph=H-T-B;
  let xmin=-1.12*st.Xc,xmax=1.12*st.Xt,ymin=-1.12*st.Yc,ymax=1.12*st.Yt;
  if(pt){xmin=Math.min(xmin,pt[0]*1.1);xmax=Math.max(xmax,pt[0]*1.1);ymin=Math.min(ymin,pt[1]*1.1);ymax=Math.max(ymax,pt[1]*1.1)}
  const X=v=>(L+pw*(v-xmin)/(xmax-xmin)).toFixed(2),Y=v=>(T+ph*(1-(v-ymin)/(ymax-ymin))).toFixed(2);
  let s='<clipPath id="envclip"><rect x="'+L+'" y="'+T+'" width="'+pw+'" height="'+ph+'"/></clipPath>';
  niceTicks(ymin,ymax,6).forEach(v=>s+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="'+(L-8)+'" y="'+(+Y(v)+4)+'" text-anchor="end">'+fmt(v,2)+'</text>');
  niceTicks(xmin,xmax,W<440?3:6).forEach(v=>s+='<line class="grid" x1="'+X(v)+'" x2="'+X(v)+'" y1="'+T+'" y2="'+(T+ph)+'"/><text x="'+X(v)+'" y="'+(H-32)+'" text-anchor="middle">'+fmt(v,2)+'</text>');
  s+='<line class="zero" x1="'+X(0)+'" x2="'+X(0)+'" y1="'+T+'" y2="'+(T+ph)+'"/><line class="zero" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'"/><g clip-path="url(#envclip)">';
  curves.forEach(c=>{if(c.pts)s+='<path class="env env'+c.n+'" d="'+c.pts.map((p,i)=>(i?'L':'M')+X(p[0])+','+Y(p[1])).join('')+'Z"/>'});
  if(pt)s+='<line class="guide" x1="'+X(0)+'" y1="'+Y(0)+'" x2="'+X(pt[0])+'" y2="'+Y(pt[1])+'"/><circle class="pt" cx="'+X(pt[0])+'" cy="'+Y(pt[1])+'" r="5" stroke-width="2"/>';
  s+='</g><text x="'+(W-R)+'" y="'+(H-4)+'" text-anchor="end">σ₁ (MPa)</text><text transform="translate(12 '+(T+ph/2)+') rotate(-90)" text-anchor="middle">σ₂ (MPa)</text>';
  el.setAttribute('viewBox','0 0 '+W+' '+H);
  el.innerHTML=s;
  const samples=[{name:'Current stress',v:pt,x:+X(pt[0]),y:+Y(pt[1])}];
  const labels=['Maximum stress','Maximum strain','Tsai–Hill','Tsai–Wu'];
  for(const curve of curves){
    for(const v of curve.pts||[]){
      const x=+X(v[0]),y=+Y(v[1]);
      if(x>=L&&x<=W-R&&y>=T&&y<=H-B)samples.push({x,y,name:labels[curve.n-1],v});
    }
  }
  function closest(px,py){
    let best=0,distance=Infinity;
    samples.forEach(({x,y},i)=>{
      const d=(px-x)**2+(py-y)**2;
      if(d<distance){best=i;distance=d}
    });
    return best;
  }
  inspectChart(el,samples.length,0,closest,i=>{
    const {x,y,v,name}=samples[i];
    return {x,y,text:name+'\nσ₁ = '+fmt(v[0],2)+' MPa\nσ₂ = '+fmt(v[1],2)+' MPa',
      mark:'<path class="guide" d="M'+L+' '+y+'H'+x+'V'+(H-B)+'"/><circle class="locator" cx="'+x+'" cy="'+y+'" r="5"/>'};
  });
  });
}
function inspectLayers(el,plies,Y,L,width,label){
  inspectChart(el,plies.length,0,(_,y)=>{
    const i=plies.findIndex(p=>y<=Y(p.z1));
    return i===-1?plies.length-1:i;
  },i=>{
    const ply=plies[i],top=Y(ply.z0),bottom=Y(ply.z1);
    return {x:L+width/2,y:(top+bottom)/2,text:label(ply,i),
      mark:'<rect class="band" x="'+L+'" y="'+top+'" width="'+width+'" height="'+Math.max(1,bottom-top)+'"/>'};
  },true);
}
// Ply stress through the thickness, drawn like the textbook figures: the thickness axis is vertical (top ply at the top),
// stress is horizontal, arrows run from the axis to the stress value, the outline jumps at each ply interface, and plies
// are numbered in circles. segs: [{n, z0, z1, v0, v1}]. Tension is filled warm and compression cool, split where the stress changes sign. The x axis lies on the middle surface.
function profileChart(el,segs,title){
  el.classList.add('profig');
  responsiveChart(el,W=>{
  const H=Math.round(W*250/220),L=42,R=26,T=26,B=28,pw=W-L-R,phh=H-T-B,zmin=segs[0].z0,zmax=segs[segs.length-1].z1,mk='parr-'+el.id;
  let vmax=Math.max(...segs.flatMap(g=>[Math.abs(g.v0),Math.abs(g.v1)]));if(vmax<1e-9)vmax=1;vmax*=1.1;
  const x0=L+pw/2,X=v=>L+pw*(v+vmax)/(2*vmax),Y=z=>T+phh*(z-zmin)/(zmax-zmin),f=v=>v.toFixed(1);
  let s='<defs><marker id="'+mk+'" markerUnits="userSpaceOnUse" markerWidth="5" markerHeight="5" refX="4.4" refY="2.5" orient="auto"><path class="mh" d="M0 .6L4.4 2.5 0 4.4"/></marker></defs><text class="title" x="'+L+'" y="14">'+title+'</text>';
  // ply fills between the axis and the stress, then the interface lines
  segs.forEach(g=>{
    const y0=Y(g.z0),y1=Y(g.z1),poly=(ya,va,yb,vb,k)=>'<path class="pf '+k+'" d="M'+f(x0)+','+f(ya)+'L'+f(X(va))+','+f(ya)+'L'+f(X(vb))+','+f(yb)+'L'+f(x0)+','+f(yb)+'Z"/>';
    if(g.v0*g.v1<0){const t=g.v0/(g.v0-g.v1),yc=y0+(y1-y0)*t;s+=poly(y0,g.v0,yc,0,g.v0>0?'pos':'neg')+poly(yc,0,y1,g.v1,g.v1>0?'pos':'neg')}
    else s+=poly(y0,g.v0,y1,g.v1,g.v0+g.v1>=0?'pos':'neg');
  });
  segs.forEach(g=>s+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+f(Y(g.z0))+'" y2="'+f(Y(g.z0))+'"/>');
  s+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+f(T+phh)+'" y2="'+f(T+phh)+'"/>';
  // stress arrows from the axis to the profile, a few per ply
  segs.forEach(g=>{
    const ph=Y(g.z1)-Y(g.z0),n=Math.max(1,Math.min(6,Math.round(ph/9)));
    for(let k=0;k<n;k++){const t=(k+.5)/n,v=g.v0+(g.v1-g.v0)*t,y=Y(g.z0)+ph*t;if(Math.abs(X(v)-x0)>5)s+='<line class="pa" x1="'+f(x0)+'" y1="'+f(y)+'" x2="'+f(X(v))+'" y2="'+f(y)+'" marker-end="url(#'+mk+')"/>'}
  });
  // outline: each ply's line, joined by a horizontal step at the interface
  let d='';segs.forEach((g,i)=>{d+=(i?'L':'M')+f(X(g.v0))+','+f(Y(g.z0))+'L'+f(X(g.v1))+','+f(Y(g.z1))});
  s+='<path class="po" d="'+d+'"/><line class="zero" x1="'+f(x0)+'" x2="'+f(x0)+'" y1="'+T+'" y2="'+f(T+phh)+'"/>';
  // x axis on the middle surface
  const ym=Y(0);
  s+='<line class="midl" x1="'+L+'" x2="'+(W-R)+'" y1="'+f(ym)+'" y2="'+f(ym)+'"/><text class="ax" x="'+(W-R-3)+'" y="'+f(ym-4)+'" text-anchor="end">x</text>';
  // circled ply numbers on the right when the plies are tall enough
  segs.forEach(g=>{const ph=Y(g.z1)-Y(g.z0);if(ph<13)return;const y=Y(g.z0)+ph/2;s+='<circle class="cn" cx="'+(W-R+13)+'" cy="'+f(y)+'" r="8"/><text class="cnt" x="'+(W-R+13)+'" y="'+f(y+3.5)+'" text-anchor="middle">'+g.n+'</text>'});
  s+='<text x="'+(L-5)+'" y="'+(T+4)+'" text-anchor="end">'+fmt(zmin,2)+'</text><text x="'+(L-5)+'" y="'+(T+phh+4)+'" text-anchor="end">'+fmt(zmax,2)+'</text><text x="'+(L-5)+'" y="'+f(ym+4)+'" text-anchor="end">0</text>'+
    '<line class="zax" x1="7" y1="'+(T+12)+'" x2="7" y2="'+(T+44)+'" marker-end="url(#'+mk+')"/><text class="ax" x="12" y="'+(T+34)+'">z</text>';
  s+='<text x="'+L+'" y="'+(H-10)+'" text-anchor="start">'+fmt(-vmax,0)+'</text><text x="'+f(x0)+'" y="'+(H-10)+'" text-anchor="middle">0</text><text x="'+(W-R)+'" y="'+(H-10)+'" text-anchor="end">'+fmt(vmax,0)+'</text>';
  el.setAttribute('viewBox','0 0 '+W+' '+H);
  el.innerHTML=s;
  el.setAttribute('aria-label',title+' by ply, top to bottom');
  inspectLayers(el,segs,Y,L,pw,g=>'Ply '+g.n+' · '+title+'\nTop '+fmt(g.v0,3)+' · Bottom '+fmt(g.v1,3)+'\nz = '+fmt(g.z0,4)+' to '+fmt(g.z1,4)+' mm');
  },180);
}
// Load factor against one midplane strain or curvature. The slope falls each time plies fail.
// stages: [{lam, before, after, from, to, text}], one per load level, for failure cycles from to to.
// after is null once every ply has failed.
function failureChart(el,start,stages,name,unit,digits){
  responsiveChart(el,W=>{
    const H=280,L=58,R=22,T=20,B=56,xs=[0,start,...stages.flatMap(g=>g.after===null?[g.before]:[g.before,g.after])],
      span=Math.max(...xs)-Math.min(...xs),xmin=Math.min(...xs)-(Math.min(...xs)<0?span*.07:0),xmax=Math.max(...xs)+(Math.max(...xs)>0?span*.07:0),
      ymax=stages[stages.length-1].lam*1.14,X=v=>L+(W-L-R)*(v-xmin)/(xmax-xmin),Y=v=>T+(H-T-B)*(1-v/ymax),f=v=>v.toFixed(2);
    let s='',x=start,y=0,load='',drop='';
    niceTicks(0,ymax,5).forEach(v=>s+='<line class="grid" x1="'+L+'" x2="'+(W-R)+'" y1="'+f(Y(v))+'" y2="'+f(Y(v))+'"/><text x="'+(L-8)+'" y="'+f(Y(v)+4)+'" text-anchor="end">'+fmt(v,4)+'</text>');
    niceTicks(xmin,xmax,W<440?3:6).forEach(v=>s+='<text x="'+f(X(v))+'" y="'+(H-33)+'" text-anchor="middle">'+fmt(v,4)+'</text>');
    s+='<line class="axis" x1="'+L+'" x2="'+(W-R)+'" y1="'+f(Y(0))+'" y2="'+f(Y(0))+'"/><line class="zero" x1="'+f(X(0))+'" x2="'+f(X(0))+'" y1="'+T+'" y2="'+f(Y(0))+'"/>';
    for(const g of stages){
      load+='M'+f(X(x))+','+f(Y(y))+'L'+f(X(g.before))+','+f(Y(g.lam));
      if(g.after!==null)drop+='M'+f(X(g.before))+','+f(Y(g.lam))+'H'+f(X(g.after));
      x=g.after;y=g.lam;
    }
    s+='<path class="drop" d="'+drop+'"/><path class="long" d="'+load+'"/>';
    // The curve climbs away from the origin, so the clear side of a marker is the one facing the load axis.
    // Neighbors too close for separate labels share a range.
    const side=stages[stages.length-1].before<start?1:-1,range=g=>g.from===g.to?''+g.from:g.from+'–'+g.to,tags=[];
    for(const g of stages){
      const cx=X(g.before),cy=Y(g.lam),near=tags[tags.length-1];
      s+='<circle class="failMark" cx="'+f(cx)+'" cy="'+f(cy)+'" r="5" stroke-width="2"/>';
      if(near&&Math.abs(near.cx-cx)<30&&near.cy-cy<16)near.to=g.to;
      else tags.push({cx,cy,from:g.from,to:g.to});
    }
    for(const g of tags)s+='<text class="failTag" x="'+f(g.cx+side*8)+'" y="'+f(g.cy-7)+'" text-anchor="'+(side<0?'end':'start')+'">'+range(g)+'</text>';
    s+='<text x="'+(L+(W-L-R)/2)+'" y="'+(H-6)+'" text-anchor="middle">'+(name.startsWith('κ')?'Curvature ':'Midplane strain ')+name+' ('+unit+')</text>'+
      '<text transform="translate(12 '+(T+(H-T-B)/2)+') rotate(-90)" text-anchor="middle">Load factor λ</text>';
    el.setAttribute('viewBox','0 0 '+W+' '+H);
    el.innerHTML=s;
    const samples=stages.flatMap(g=>{
      const cycle=(g.from===g.to?'Cycle ':'Cycles ')+range(g),read=v=>' · λ = '+fmt(g.lam,3)+'\n'+name+' = '+fmt(v,digits)+' '+unit,
        list=[{v:g.before,lam:g.lam,text:cycle+read(g.before)+'\n'+g.text}];
      if(g.after!==null)list.push({v:g.after,lam:g.lam,text:'After '+cycle.toLowerCase()+read(g.after)});
      return list;
    });
    inspectChart(el,samples.length,0,(px,py)=>{
      const d=samples.map(p=>(px-X(p.v))**2+(py-Y(p.lam))**2);
      return d.indexOf(Math.min(...d));
    },i=>{
      const p=samples[i],px=X(p.v),py=Y(p.lam);
      return {x:px,y:py,text:p.text,mark:'<path class="guide" d="M'+L+' '+f(py)+'H'+f(px)+'V'+f(Y(0))+'"/><circle class="locator" cx="'+f(px)+'" cy="'+f(py)+'" r="5"/>'};
    });
  });
}
// Slide-style figure: hatched lamina, global x-y axes and local 1-2 axes rotated by theta (degrees, counterclockwise).
function axesFigure(el,angle){
  const cx=150,cy=130,th=angle*Math.PI/180,P=(r,a)=>[cx+r*Math.cos(a),cy-r*Math.sin(a)].map(v=>v.toFixed(1)).join(','),
    xy=(r,a)=>[cx+r*Math.cos(a),cy-r*Math.sin(a)];
  let s='<defs><pattern id="fibs" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate('+(-angle)+')"><path class="fib" d="M0 5H10"/></pattern>'+
    '<marker id="arrG" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path class="mg" d="M0 0L7 3.5 0 7Z"/></marker>'+
    '<marker id="arrL" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path class="ml" d="M0 0L7 3.5 0 7Z"/></marker></defs>'+
    '<rect class="lam" x="55" y="60" width="190" height="130"/><rect x="55" y="60" width="190" height="130" fill="url(#fibs)"/>'+
    '<path class="gl" d="M26,'+cy+'H284" marker-end="url(#arrG)"/><path class="gl" d="M'+cx+',206V16" marker-end="url(#arrG)"/>'+
    '<path class="lc" d="M'+cx+','+cy+'L'+P(104,th)+'" marker-end="url(#arrL)"/><path class="lc" d="M'+cx+','+cy+'L'+P(80,th+Math.PI/2)+'" marker-end="url(#arrL)"/>';
  if(Math.abs(angle)>=3)s+='<path class="arc" d="M'+P(44,0)+' A44 44 0 0 '+(angle>0?0:1)+' '+P(44,th)+'" marker-end="url(#arrL)"/>';
  const t=xy(62,th/2),l1=xy(119,th),l2=xy(95,th+Math.PI/2);
  s+='<circle class="dot" cx="'+cx+'" cy="'+cy+'" r="2.6"/>';
  if(Math.abs(angle)>=16)s+='<text x="'+t[0].toFixed(1)+'" y="'+(t[1]+4).toFixed(1)+'" text-anchor="middle">θ</text>';
  s+='<text class="g" x="288" y="'+(cy-6)+'" text-anchor="end">x</text><text class="g" x="'+(cx+8)+'" y="20">y</text>'+
    '<text class="n" x="'+l1[0].toFixed(1)+'" y="'+(l1[1]+4).toFixed(1)+'" text-anchor="middle">1</text><text class="n" x="'+l2[0].toFixed(1)+'" y="'+(l2[1]+4).toFixed(1)+'" text-anchor="middle">2</text>';
  el.innerHTML=s;
  el.setAttribute('aria-label','Ply angle '+angle+' degrees. Axis 1 follows the fibers and axis 2 runs across them.');
  inspectChart(el,3,0,(x,y)=>{
    const a=Math.atan2(cy-y,x-cx)-th;
    if(Math.hypot(x-cx,y-cy)<46)return 0;
    return Math.cos(a)>Math.sin(a)?1:2;
  },i=>{
    const [x,y]=[t,l1,l2][i];
    const text=['θ = '+angle+'° relative to x','Axis 1 · along the fibers\nθ = '+angle+'°','Axis 2 · across the fibers\nθ + 90° = '+(angle+90)+'°'][i];
    return {x,y,text,mark:i?'<path class="highlightAxis" d="M'+cx+' '+cy+'L'+x+' '+y+'"/>':'<circle class="locator" cx="'+cx+'" cy="'+cy+'" r="5"/>'};
  });
}
// Side cross-section of the laminate, after the lecture 9 slide "Laminated plate geometry and ply numbering system".
// Plies are numbered top to bottom, z points down from the middle surface, z_k is the lower face of ply k.
function sideFigure(el,plies,r,first){
  // Ply heights are drawn in proportion to their thickness; the overall height depends only on the ply count.
  const N=plies.length,avg=N<=8?36:N<=16?27:Math.max(7,Math.floor(440/N)),top=36,L=58,Wb=180,W=358,body=Math.max(112,N*avg),H=top*2+body,mid=top+body/2,h=r.h,R=L+Wb,
    zk=k=>k<N?r.plies[k].z0:r.plies[N-1].z1,Y=z=>top+body*(z+h/2)/h,yk=k=>Y(zk(k)),sub=(k,v)=>'z<tspan class="sub" dy="3">'+k+'</tspan><tspan dy="-3"> = '+v+'</tspan>';
  let s='<defs><marker id="dimarr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path class="ml" d="M0 0L7 3.5 0 7Z"/></marker></defs>';
  plies.forEach((pl,i)=>{
    const a=pl.a,pct=Math.round(Math.min(90,Math.abs(a))/90*100),y=yk(i),ph=yk(i+1)-y;
    s+='<rect class="sp'+(i===first?' first':'')+'" style="fill:color-mix(in srgb,var(--ply-hi) '+pct+'%,var(--ply-lo))" x="'+L+'" y="'+y+'" width="'+Wb+'" height="'+ph+'"/>';
    if(ph>=14){
      if(a===0)for(let yy=y+6;yy<y+ph-3;yy+=7)s+='<line class="fibl" x1="'+L+'" x2="'+R+'" y1="'+yy+'" y2="'+yy+'"/>';
      else if(Math.abs(a)===90)for(let yy=y+7;yy<y+ph-3;yy+=9)for(let xx=L+12;xx<R-4;xx+=15)s+='<circle class="fibd" cx="'+xx+'" cy="'+yy+'" r="2.2"/>';
      else{const rx=(3+9*Math.abs(Math.cos(a*Math.PI/180))).toFixed(1);for(let yy=y+7;yy<y+ph-3;yy+=9)for(let xx=L+18;xx<R-8;xx+=30)s+='<ellipse class="fibd" cx="'+xx+'" cy="'+yy+'" rx="'+rx+'" ry="2.2"/>'}
    }
  });
  s+='<rect class="bodyline" x="'+L+'" y="'+top+'" width="'+Wb+'" height="'+body+'"/>';
  plies.forEach((pl,i)=>{
    const ph=yk(i+1)-yk(i);
    if(ph<16)return;
    const t=(i+1)+' · '+pl.a+'°'+(pl.mat?' '+MAT_SHORT[pl.mat]:''),y=yk(i)+ph/2,small=ph<21,pw=Math.min(Wb-8,t.length*(small?7:8)+10),pH=small?ph-2:20;
    s+='<rect class="pill" x="'+(L+5)+'" y="'+(y-pH/2)+'" width="'+pw+'" height="'+pH+'" rx="2"/><text'+(small?' style="font-size:13px"':'')+' x="'+(L+9)+'" y="'+(y+5)+'">'+t+'</text>';
  });
  // Keep the dimension line outside the plies, even for a very thin center ply.
  const lower=top+body;
  s+='<line class="midl" x1="'+(L-6)+'" x2="'+(R+4)+'" y1="'+mid+'" y2="'+mid+'"/>'+
    '<path class="ext" d="M25 '+top+'H'+L+'M25 '+lower+'H'+L+'"/>'+
    '<line class="dim" x1="32" x2="32" y1="'+top+'" y2="'+lower+'" marker-start="url(#dimarr)" marker-end="url(#dimarr)"/>'+
    '<text transform="translate(19 '+mid+') rotate(-90)" text-anchor="middle">t = '+fmt(h,4)+' mm</text>';
  let previous=-Infinity;
  for(let k=0;k<=N;k++){
    const y=yk(k);
    s+='<line class="ext" x1="'+R+'" x2="'+(R+8)+'" y1="'+y+'" y2="'+y+'"/>';
    if(k!==N&&(y-previous<21||lower-y<21))continue;
    previous=y;
    s+='<text x="'+(R+13)+'" y="'+(y+5)+'">'+sub(k,fmt(zk(k),4))+'</text>';
  }
  s+='<text x="'+L+'" y="21">Top surface</text><text x="'+(R+13)+'" y="21">z (mm) ↓</text>'+
    '<text x="'+L+'" y="'+(lower+24)+'">Bottom surface</text>';
  el.innerHTML='<svg class="chart sidefig" viewBox="0 0 '+W+' '+H+'" aria-label="Ply thicknesses and z coordinates from the midplane">'+s+'</svg>';
  inspectLayers(el.querySelector('svg'),r.plies,Y,L,Wb,(p,i)=>{
    const material=names[p.mat||$('stackMaterial').value]||'Shared lamina';
    return 'Ply '+(i+1)+' · '+p.a+'° · '+material+'\nThickness '+fmt(p.z1-p.z0,5)+' mm\nz = '+fmt(p.z0,5)+' to '+fmt(p.z1,5)+' mm';
  });
}
