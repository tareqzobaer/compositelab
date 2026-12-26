'use strict';
// "Calculation steps": each tool's solution written out with the numbers filled in.
// The order, symbols and units follow the lecture slides named above each function.
// Output is HTML with $$...$$ blocks that the page typesets with KaTeX.

// Number for TeX: 4 significant figures, scientific form outside 1e-3..1e6.
function tn(v,sig=4){
  if(!Number.isFinite(v))return v>0?'\\infty':'-\\infty';
  if(Math.abs(v)<1e-300)return '0';
  let e=Math.floor(Math.log10(Math.abs(v))),m=Number((v/10**e).toPrecision(sig));
  if(Math.abs(m)>=10){m/=10;e++}
  if(e<-3||e>5)return m+'\\times10^{'+e+'}';
  return String(Number(v.toPrecision(sig)));
}
// Matrix and column vector. Entries far below the largest one are round-off and print as 0.
function texM(m,sig){
  const mx=Math.max(...m.flat().map(Math.abs));
  return '\\begin{bmatrix}'+m.map(r=>r.map(v=>tn(Math.abs(v)<mx*1e-10?0:v,sig)).join('&')).join('\\\\')+'\\end{bmatrix}';
}
const texV=(v,sig)=>texM(v.map(x=>[x]),sig);
const col=(...names)=>'\\begin{bmatrix}'+names.join('\\\\')+'\\end{bmatrix}';
const scaled=(m,k)=>m.map(r=>r.map(v=>v*k));
// Zero the entries that are round-off next to ref, the size of the terms that were added up.
const tidy=(v,ref)=>v.map(x=>Array.isArray(x)?tidy(x,ref):Math.abs(x)<ref*1e-10?0:x);
const stepBox=(title,body)=>'<div class="step"><h4>'+title+'</h4>'+body+'</div>';
const numbered=list=>list.map(([title,body],i)=>stepBox((i+1)+'. '+title,body)).join('');
// Keep each expression intact but let separate equalities wrap between columns. "<R" would start an HTML tag.
const disp=tex=>'<div class="steq">'+tex.replace(/</g,'&lt;').split(/,\\q{1,2}uad\s*/).map(part=>'<div>$$'+part+'$$</div>').join('')+'</div>';
const note=t=>'<p>'+t+'</p>';
// Units go in \text{}, except ·, μ, ° and superscripts, which KaTeX can only set in math mode.
const unit=u=>'\\;\\text{'+u.replace(/·/g,'}\\cdot\\text{').replace(/μ/g,'}\\mu\\text{').replace(/°/g,'}^\\circ\\text{').replace(/\^(\d)/g,'}^$1\\text{')+'}';

// Symbols as in Table 2.1 and the lecture 6 slides.
const ultimate=(symbol,i,sign)=>'('+symbol+'_{'+i+'}'+(sign?'^'+sign:'')+')_{\\text{ult}}';
const SYM={s1T:ultimate('\\sigma',1,'T'),s1C:ultimate('\\sigma',1,'C'),s2T:ultimate('\\sigma',2,'T'),s2C:ultimate('\\sigma',2,'C'),t12:ultimate('\\tau',12),
  e1T:ultimate('\\varepsilon',1,'T'),e1C:ultimate('\\varepsilon',1,'C'),e2T:ultimate('\\varepsilon',2,'T'),e2C:ultimate('\\varepsilon',2,'C'),g12:ultimate('\\gamma',12)};
const stress12=col('\\sigma_1','\\sigma_2','\\tau_{12}'),stressXY=col('\\sigma_x','\\sigma_y','\\tau_{xy}'),
  strain12=col('\\varepsilon_1','\\varepsilon_2','\\gamma_{12}'),strainXY=col('\\varepsilon_x','\\varepsilon_y','\\gamma_{xy}'),
  half12=col('\\varepsilon_1','\\varepsilon_2','\\gamma_{12}/2'),halfXY=col('\\varepsilon_x','\\varepsilon_y','\\gamma_{xy}/2');
const T_TEX='\\begin{bmatrix}c^2&s^2&2sc\\\\s^2&c^2&-2sc\\\\-sc&sc&c^2-s^2\\end{bmatrix}';
function tMatrix(angle){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [[c*c,s*s,2*s*c],[s*s,c*c,-2*s*c],[-s*c,s*c,c*c-s*s]];
}
const cosSin=angle=>'c=\\cos('+tn(angle)+'^\\circ)='+tn(Math.cos(angle*Math.PI/180))+',\\qquad s=\\sin('+tn(angle)+'^\\circ)='+tn(Math.sin(angle*Math.PI/180));
const Q_TEX='Q_{11}=\\frac{E_1}{1-\\nu_{21}\\nu_{12}},\\quad Q_{12}=\\frac{\\nu_{12}E_2}{1-\\nu_{21}\\nu_{12}},\\quad Q_{22}=\\frac{E_2}{1-\\nu_{21}\\nu_{12}},\\quad Q_{66}=G_{12}';

// Lamina: lecture 5, problem 1 (slide 14) for a ply along the x axis and problem 2 (slide 22) for an angle lamina.
function stepsLamina(p,angle,s){
  const E1=p.E1*1e9,E2=p.E2*1e9,G=p.G*1e9,n12=p.nu,n21=n12*E2/E1,den=1-n12*n21,
    S=[[1/E1,-n12/E1,0],[-n12/E1,1/E2,0],[0,0,1/G]],Q=scaled(qmatrix(p),1e6),sx=s.map(v=>v*1e6),perPa=unit('Pa')+'^{-1}',list=[];
  list.push(['Compliance matrix',disp('[S]=\\begin{bmatrix}\\frac{1}{E_1}&-\\frac{\\nu_{12}}{E_1}&0\\\\[5pt]-\\frac{\\nu_{12}}{E_1}&\\frac{1}{E_2}&0\\\\[5pt]0&0&\\frac{1}{G_{12}}\\end{bmatrix},\\quad ='+texM(S)+perPa)+
    note('The material properties in SI units are $E_1 = '+tn(E1)+'$ Pa, $E_2 = '+tn(E2)+'$ Pa, $\\nu_{12} = '+tn(n12)+'$ and $G_{12} = '+tn(G)+'$ Pa.')]);
  list.push(['Minor Poisson’s ratio',disp('\\nu_{21}=\\nu_{12}\\,\\frac{E_2}{E_1}='+tn(n12)+'\\times\\frac{'+tn(p.E2)+'}{'+tn(p.E1)+'}='+tn(n21))]);
  list.push(['Reduced stiffness matrix',disp(Q_TEX)+disp('1-\\nu_{21}\\nu_{12}='+tn(den,5)+',\\qquad [Q]='+texM(Q)+unit('Pa'))]);
  if(angle===0){
    const e=mv(S,sx);
    list.push(['Strains in the 1–2 axes',disp(strain12+'=[S]'+stress12+',\\quad ='+texM(S)+texV(sx)+',\\quad ='+texV(e))+
      note('At $\\theta = 0^\\circ$ the local and global axes coincide, so $[\\bar S]=[S]$, $[\\bar Q]=[Q]$ and the applied stresses are $\\sigma_1$, $\\sigma_2$ and $\\tau_{12}$.')]);
    return numbered(list);
  }
  const T=tMatrix(angle),[[c2,s2]]=T,Qb=scaled(qbar(p,angle),1e6),Sb=inverse(Qb),exy=mv(Sb,sx),half=[exy[0],exy[1],exy[2]/2],e12=mv(T,half),s12=mv(T,s);
  list.push(['Transformed compliance matrix',disp(cosSin(angle))+
    disp('\\bar S_{11}=S_{11}c^4+(2S_{12}+S_{66})s^2c^2+S_{22}s^4,\\quad \\bar S_{12}=S_{12}(s^4+c^4)+(S_{11}+S_{22}-S_{66})s^2c^2,\\quad \\bar S_{22}=S_{11}s^4+(2S_{12}+S_{66})s^2c^2+S_{22}c^4,\\quad '+
      '\\bar S_{16}=(2S_{11}-2S_{12}-S_{66})sc^3-(2S_{22}-2S_{12}-S_{66})s^3c,\\quad \\bar S_{26}=(2S_{11}-2S_{12}-S_{66})s^3c-(2S_{22}-2S_{12}-S_{66})sc^3,\\quad \\bar S_{66}=2(2S_{11}+2S_{22}-4S_{12}-S_{66})s^2c^2+S_{66}(s^4+c^4)')+
    disp('\\bar S_{11}='+tn(S[0][0])+'('+tn(c2*c2)+')+[2('+tn(S[0][1])+')+'+tn(S[2][2])+']('+tn(s2*c2)+'),\\quad +'+tn(S[1][1])+'('+tn(s2*s2)+')='+tn(Sb[0][0])+perPa)+
    disp('[\\bar S]='+texM(Sb)+perPa)]);
  list.push(['Transformed reduced stiffness matrix',disp('[\\bar Q]=[\\bar S]^{-1}='+texM(Qb)+unit('Pa'))]);
  list.push(['Global strains',disp(strainXY+'=[\\bar S]'+stressXY+',\\quad ='+texM(Sb)+texV(sx)+',\\quad ='+texV(exy))]);
  list.push(['Local strains',disp(half12+'=[T]'+halfXY+',\\qquad [T]='+T_TEX+'='+texM(T))+
    disp(half12+'='+texM(T)+texV(half)+'='+texV(e12)+',\\quad\\Rightarrow\\;'+strain12+'='+texV([e12[0],e12[1],2*e12[2]]))]);
  list.push(['Local stresses',disp(stress12+'=[T]'+stressXY+'='+texM(T)+texV(s)+'='+texV(tidy(s12,Math.max(...s.map(Math.abs))))+unit('MPa'))]);
  list.push(['Principal stresses',principalStresses(s)]);
  list.push(['Off-axis moduli',disp('E_x=\\frac{1}{\\bar S_{11}}='+tn(1/Sb[0][0]/1e9)+unit('GPa')+',\\qquad E_y=\\frac{1}{\\bar S_{22}}='+tn(1/Sb[1][1]/1e9)+unit('GPa'))]);
  return numbered(list);
}
function principalStresses([x,y,t]){
  const mean=(x+y)/2,r=Math.hypot((x-y)/2,t),big=Math.max(Math.abs(x),Math.abs(y),Math.abs(t)),v=tidy([mean+r,mean-r],big);
  let h=disp('\\sigma_{\\max,\\min}=\\frac{\\sigma_x+\\sigma_y}{2}\\pm\\sqrt{\\left(\\frac{\\sigma_x-\\sigma_y}{2}\\right)^2+\\tau_{xy}^2}='+tn(mean)+'\\pm'+tn(r))+
    disp('\\sigma_{\\max}='+tn(v[0])+unit('MPa')+',\\qquad \\sigma_{\\min}='+tn(v[1])+unit('MPa'));
  if(r>0)h+=disp('\\tan 2\\theta_p=\\frac{2\\tau_{xy}}{\\sigma_x-\\sigma_y},\\quad\\Rightarrow\\;\\theta_p='+tn(Math.atan2(2*t,x-y)*90/Math.PI)+'^\\circ')+
    note('$\\theta_p$ is the angle from the x axis to the direction of $\\sigma_{\\max}$.');
  return h;
}

// Micromechanics: lecture 7, problems 1 to 7, then lecture 8, problems 1 and 2.
function stepsMicro(c,v,model,xi,r,mass){
  const w=1-v,rho=unit('kg/m^3'),list=[],vol=mass/r.rho;
  list.push(['Density of the lamina',disp('V_f='+tn(v)+',\\qquad V_m=1-V_f='+tn(w))+
    disp('\\rho_c=\\rho_fV_f+\\rho_mV_m='+tn(c.rhof)+'('+tn(v)+')+'+tn(c.rhom)+'('+tn(w)+')='+tn(r.rho)+rho)]);
  list.push(['Mass fractions',disp('W_f=\\frac{\\rho_f}{\\rho_c}V_f=\\frac{'+tn(c.rhof)+'}{'+tn(r.rho)+'}('+tn(v)+')='+tn(r.wf)+
    ',\\qquad W_m=\\frac{\\rho_m}{\\rho_c}V_m=\\frac{'+tn(c.rhom)+'}{'+tn(r.rho)+'}('+tn(w)+')='+tn(1-r.wf))]);
  list.push(['Volume of the lamina',disp('w_c=\\rho_cv_c,\\quad\\Rightarrow\\;v_c=\\frac{w_c}{\\rho_c}=\\frac{'+tn(mass)+'}{'+tn(r.rho)+'}='+tn(vol)+unit('m^3'))]);
  list.push(['Volume and mass of the fibers and matrix',
    disp('v_f=V_fv_c='+tn(v)+'('+tn(vol)+')='+tn(v*vol)+unit('m^3')+',\\qquad v_m=V_mv_c='+tn(w)+'('+tn(vol)+')='+tn(w*vol)+unit('m^3'))+
    disp('w_f=\\rho_fv_f='+tn(c.rhof)+'('+tn(v*vol)+')='+tn(c.rhof*v*vol)+unit('kg')+',\\qquad w_m=\\rho_mv_m='+tn(c.rhom)+'('+tn(w*vol)+')='+tn(c.rhom*w*vol)+unit('kg'))]);
  list.push(['Longitudinal modulus and load carried by the fibers',
    disp('E_1=E_fV_f+E_mV_m='+tn(c.Ef)+'('+tn(v)+')+'+tn(c.Em)+'('+tn(w)+')='+tn(r.E1)+unit('GPa'))+
    disp('\\frac{F_f}{F_c}=\\frac{E_f}{E_1}V_f=\\frac{'+tn(c.Ef)+'}{'+tn(r.E1)+'}('+tn(v)+')='+tn(r.load))]);
  // Inverse rule of mixtures for E2 or G12.
  const inverseMix=(P,sub,pf,pm)=>{const y=1/(v/pf+w/pm);
    return disp('\\frac{1}{'+P+'_{'+sub+'}}=\\frac{V_f}{'+P+'_f}+\\frac{V_m}{'+P+'_m}=\\frac{'+tn(v)+'}{'+tn(pf)+'}+\\frac{'+tn(w)+'}{'+tn(pm)+'}='+tn(1/y)+unit('GPa')+'^{-1},\\quad\\Rightarrow\\;'+P+'_{'+sub+'}='+tn(y)+unit('GPa'))};
  // Halpin–Tsai with the numbers for one value of xi.
  const ht=(P,sub,pf,pm,x)=>{const {eta,value}=halpinTsai(pf,pm,v,x),q=tn(pf/pm);
    return disp('\\eta=\\frac{('+P+'_f/'+P+'_m)-1}{('+P+'_f/'+P+'_m)+\\xi}=\\frac{'+q+'-1}{'+q+'+'+tn(x)+'}='+tn(eta))+
      disp('\\frac{'+P+'_{'+sub+'}}{'+P+'_m}=\\frac{1+\\xi\\eta V_f}{1-\\eta V_f}=\\frac{1+'+tn(x)+'('+tn(eta)+')('+tn(v)+')}{1-'+tn(eta)+'('+tn(v)+')}='+tn(value/pm)+',\\quad\\Rightarrow\\;'+P+'_{'+sub+'}='+tn(value)+unit('GPa'))};
  const som=(pf,pm)=>tn(1/(v/pf+w/pm)),isHT=model==='ht';
  list.push(['Transverse modulus ('+(isHT?'Halpin–Tsai':'strength of materials')+')',isHT?
    disp('\\xi='+tn(xi))+ht('E','2',c.Ef,c.Em,xi)+note('The lecture uses $\\xi = 2$ for circular fibers in a square array. The strength of materials approach gives $E_2 = '+som(c.Ef,c.Em)+'$ GPa.'):
    inverseMix('E','2',c.Ef,c.Em)]);
  list.push(['Poisson’s ratios',disp('\\nu_{12}=\\nu_fV_f+\\nu_mV_m='+tn(c.nuf)+'('+tn(v)+')+'+tn(c.num)+'('+tn(w)+')='+tn(r.nu))+
    disp('\\nu_{21}=\\nu_{12}\\frac{E_2}{E_1}='+tn(r.nu)+'\\times\\frac{'+tn(r.E2)+'}{'+tn(r.E1)+'}='+tn(r.nu*r.E2/r.E1))]);
  list.push(['In-plane shear modulus ('+(isHT?'Halpin–Tsai':'strength of materials')+')',isHT?
    note('For circular fibers in a square array, $\\xi = 1$. This gives reasonable results for fiber volume fractions up to 0.5.')+ht('G','12',c.Gf,c.Gm,1)+
    note('Hewitt and Malherbe suggested a reinforcing factor that depends on the fiber volume fraction.')+disp('\\xi=1+40V_f^{10}=1+40('+tn(v)+')^{10}='+tn(xiShear(v)))+ht('G','12',c.Gf,c.Gm,xiShear(v))+
    note('The strength of materials approach gives $G_{12} = '+som(c.Gf,c.Gm)+'$ GPa.'):
    inverseMix('G','12',c.Gf,c.Gm)]);
  const ef=c.sf/(c.Ef*1000),em=c.sm/(c.Em*1000),b=c.Em*1000*ef,sf='(\\sigma_f^T)_{\\text{ult}}',sm='(\\sigma_m^T)_{\\text{ult}}',ew='(\\varepsilon_f)_{\\text{ult}}';
  let strength=disp(ew+'=\\frac{(\\sigma_f)_{\\text{ult}}}{E_f}=\\frac{'+tn(c.sf)+'}{'+tn(c.Ef*1000)+'}='+tn(ef)+',\\qquad (\\varepsilon_m)_{\\text{ult}}=\\frac{(\\sigma_m)_{\\text{ult}}}{E_m}=\\frac{'+tn(c.sm)+'}{'+tn(c.Em*1000)+'}='+tn(em));
  if(ef<em)strength+=disp('(\\sigma_1^T)_{\\text{ult}}='+sf+'V_f+'+ew+'E_m(1-V_f),\\quad ='+tn(c.sf)+'('+tn(v)+')+'+tn(ef)+'('+tn(c.Em*1000)+')('+tn(w)+')='+tn(c.sf*v+b*w)+unit('MPa'))+
    disp('V_{f,\\text{minimum}}=\\frac{'+sm+'-E_m'+ew+'}{'+sf+'-E_m'+ew+'+'+sm+'}=\\frac{'+tn(c.sm)+'-'+tn(b)+'}{'+tn(c.sf)+'-'+tn(b)+'+'+tn(c.sm)+'}='+tn((c.sm-b)/(c.sf-b+c.sm)))+
    disp('V_{f,\\text{critical}}=\\frac{'+sm+'-E_m'+ew+'}{'+sf+'-E_m'+ew+'}=\\frac{'+tn(c.sm)+'-'+tn(b)+'}{'+tn(c.sf)+'-'+tn(b)+'}='+tn((c.sm-b)/(c.sf-b)));
  else strength+=note('This model requires the fibers to break at a lower strain than the matrix. The current properties do not meet that condition.');
  list.push(['Ultimate tensile strength',strength]);
  const perC='\\,/^\\circ\\text{C}',micro='\\times10^{-6}';
  list.push(['Coefficients of thermal expansion',
    disp('\\alpha_1=\\frac{1}{E_1}(\\alpha_fE_fV_f+\\alpha_mE_mV_m),\\quad =\\frac{'+tn(c.af)+'('+tn(c.Ef)+')('+tn(v)+')+'+tn(c.am)+'('+tn(c.Em)+')('+tn(w)+')}{'+tn(r.E1)+'}'+micro+'='+tn(r.a1)+micro+perC)+
    disp('\\alpha_2=(1+\\nu_f)\\alpha_fV_f+(1+\\nu_m)\\alpha_mV_m-\\alpha_1\\nu_{12}')+
    disp('\\alpha_2=['+tn(1+c.nuf)+'('+tn(c.af)+')('+tn(v)+')+'+tn(1+c.num)+'('+tn(c.am)+')('+tn(w)+')-'+tn(r.a1)+'('+tn(r.nu)+')]'+micro+'='+tn(r.a2)+micro+perC)]);
  return numbered(list);
}

// Failure theories: lecture 6, problems 1 to 6 (slides 10 to 33). l is the local stress state in MPa.
// Every applied stress is multiplied by the strength ratio R, so each theory becomes a condition on R.
function stepsFailure(p,st,s,angle,l,inter,res){
  const {Xt,Xc,Yt,Yc,S}=st,T=tMatrix(angle),big=Math.max(...s.map(Math.abs)),list=[];
  l=tidy(l,big);
  list.push(['Local stresses',disp('\\sigma_x='+tn(s[0])+'R,\\quad \\sigma_y='+tn(s[1])+'R,\\quad \\tau_{xy}='+tn(s[2])+'R')+
    disp(stress12+'='+T_TEX+stressXY+',\\qquad '+cosSin(angle))+
    disp(stress12+'='+texM(T)+texV(s)+'R='+texV(l)+'R'+unit('MPa'))+
    note('$R$ is the strength ratio, the maximum load that can be applied divided by the load applied. All stress components are multiplied by $R$.')]);
  if(!big)return numbered(list)+note('With zero applied stress, no value of $R$ reaches a failure limit.');
  // One inequality -comp < vR < tens and the range of R that satisfies it.
  const names=['\\sigma_1','\\sigma_2','\\tau_{12}'],strains=['\\varepsilon_1','\\varepsilon_2','\\gamma_{12}'],
    range=(v,[t,c])=>v>0?[-c/v,t/v]:v<0?[t/v,-c/v]:[-Infinity,Infinity],
    inequality=(name,[symT,symC],v,lim)=>{const [lo,hi]=range(v,lim);
      return disp('-'+symC+'<'+name+'<'+symT+',\\quad\\Rightarrow\\;-'+tn(lim[1])+'<'+tn(v)+(v?'R':'')+'<'+tn(lim[0])+
        (v?',\\quad\\Rightarrow\\;'+tn(lo)+'<R<'+tn(hi):''))},
    failsIn=(v,i)=>i===2?'shear':['longitudinal','transverse'][i]+(v[i]>0?' tension':' compression'),
    conclude=(v,limits)=>{const r=v.map((x,i)=>range(x,limits[i])),lo=Math.max(...r.map(x=>x[0])),hi=Math.min(...r.map(x=>x[1])),mode=failsIn(v,r.findIndex(x=>x[1]===hi));
      return disp(tn(lo)+'<R<'+tn(hi))+note('This range satisfies all three conditions. Since $R > 0$, the strength ratio is $R = '+tn(hi)+'$ and the mode of failure is '+mode+'.')};
  const stressLimits=[[Xt,Xc],[Yt,Yc],[S,S]],symbols=[[SYM.s1T,SYM.s1C],[SYM.s2T,SYM.s2C],[SYM.t12,SYM.t12]],R=res.map(r=>r.ratio);
  list.push(['Maximum stress failure theory',l.map((v,i)=>inequality(names[i],symbols[i],v,stressLimits[i])).join('')+conclude(l,stressLimits)+
    note('The load that can be applied just before failure is')+
    disp('\\sigma_x='+tn(R[0]*s[0])+unit('MPa')+',\\quad \\sigma_y='+tn(R[0]*s[1])+unit('MPa')+',\\quad \\tau_{xy}='+tn(R[0]*s[2])+unit('MPa'))]);
  const E1=p.E1*1000,E2=p.E2*1000,G=p.G*1000,Sm=[[1/E1,-p.nu/E1,0],[-p.nu/E1,1/E2,0],[0,0,1/G]],e0=localStrain(l,p),e=tidy(e0,Math.max(...e0.map(Math.abs))),
    strainLimits=[[Xt/E1,Xc/E1],[Yt/E2,Yc/E2],[S/G,S/G]],strainSymbols=[[SYM.e1T,SYM.e1C],[SYM.e2T,SYM.e2C],[SYM.g12,SYM.g12]],
    limit=(sym,strength,modulus,a,b)=>sym+'=\\frac{'+strength+'}{'+modulus+'}=\\frac{'+tn(a)+'}{'+tn(b)+'}='+tn(a/b);
  list.push(['Maximum strain failure theory',
    disp(strain12+'=\\begin{bmatrix}S_{11}&S_{12}&0\\\\S_{12}&S_{22}&0\\\\0&0&S_{66}\\end{bmatrix}'+stress12+',\\quad ='+texM(Sm)+texV(l)+'R,\\quad ='+texV(e)+'R')+
    note('With the stresses in MPa, $[S]$ is in MPa⁻¹. The ultimate strains assume a linear response until failure.')+
    disp([limit(SYM.e1T,SYM.s1T,'E_1',Xt,E1),limit(SYM.e1C,SYM.s1C,'E_1',Xc,E1),limit(SYM.e2T,SYM.s2T,'E_2',Yt,E2),limit(SYM.e2C,SYM.s2C,'E_2',Yc,E2),limit(SYM.g12,SYM.t12,'G_{12}',S,G)].join(',\\quad '))+
    e.map((v,i)=>inequality(strains[i],strainSymbols[i],v,strainLimits[i])).join('')+conclude(e,strainLimits)]);
  // Both Tsai–Hill forms with the strengths filled in. x2 divides both stresses of the interaction term.
  const ratio=(v,d)=>'\\left(\\frac{'+tn(v)+'R}{'+tn(d)+'}\\right)',
    hill=(x1,x2,y,r)=>disp(ratio(l[0],x1)+'^2-'+ratio(l[0],x2)+ratio(l[1],x2)+'+'+ratio(l[1],y)+'^2+'+ratio(l[2],S)+'^2<1')+
      disp(tn(r.index)+'R^2<1,\\quad\\Rightarrow\\;R<\\frac{1}{\\sqrt{'+tn(r.index)+'}}='+tn(r.ratio));
  list.push(['Tsai–Hill failure theory',
    disp('\\left[\\frac{\\sigma_1}{'+SYM.s1T+'}\\right]^2-\\left[\\frac{\\sigma_1\\sigma_2}{(\\sigma_1^T)^2_{\\text{ult}}}\\right]+\\left[\\frac{\\sigma_2}{'+SYM.s2T+'}\\right]^2+\\left[\\frac{\\tau_{12}}{'+SYM.t12+'}\\right]^2<1')+
    hill(Xt,Xt,Yt,res[2])+note('This form uses the tensile strengths for both signs of stress.')]);
  const pick=(v,t,c)=>v>=0?t:c,sign=(name,v)=>name+(v>0?'>0':v<0?'<0':'=0'),X1=pick(l[0],Xt,Xc),X2=pick(l[1],Xt,Xc),Y=pick(l[1],Yt,Yc);
  list.push(['Modified Tsai–Hill failure theory',
    disp('\\left[\\frac{\\sigma_1}{X_1}\\right]^2-\\left[\\left(\\frac{\\sigma_1}{X_2}\\right)\\left(\\frac{\\sigma_2}{X_2}\\right)\\right]+\\left[\\frac{\\sigma_2}{Y}\\right]^2+\\left[\\frac{\\tau_{12}}{S}\\right]^2<1')+
    disp('X_1='+pick(l[0],SYM.s1T,SYM.s1C)+'='+tn(X1)+'\\;\\text{ as }'+sign('\\sigma_1',l[0])+',\\quad X_2='+pick(l[1],SYM.s1T,SYM.s1C)+'='+tn(X2)+'\\;\\text{ as }'+sign('\\sigma_2',l[1])+
      ',\\quad Y='+pick(l[1],SYM.s2T,SYM.s2C)+'='+tn(Y)+'\\;\\text{ as }'+sign('\\sigma_2',l[1])+',\\quad S='+SYM.t12+'='+tn(S))+
    hill(X1,X2,Y,res[3])+note('The strengths are in MPa. $X_2$ is a longitudinal strength chosen by the sign of $\\sigma_2$.')]);
  const H1=1/Xt-1/Xc,H2=1/Yt-1/Yc,H11=1/(Xt*Xc),H22=1/(Yt*Yc),H66=1/(S*S),H12=inter==='hill'?-1/(2*Xt*Xt):-.5*Math.sqrt(H11*H22),
    lin=H1*l[0]+H2*l[1],quad=H11*l[0]**2+H22*l[1]**2+H66*l[2]**2+2*H12*l[0]*l[1],
    per=unit('MPa')+'^{-1}',per2=unit('MPa')+'^{-2}',term=(H,...v)=>'('+tn(H)+')'+v.map(x=>'('+tn(x)+'R)').join('');
  list.push(['Tsai–Wu failure theory',
    disp('H_1\\sigma_1+H_2\\sigma_2+H_6\\tau_{12}+H_{11}\\sigma_1^2+H_{22}\\sigma_2^2+H_{66}\\tau_{12}^2+2H_{12}\\sigma_1\\sigma_2<1')+
    disp('H_1=\\frac{1}{'+SYM.s1T+'}-\\frac{1}{'+SYM.s1C+'}=\\frac{1}{'+tn(Xt)+'}-\\frac{1}{'+tn(Xc)+'}='+tn(H1)+per+',\\quad H_2=\\frac{1}{'+SYM.s2T+'}-\\frac{1}{'+SYM.s2C+'}=\\frac{1}{'+tn(Yt)+'}-\\frac{1}{'+tn(Yc)+'}='+tn(H2)+per+',\\quad H_6=0')+
    disp('H_{11}=\\frac{1}{'+SYM.s1T+SYM.s1C+'}='+tn(H11)+per2+',\\quad H_{22}=\\frac{1}{'+SYM.s2T+SYM.s2C+'}='+tn(H22)+per2+',\\quad H_{66}=\\frac{1}{(\\tau_{12})^2_{\\text{ult}}}='+tn(H66)+per2)+
    note(inter==='hill'?'Using the Tsai–Hill estimate for the interaction term,':'Using the Mises–Hencky criterion for the interaction term,')+
    disp('H_{12}='+(inter==='hill'?'-\\frac{1}{2(\\sigma_1^T)^2_{\\text{ult}}}':'-\\frac12\\sqrt{\\frac{1}{'+SYM.s1T+SYM.s1C+SYM.s2T+SYM.s2C+'}}')+'='+tn(H12)+per2)+
    note('Substituting the values,')+
    disp(term(H1,l[0])+'+'+term(H2,l[1])+'+'+term(H11,l[0])+'^2,\\quad +'+term(H22,l[1])+'^2+'+term(H66,l[2])+'^2,\\quad +2'+term(H12,l[0],l[1])+'<1')+
    disp(tn(quad)+'R^2'+(lin<0?'':'+')+tn(lin)+'R-1<0,\\quad\\Rightarrow\\;R<'+tn(R[4]))]);
  list.push(['Summary',disp(['maximum stress','maximum strain','Tsai–Hill','modified Tsai–Hill','Tsai–Wu'].map((name,i)=>'R='+tn(R[i])+'\\;\\text{('+name+')}').join(',\\quad '))]);
  return numbered(list);
}

// Expansion coefficients of an angle ply from those along axes 1 and 2 (lecture 6, slide 37).
// The third row of [T]^-1{a1,a2,0} is half the engineering shear coefficient.
function expansionTeX(symbol,a1,a2,angle,tail){
  const a=expansion(a1,a2,angle),Ti=tMatrix(-angle);
  return disp(col(symbol+'_x',symbol+'_y',symbol+'_{xy}/2')+'_{'+tn(angle)+'^\\circ}=[T]^{-1}'+col(symbol+'_1',symbol+'_2','0')+',\\quad ='+texM(Ti)+texV([a1,a2,0])+tail.replace(/\\;.*/,'')+'='+texV([a[0],a[1],a[2]/2])+tail+
    ',\\quad\\Rightarrow\\;'+symbol+'_{xy}='+tn(a[2])+tail);
}
const ALPHA_TAIL='\\times10^{-6}\\;/^\\circ\\text{C}',BETA_TAIL='\\;\\text{m/m/kg/kg}';

// Free expansion of one unloaded ply: lecture 6, problem 7 (slides 38 to 40).
function stepsFreePly(pl,env){
  const c=pl.mat?pl.p:env,al=expansion(c.a1,c.a2,pl.a),be=expansion(c.b1,c.b2,pl.a),
    double=s=>note('The third row gives $\\'+s+'_{xy}/2$. Double it to get $\\'+s+'_{xy}$.');
  return numbered([
    ['Coefficients of thermal expansion',disp(cosSin(pl.a))+expansionTeX('\\alpha',c.a1,c.a2,pl.a,ALPHA_TAIL)+double('alpha')],
    ['Coefficients of moisture expansion',expansionTeX('\\beta',c.b1,c.b2,pl.a,BETA_TAIL)+double('beta')],
    ['Strains under temperature change and moisture absorption',
      disp(strainXY+'=\\Delta T'+col('\\alpha_x','\\alpha_y','\\alpha_{xy}')+'+\\Delta C'+col('\\beta_x','\\beta_y','\\beta_{xy}')+',\\quad ='+texV(al)+'\\times10^{-6}('+tn(env.dt)+')+'+texV(be)+'('+tn(env.dc)+')')+
      disp(strainXY+'='+texV(pl.free)+unit('m/m'))]
  ]);
}

// Laminate: the steps on lecture 9, slides 30 to 33, with the hygrothermal loads of slides 38 to 43.
// Stiffnesses are in GPa·mm, GPa·mm² and GPa·mm³ as on the slides. 1 GPa·mm = 1000 N/mm.
function stepsLaminate(r,loads,env){
  const P=r.plies,n=P.length,zs=[P[0].z0,...P.map(p=>p.z1)],t=r.h,hygro=!!(env.dt||env.dc),loaded=loads.some(v=>v!==0),list=[];
  if(n===1&&hygro&&!loaded)return stepsFreePly(P[0],env);
  const mats=new Map(),plies=new Map();
  P.forEach(pl=>{const m=pl.mat||'',k=pl.a+'|'+m;if(!mats.has(m))mats.set(m,pl);if(!plies.has(k))plies.set(k,pl)});
  const matTag=pl=>mats.size>1?'\\text{'+(pl.mat?MAT_SHORT[pl.mat]:'default')+'}':'',
    plyTag=pl=>'_{'+tn(pl.a)+'^\\circ'+(matTag(pl)?'\\,'+matTag(pl):'')+'}';
  list.push(['Reduced stiffness matrix',disp(Q_TEX)+
    [...mats.values()].map(pl=>disp('[Q]'+(matTag(pl)?'_{'+matTag(pl)+'}':'')+'='+texM(scaled(qmatrix(pl.p),1e-3))+unit('GPa'))).join('')]);
  list.push(['Transformed reduced stiffness matrix of each ply',
    disp('\\bar Q_{11}=Q_{11}c^4+Q_{22}s^4+2(Q_{12}+2Q_{66})s^2c^2,\\quad \\bar Q_{12}=(Q_{11}+Q_{22}-4Q_{66})s^2c^2+Q_{12}(c^4+s^4),\\quad \\bar Q_{22}=Q_{11}s^4+Q_{22}c^4+2(Q_{12}+2Q_{66})s^2c^2,\\quad '+
      '\\bar Q_{16}=(Q_{11}-Q_{12}-2Q_{66})c^3s-(Q_{22}-Q_{12}-2Q_{66})s^3c,\\quad \\bar Q_{26}=(Q_{11}-Q_{12}-2Q_{66})cs^3-(Q_{22}-Q_{12}-2Q_{66})c^3s,\\quad \\bar Q_{66}=(Q_{11}+Q_{22}-2Q_{12}-2Q_{66})s^2c^2+Q_{66}(s^4+c^4)')+
    [...plies.values()].map(pl=>disp('[\\bar Q]'+plyTag(pl)+'='+texM(scaled(pl.q,1e-3))+unit('GPa'))).join('')]);
  list.push(['Ply coordinates',disp('t='+tn(t)+unit('mm')+',\\qquad z_0=-\\frac{t}{2}='+tn(zs[0])+unit('mm')+',\\qquad z_N=\\frac{t}{2}='+tn(zs[n])+unit('mm'))+
    disp(tidy(zs,t).map((z,k)=>'z_{'+k+'}='+tn(z)).slice(0,13).join(',\\quad ')+(n>12?',\\quad \\dots':'')+unit('mm'))]);
  const refA=Math.max(...r.A.flat().map(Math.abs))/1000,A=tidy(scaled(r.A,1e-3),refA),B=tidy(scaled(r.B,1e-3),refA*t),D=tidy(scaled(r.D,1e-3),refA*t*t),
    sum=(power,front)=>front+'\\sum_{k=1}^{N}(\\bar Q_{ij})_k(z_k'+power+'-z_{k-1}'+power+')';
  list.push(['Stiffness matrices [A], [B] and [D]',
    disp('A_{ij}='+sum('','')+',\\quad B_{ij}='+sum('^2','\\frac12')+',\\quad D_{ij}='+sum('^3','\\frac13'))+
    (n<=8?disp('A_{11}='+P.map((pl,k)=>'('+tn(pl.q[0][0]/1000)+')('+tn(zs[k+1]-zs[k])+')').reduce((sum,term,k)=>sum+(k%3?'+':',\\quad +')+term)+'='+tn(A[0][0])+unit('GPa·mm')):'')+
    disp('[A]='+texM(A)+unit('GPa·mm'))+disp('[B]='+texM(B)+unit('GPa·mm^2'))+disp('[D]='+texM(D)+unit('GPa·mm^3'))]);
  if(!hygro&&!loaded)return numbered(list)+note('Enter a load or a change in temperature or moisture to continue with the midplane strains and ply stresses.');
  const NM=(a,b)=>'\\begin{Bmatrix}'+a+'\\\\'+b+'\\end{Bmatrix}',ABD='\\begin{bmatrix}A&B\\\\B&D\\end{bmatrix}',E=hygro?'^E':'',
    loadV=loads.map(v=>v/1000),total=loadV.map((v,i)=>v+(i<3?r.N[i]:r.M[i-3])/1000);
  let effective=note('1 GPa·mm = 1000 N/mm. The forces are in GPa·mm and the moments in GPa·mm².');
  if(hygro){
    // Resultant of one cause: sum of Qbar times free strain times the difference of z^power, over power.
    const part=(k1,k2,u,change,power)=>P.reduce((sum,pl)=>{const c=pl.mat?pl.p:env,f=mv(pl.q,expansion(c[k1]*u,c[k2]*u,pl.a));
        return sum.map((v,i)=>v+f[i]*change*(pl.z1**power-pl.z0**power)/power/1000)},[0,0,0]),
      causes=[['T','\\alpha','\\Delta T',env.dt,'a',1e-6,ALPHA_TAIL,'thermal'],['M','\\beta','\\Delta C',env.dc,'b',1,BETA_TAIL,'moisture']].filter(x=>x[3]);
    list.push(['Expansion coefficients of each ply',causes.map(([,symbol,,,k,,tail])=>[...plies.values()].map(pl=>{const c=pl.mat?pl.p:env;return expansionTeX(symbol,c[k+1],c[k+2],pl.a,tail)}).join('')).join('')]);
    list.push(['Hygrothermal forces and moments',causes.map(([sup,symbol,change,d,k,u])=>{
      const N=part(k+1,k+2,u,d,1),M=part(k+1,k+2,u,d,2),ref=Math.max(...N.map(Math.abs));
      return disp('\\{N^'+sup+'\\}='+change+'\\sum_{k=1}^{N}[\\bar Q]_k\\{'+symbol+'\\}_k(z_k-z_{k-1})='+texV(tidy(N,ref))+unit('GPa·mm'))+
        disp('\\{M^'+sup+'\\}=\\frac{'+change+'}{2}\\sum_{k=1}^{N}[\\bar Q]_k\\{'+symbol+'\\}_k(z_k^2-z_{k-1}^2)='+texV(tidy(M,ref*t))+unit('GPa·mm^2'))}).join('')]);
    const names=causes.map(x=>x[0]);
    effective=disp('\\{N^E\\}=\\{N\\}'+names.map(x=>'+\\{N^'+x+'\\}').join('')+',\\qquad \\{M^E\\}=\\{M\\}'+names.map(x=>'+\\{M^'+x+'\\}').join(''))+effective;
  }
  const refN=Math.max(...total.slice(0,3).map(Math.abs),...total.slice(3).map(v=>Math.abs(v)/t)),
    totals=[...tidy(total.slice(0,3),refN),...tidy(total.slice(3),refN*t)],
    full=[0,1,2].map(i=>[...A[i],...B[i]]).concat([0,1,2].map(i=>[...B[i],...D[i]])),
    unknowns=col('\\varepsilon_x^0','\\varepsilon_y^0','\\gamma_{xy}^0','\\kappa_x','\\kappa_y','\\kappa_{xy}');
  list.push(['Stiffnesses, forces and moments in the laminate equation',effective+
    disp(NM('N'+E,'M'+E)+'='+ABD+NM('\\varepsilon^0','\\kappa'))+disp(texV(totals)+'='+texM(full)+unknowns)]);
  const e0=r.response.slice(0,3),kap=r.response.slice(3),refE=Math.max(...e0.map(Math.abs),...kap.map(v=>Math.abs(v)*t),...P.flatMap(pl=>pl.free.map(Math.abs))),
    mid=tidy(e0,refE),curv=tidy(kap,refE/t);
  list.push(['Midplane strains and curvatures',disp(NM('\\varepsilon^0','\\kappa')+'='+ABD+'^{-1}'+NM('N'+E,'M'+E))+
    disp(col('\\varepsilon_x^0','\\varepsilon_y^0','\\gamma_{xy}^0')+'='+texV(mid)+unit('mm/mm')+',\\qquad '+col('\\kappa_x','\\kappa_y','\\kappa_{xy}')+'='+texV(curv)+unit('mm')+'^{-1}')]);
  const pl=P[0],z=pl.z0,ez=tidy(e0.map((v,k)=>v+z*kap[k]),refE),mech=ez.map((v,k)=>v-pl.free[k]),qRef=Math.max(...pl.q.flat().map(Math.abs))*refE,
    sg=tidy(mv(pl.q,mech),qRef),T=tMatrix(pl.a),half=[ez[0],ez[1],ez[2]/2],el=tidy(mv(T,half),refE),sl=tidy(mv(T,sg),qRef),
    free=(env.dt?'-\\{\\alpha\\}_1\\Delta T':'')+(env.dc?'-\\{\\beta\\}_1\\Delta C':'');
  list.push(['Global strains and stresses at the top of ply 1',note('The top surface of ply 1 is at $z = z_0 = '+tn(z)+'$ mm.')+
    disp(strainXY+'='+col('\\varepsilon_x^0','\\varepsilon_y^0','\\gamma_{xy}^0')+'+z'+col('\\kappa_x','\\kappa_y','\\kappa_{xy}')+'='+texV(ez))+
    disp(hygro?'\\{\\sigma\\}_1=[\\bar Q]_1\\left(\\{\\varepsilon^0\\}+z\\{\\kappa\\}'+free+'\\right),\\quad ='+texM(scaled(pl.q,1e-3))+texV(tidy(mech,refE))+unit('GPa'):
      stressXY+'_1=[\\bar Q]_1'+strainXY+'='+texM(scaled(pl.q,1e-3))+texV(ez)+unit('GPa'))+
    disp(stressXY+'_1='+texV(sg)+unit('MPa'))]);
  list.push(['Local strains at the top of ply 1',disp('[T]='+T_TEX+'='+texM(T))+
    disp(half12+'_1=[T]'+halfXY+'_1='+texV(el)+',\\quad\\Rightarrow\\;'+strain12+'_1='+texV([el[0],el[1],2*el[2]]))]);
  list.push(['Local stresses at the top of ply 1',disp(stress12+'_1=[T]'+stressXY+'_1='+texV(sl)+unit('MPa'))+
    note('Repeat the last three steps for the other ply surfaces. The local stress table lists the result at each one.')]);
  return numbered(list);
}

// Progressive failure: the cycle on lecture 9, slides 45 and 46. SR is taken at the load reached so far, as on the slides,
// so the load factor after a cycle is SR times the one before it.
function stepsProgressive(pf,loads,env,criterion){
  const {cycles,intact}=pf,hygro=!!(env.dt||env.dc),t=cycles[0].total.h,N=loads.slice(0,3),M=loads.slice(3),
    load=(tag,front,lam)=>[['N',N,'N/mm'],['M',M,'N·mm/mm']].filter(([,v])=>v.some(x=>x)).map(([s,v,u])=>'\\{'+s+'\\}'+(tag?'_{\\text{'+tag+'}}':'')+'='+(front?front+'\\{'+s+'\\}=':'')+texV(v.map(x=>x*lam))+unit(u)).join(',\\qquad ');
  return note('Criterion: '+criterion+'. '+(hygro?'The strength ratio SR multiplies $N$ and $M$ only. $\\Delta T$ and $\\Delta C$ stay fixed.':'The strength ratio SR multiplies $N$ and $M$.'))+cycles.map((c,i)=>{
    const now=c.from||1,last=i===cycles.length-1&&!intact,names=failedPlies(c.failed),
      title='Cycle '+(i+1)+(!i&&last?' · first-ply and last-ply failure':!i?' · first-ply failure':last?' · last-ply failure':''),
      ref=Math.max(...c.total.A.flat().map(Math.abs))/1000,mat=(name,m,p,u)=>disp('['+name+']='+texM(tidy(scaled(m,1e-3),ref*t**p))+unit(u)),
      resp=c.envOnly.response.map((v,k)=>v+now*(c.total.response[k]-v)),refE=Math.max(...resp.map((v,k)=>Math.abs(v)*(k<3?1:t)));
    let body=note(!i?'Analyze the intact laminate under the applied loads.':
      'Set $[\\bar Q]=0$ for '+failedPlies(cycles[i-1].failed)+' and recompute the stiffness matrices. '+(c.from?'Keep the load reached in cycle '+i+'.':'Return to the applied loads.'))+
      disp(load('','',now))+mat('A',c.total.A,0,'GPa·mm')+mat('B',c.total.B,1,'GPa·mm^2')+mat('D',c.total.D,2,'GPa·mm^3')+
      disp(col('\\varepsilon_x^0','\\varepsilon_y^0','\\gamma_{xy}^0')+'='+texV(tidy(resp.slice(0,3),refE))+unit('mm/mm')+',\\qquad '+col('\\kappa_x','\\kappa_y','\\kappa_{xy}')+'='+texV(tidy(resp.slice(3),refE/t))+unit('mm')+'^{-1}');
    const groups=new Map(),failed=new Set(c.failed.map(r=>r.ply));
    let least=Infinity;
    for(let k=0;k<c.rows.length;k+=2){
      const pair=[c.rows[k],c.rows[k+1]].map(r=>({r,sr:strengthRatio(r,c.from),s:r.at(now).map(v=>fmt(v,2))})),low=(pair[1].sr??0)<(pair[0].sr??0)?pair[1]:pair[0],
        {ply,a,mat:m,surface}=low.r,side=pair[0].s.join()===pair[1].s.join()?'Both':surface?'Bottom':'Top',sr=low.sr===null?'≤ 1':fmt(low.sr,3),
        key=[a,m,side,...low.s,sr,failed.has(ply)].join('|');
      least=Math.min(least,low.sr??0);
      if(!groups.has(key))groups.set(key,{a,m,side,s:low.s,sr,hit:failed.has(ply),plies:[]});
      groups.get(key).plies.push(ply);
    }
    body+=note('Local stresses and SR at the weaker surface of each intact ply. The shaded plies fail in this cycle.')+
      '<div class="tableWrap sticky ratioScroll"><table class="ratioTable"><thead><tr><th>PLIES / θ</th><th>SURFACE</th><th>σ₁ (MPa)</th><th>σ₂ (MPa)</th><th>τ₁₂ (MPa)</th><th>SR</th></tr></thead><tbody>'+
      [...groups.values()].map(g=>'<tr'+(g.hit?' class="hit"':'')+'><td>'+plyRuns(g.plies)+' / '+g.a+'°'+(g.m?' '+MAT_SHORT[g.m]:'')+'</td><td>'+g.side+'</td>'+[...g.s,g.sr].map(v=>'<td class="num">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    const tag=last?'LPF':i?'next':'FPF',Names=names[0].toUpperCase()+names.slice(1),fail=c.failed.length===1?' fails ':' fail ';
    if(!c.lam)body+=note(Names+fail+'under the temperature and moisture changes alone.');
    else if(i&&c.lam===c.from)body+=disp('\\text{SR}_{\\min}'+(least?'='+tn(least):'')+'\\le 1')+note(Names+fail+'at the current load.')+(last?disp(load('LPF','',c.lam)):'');
    else body+=disp('\\text{SR}_{\\min}='+tn(least))+disp(load(tag,'\\text{SR}_{\\min}',c.lam))+note(Names+fail+'at this load.');
    return stepBox(title,body);
  }).join('')+(intact?note('The other plies stay below their limits. Enter a force or moment to continue.'):'');
}
