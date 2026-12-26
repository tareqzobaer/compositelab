'use strict';
// Lecture problems. Choosing one sets the tool's inputs to the problem's data; the tool then shows the result,
// and "Calculation steps" shows the substitutions. hint says how to read the answer from the tool when that is not obvious.
const setv=(id,v)=>{$(id).value=v};
function setLamina(mat,angle,s){loadPreset(mat);setv('angle',angle);setv('sx',s[0]);setv('sy',s[1]);setv('txy',s[2]);updateAll()}
const failSetup=s=>()=>{setv('twInteraction','mises');setLamina('graphite',60,s)};
function setMicro(model,xi){$('microReset').onclick();setv('microModel',model);setv('xi',xi);updateMicro()}
function setStack(seq,t,mat,env,loads){
  clearPlyThickness();setv('sequence',seq);setv('plyThickness',t);setv('deltaT',env.dt);setv('deltaC',env.dc);
  ['Nx','Ny','Nxy','Mx','My','Mxy'].forEach((k,i)=>setv(k,loads[i]));
  setv('stackMaterial',mat);
  if(mat==='shared'){['alpha1','alpha2','beta1','beta2'].forEach((k,i)=>setv(k,env.ab[i]));updateStack()}else stackEnvPreset();
}
const NO_LOAD=[0,0,0,0,0,0];
const S1='Here S is the load parameter. With S set to 1 MPa, the strength ratio gives the limiting value of S in MPa.';
const PROBLEMS=[
// Lamina analysis (lecture 5)
{tool:'lamina',lec:5,num:1,pages:'p. 14',title:'Local stiffness, compliance and strain',
 text:String.raw`A unidirectional graphite/epoxy ply carries local stresses of $(\sigma_1,\sigma_2,\tau_{12})=(2,-3,4)$ MPa. Using Table 2.1, calculate $[S]$, $\nu_{21}$, $[Q]$ and the three local strain components.`,
 hint:'At 0°, the x and y axes coincide with axes 1 and 2.',
 set(){setLamina('graphite',0,[2,-3,4])}},
{tool:'lamina',lec:5,num:2,pages:'p. 22',title:'Stresses and strains in a 60° ply',
 text:String.raw`The fibers in a graphite/epoxy ply lie at $60^\circ$ to the x axis. For $(\sigma_x,\sigma_y,\tau_{xy})=(2,-3,4)$ MPa, calculate $[\bar S]$, $[\bar Q]$, the global strains, the local strains, the local stresses and the principal stresses.`,
 set(){setLamina('graphite',60,[2,-3,4])}},
// Failure theories (lecture 6)
{tool:'failure',lec:6,num:1,pages:'pp. 10–11',title:'Load limit by maximum stress',
 text:String.raw`A $60^\circ$ graphite/epoxy ply carries $(\sigma_x,\sigma_y,\tau_{xy})=(2S,-3S,4S)$. At what positive value of $S$ does the first stress component reach its strength limit?`,
 hint:S1,set:failSetup([2,-3,4])},
{tool:'failure',lec:6,num:2,pages:'pp. 12–13',title:'Off-axis shear strength',
 text:String.raw`Apply pure shear to a $60^\circ$ graphite/epoxy ply. Use the maximum stress criterion to find the limiting $\tau_{xy}$ in each direction. Report the smaller magnitude as the off-axis shear strength.`,
 hint:'With τₓᵧ set to 1 MPa, the range of R in the maximum stress step gives both limits of τₓᵧ in MPa. The smaller magnitude is the off-axis shear strength.',
 set:failSetup([0,0,1])},
{tool:'failure',lec:6,num:3,pages:'pp. 15–16',title:'Strength ratio by maximum stress',
 text:String.raw`A $60^\circ$ graphite/epoxy ply carries $(\sigma_x,\sigma_y,\tau_{xy})=(2,-3,4)$ MPa. Use the maximum stress criterion to calculate the strength ratio and the global stresses at the onset of failure.`,
  set:failSetup([2,-3,4])},
{tool:'failure',lec:6,num:4,pages:'pp. 18–20',title:'Load limit by maximum strain',
 text:String.raw`For the $60^\circ$ graphite/epoxy ply under $(2S,-3S,4S)$, find the positive value of $S$ at which a local strain reaches its limit.`,
 hint:S1,set:failSetup([2,-3,4])},
{tool:'failure',lec:6,num:5,pages:'pp. 24–26',title:'Tsai–Hill and modified Tsai–Hill',
 text:String.raw`For a $60^\circ$ graphite/epoxy ply under $(2S,-3S,4S)$, compare the limiting values of $S$ from Tsai–Hill (p. 24) and modified Tsai–Hill (p. 26).`,
 hint:S1,set:failSetup([2,-3,4])},
{tool:'failure',lec:6,num:6,pages:'pp. 31–33',title:'Tsai–Wu (Mises–Hencky H₁₂)',
 text:String.raw`Use Tsai–Wu to find the limiting positive $S$ for a $60^\circ$ graphite/epoxy ply under $(2S,-3S,4S)$. Use the Mises–Hencky estimate for $H_{12}$.`,
 hint:S1,set:failSetup([2,-3,4])},
// Micromechanics (lectures 7 and 8): 70% glass/epoxy, Tables 3.1 and 3.2
{tool:'micro',lec:7,num:1,pages:'pp. 9–10',title:'Density and mass fractions',
 text:String.raw`A 4 kg glass/epoxy ply contains 70% glass by volume. Calculate its density and total volume. How much of the mass and volume comes from each constituent? Give the mass fractions as well.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:7,num:2,pages:'p. 22',title:'Longitudinal modulus and load share',
 text:String.raw`Glass fibers occupy 70% of a ply by volume. Under tension along the fibers, what fraction of the load does the glass carry? Calculate the longitudinal modulus of the glass/epoxy ply.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:7,num:3,pages:'p. 25',title:'Transverse modulus',
 text:String.raw`Estimate the transverse modulus of a glass/epoxy ply with 70% fiber by volume. Assume the same transverse stress in the glass and epoxy.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:7,num:4,pages:'p. 34',title:'Poisson’s ratios',
 text:String.raw`For a glass/epoxy ply with 70% fiber by volume, calculate the major Poisson’s ratio $\nu_{12}$. Use reciprocity to find $\nu_{21}$.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:7,num:5,pages:'p. 38',title:'In-plane shear modulus',
 text:String.raw`Use the inverse rule of mixtures to estimate the in-plane shear modulus of a glass/epoxy ply with a fiber volume fraction of 0.70.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:7,num:6,pages:'p. 42',title:'Transverse modulus by Halpin–Tsai',
 text:String.raw`Circular glass fibers form a square array in epoxy and occupy 70% of the volume. Estimate $E_2$ using the Halpin–Tsai equation with $\xi=2$.`,
 set(){setMicro('ht',2)}},
{tool:'micro',lec:7,num:7,pages:'p. 47',title:'Shear modulus by Halpin–Tsai',
 text:String.raw`Circular glass fibers form a square array in epoxy and occupy 70% of the volume. Estimate $G_{12}$ using the Halpin–Tsai equation. Repeat the calculation with Hewitt and Malherbe’s formula for the reinforcing factor.`,
 hint:'The results table uses Hewitt and Malherbe’s factor. The steps give both values.',
 set(){setMicro('ht',2)}},
{tool:'micro',lec:8,num:1,pages:'p. 7',title:'Longitudinal tensile strength',
 text:String.raw`A glass/epoxy ply with 70% fiber by volume is loaded in tension along the fibers. Calculate its ultimate tensile strength and the minimum and critical fiber volume fractions.`,
 set(){setMicro('rom',2)}},
{tool:'micro',lec:8,num:2,pages:'p. 18',title:'Thermal expansion',
 text:String.raw`A glass/epoxy ply contains 70% glass by volume. Calculate the thermal expansion coefficients along and across the fibers.`,
 set(){setMicro('rom',2)}},
// Laminate builder
{tool:'laminate',lec:6,num:7,pages:'pp. 38–40',title:'Hygrothermal strains of a 60° ply',
 text:String.raw`An unloaded $60^\circ$ glass/epoxy ply cools by 100 °C as its moisture content increases by 0.02 kg/kg. Calculate the thermal and moisture expansion coefficients in the global axes and the resulting strains.`,
 hint:'For a single unrestrained ply, the midplane strain equals the free hygrothermal strain.',
 set(){setStack('[60]',1,'glass',{dt:-100,dc:0.02},NO_LOAD)}},
{tool:'laminate',lec:9,num:4,pages:'p. 36',title:'[A], [B] and [D] of [0/30/−45]',
 text:String.raw`A graphite/epoxy laminate has a [0/30/−45] layup. Each ply is 5 mm thick. Calculate the extensional, coupling and bending stiffness matrices.`,
 set(){setStack('[0/30/-45]',5,'graphite',{dt:0,dc:0},NO_LOAD)}},
{tool:'laminate',lec:9,num:5,pages:'pp. 41–43',title:'Thermal response of an antisymmetric layup',
 text:String.raw`A $[-45/+45/-45/+45]$ carbon/epoxy laminate is heated from 20 °C to 100 °C. Each ply is 0.25 mm thick, with $\alpha_1=0.88$ and $\alpha_2=31.0$ µm/(m·°C). Calculate the thermal forces and moments per unit width, midplane strains and curvatures.`,
 hint:'The elastic constants derived from the lecture’s [Q̄] are E₁ = 137.98 GPa, E₂ = 8.987 GPa, G₁₂ = 6.9 GPa and ν₁₂ = 0.3009.',
 set(){
  setv('laminaMaterial','custom');setv('E1',137.98);setv('E2',8.987);setv('nu',0.3009);setv('G',6.9);updateAll();
  setStack('[-45/45/-45/45]',0.25,'shared',{dt:80,dc:0,ab:[0.88,31.0,0,0]},NO_LOAD);
 }}
];

const activeProblem={};
function problemBox(tool){
  const el=$(tool+'Problems');if(!el)return;
  const list=PROBLEMS.map((p,i)=>[p,i]).filter(([p])=>p.tool===tool),act=activeProblem[tool],p=act!==undefined?PROBLEMS[act]:null;
  const help=tool==='failure'||tool==='lamina'?'Loading a problem changes the material and stresses in both Lamina analysis and Failure theories.':
    tool==='laminate'?'Loading a problem replaces the layup and loads. Lecture 9, Problem 5 also changes the shared material.':
    'Loading a problem restores the lecture values for glass and epoxy.';
  let h='<div class="panelHeader"><h3>Worked problems</h3><small>'+list.length+' AVAILABLE</small></div><p class="help">'+help+'</p>'+
    '<div class="picker" role="group" aria-label="Worked problems">'+
    list.map(([q])=>pickerButton('L'+q.lec+' · P'+q.num,q.title,'Lecture '+q.lec+', problem '+q.num)).join('');
  if(p)h+='<div class="probBody"><p class="probText">'+p.text+'</p><p class="help">'+(p.hint?p.hint+' ':'')+'Lecture '+p.lec+', '+p.pages+'. Open “Calculation steps” for the solution.</p></div>';
  el.innerHTML=h+'</div>';
  const buttons=[...el.querySelectorAll('.picker button')];
  markPicked(buttons,list.findIndex(([,i])=>i===act));
  buttons.forEach((b,n)=>b.onclick=()=>{
    const top=b.getBoundingClientRect().top;
    selectProblem(tool,list[n][1]);
    const picked=el.querySelector('.selected');
    picked.focus({preventScroll:true});
    // On phones the text of the previous problem closes above, so hold the button in place.
    window.scrollBy({top:picked.getBoundingClientRect().top-top,behavior:'instant'});
  });
}
function selectProblem(tool,index){
  activeProblem[tool]=index;
  PROBLEMS[index].set();
  problemBox(tool);
}
['lamina','failure','micro','laminate'].forEach(problemBox);

const browserDialog=$('browseDialog');
$('closeBrowse').onclick=()=>browserDialog.close();
browserDialog.addEventListener('click',event=>{
  if(event.target===browserDialog){
    const box=browserDialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)browserDialog.close();
  }
});
function browse(kind){
  const lectures=kind==='lectures',list=$('browseList');
  $('browseTitle').textContent=lectures?'Lecture notes':'Worked problems';
  $('browseHelp').textContent=lectures?'Choose a lecture to read its notes.':
    'Opening a problem loads its values into the calculator and replaces any shared inputs it uses.';
  const rows=lectures?chapters:PROBLEMS;
  list.replaceChildren();
  let lastTool;
  rows.forEach((row,i)=>{
    if(row.tool!==lastTool){
      const heading=document.createElement('h3');
      heading.textContent=$(row.tool).getAttribute('aria-label');
      list.append(heading);
      lastTool=row.tool;
    }
    const label=lectures?String(i+1).padStart(2,'0'):'L'+row.lec+' · P'+row.num;
    const button=document.createElement('button');
    button.innerHTML='<span>'+label+'</span><b>'+row.title+'</b><svg class="icon" aria-hidden="true"><use href="#icon-arrow"/></svg>';
    button.setAttribute('aria-label',(lectures?'Lecture '+(i+1):'Lecture '+row.lec+', problem '+row.num)+' · '+row.title);
    button.onclick=()=>{
      browserDialog.close();
      if(lectures){
        chapterIndex=i;
        renderChapter();
        showView('learn');
      }else{
        selectProblem(row.tool,i);
        showView(row.tool);
      }
    };
    list.append(button);
  });
  browserDialog.showModal();
  list.scrollTop=0;
}
$$('[data-browse]').forEach(b=>b.onclick=()=>browse(b.dataset.browse));
