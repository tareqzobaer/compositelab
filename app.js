'use strict';
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
// Browsers can keep :focus-visible after a click. Typing in a clicked field is still editing it.
document.addEventListener('pointerdown',()=>document.documentElement.setAttribute('data-pointer-focus',''),true);
document.addEventListener('keydown',e=>{
  if(e.key==='Tab'||!e.target.matches?.('input:read-write')){
    document.documentElement.removeAttribute('data-pointer-focus');
  }
},true);
function fmt(v,d=3){if(!Number.isFinite(v))return v===Infinity?'∞':'—';if(Math.abs(v)<1e-9)return '0';return v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0})}
function sci(v){return Math.abs(v)<1e-12?'0':v.toExponential(3)}
function pageRef(c,p,label){return 'Lecture '+c+' · '+(label||'p. '+p)}
const WORK={};
function setWork(id,fn){WORK[id]=fn;const d=$(id);if(d&&d.open)d.lastElementChild.innerHTML=fn()}
function clearWork(id){delete WORK[id];const d=$(id);if(d)d.lastElementChild.innerHTML='<p class="help">Correct the input error to see the calculation steps.</p>'}
function metric(label,value,unit,hot=false){return '<div class="metric'+(hot?' hot':'')+'"><span>'+label+'</span><b>'+value+'</b><small>'+unit+'</small></div>'}
function tableRow(a,b){return '<tr><td>'+a+'</td><td class="num">'+b+'</td></tr>'}
function field(id,label,value,step='.1',min='',max=''){return '<label>'+label+'<input id="'+id+'" type="number" value="'+value+'" step="any"'+(min!==''?' min="'+min+'"':'')+(max!==''?' max="'+max+'"':'')+'></label>'}
function number(id){const el=$(id);if(el.value.trim()===''||!el.validity.valid)throw new Error('Enter a valid number for '+(el.closest('label')?.childNodes[0]?.textContent||id).trim()+'.');const v=Number(el.value);if(!Number.isFinite(v))throw new Error('Enter finite numeric values.');return v}
function matrixNumber(v){
  if(Math.abs(v)<1e-9)return '0';
  const normal=fmt(v,Math.abs(v)<.1?6:Math.abs(v)<1?4:Math.abs(v)>=1000?1:3);
  if(normal.length<=9&&Number(normal)!==0)return normal;
  return v.toExponential(3).replace('e+','e');
}
function matrixHTML(title,m,unit,scale=1){
  const axes=title.startsWith('Local')?['1','2','6']:['x','y','xy'];
  const columns=axes.map(a=>'<th scope="col">'+a+'</th>').join('');
  const body=m.map((row,i)=>{
    const cells=row.map(value=>{
      const v=value*scale;
      return '<td title="'+v.toPrecision(8)+' '+unit+'">'+matrixNumber(v)+'</td>';
    }).join('');
    return '<tr><th scope="row">'+axes[i]+'</th>'+cells+'</tr>';
  }).join('');
  return '<div class="matrix"><h3>'+title+'<small>'+unit+'</small></h3>'+
    '<table aria-label="'+title+' in '+unit+'"><thead><tr><th></th>'+columns+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
let activeView='overview',chapterIndex=0,glossaryCat='All';
function renderGlossary(){
  const q=$('glossarySearch').value.trim().toLowerCase(),cats=['All',...new Set(GLOSSARY.map(g=>g.cat))];
  $('glossaryCats').innerHTML=cats.map(c=>'<button class="'+(c===glossaryCat?'selected':'')+'" data-cat="'+c+'" aria-pressed="'+(c===glossaryCat)+'">'+c+'</button>').join('');
  $$('[data-cat]').forEach(b=>b.onclick=()=>{glossaryCat=b.dataset.cat;renderGlossary()});
  const key=g=>(g.sort||g.term).toLowerCase(),found=GLOSSARY.filter(g=>(glossaryCat==='All'||g.cat===glossaryCat)&&(g.term+' '+g.def+' '+g.cat).toLowerCase().includes(q)).sort((x,y)=>key(x).localeCompare(key(y)));
  $('glossaryCount').textContent=found.length+' of '+GLOSSARY.length+' terms';
  $('glossaryList').innerHTML=found.length?found.map(g=>'<div class="topic"><h3>'+g.term+' <span class="cat">'+g.cat+'</span></h3><p>'+g.def+'</p><div class="source">'+pageRef(g.lec,g.page)+'</div></div>').join(''):'<div class="empty">No terms match this search. Try a shorter phrase or select All.</div>';
}
const viewButtons=$$('.nav [data-view]');
viewButtons.forEach(b=>b.onclick=()=>showView(b.dataset.view));
// On narrow screens the same buttons open as a panel below the header.
const menuBtn=$('menuBtn');
const setMenu=open=>menuBtn.setAttribute('aria-expanded',open);
const menuOpen=()=>menuBtn.getAttribute('aria-expanded')==='true';
const outsideMenu=el=>!el.closest('#siteNav,#menuBtn');
menuBtn.onclick=()=>setMenu(!menuOpen());
document.addEventListener('pointerdown',e=>{if(outsideMenu(e.target))setMenu(false)});
document.addEventListener('focusin',e=>{if(outsideMenu(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen()){setMenu(false);menuBtn.focus()}});
$$('[data-go]').forEach(b=>b.onclick=()=>showView(b.dataset.go));

function showView(id,scroll=true,origin=null){
  if(!$(id)?.classList.contains('view'))id='overview';
  if(!origin&&lectureOrigin&&['lamina','failure'].includes(id)&&['lamina','failure'].includes(activeView)){
    origin=lectureOrigin;
  }
  showLectureReturn(origin);
  activeView=id;
  hideInspection();
  $$('.view').forEach(v=>v.classList.toggle('active',v.id===id));
  viewButtons.forEach(b=>{
    const active=b.dataset.view===id;
    b.classList.toggle('active',active);
    if(active)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  setMenu(false);
  if(location.hash!=='#'+id){
    try{history.replaceState(origin?{fromLecture:origin}:null,'','#'+id)}catch{}
  }
  if(id==='failure')updateFailure();
  if(id==='laminate')updateStack();
  if(scroll){
    const heading=$(id).querySelector('h1');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  updateDock();
}

const stacked=matchMedia('(max-width:1000px)');
const dock=$('resultDock'),jump=$('jumpResults');
function dockTarget(){
  const grid=$(activeView).querySelector('.grid2');
  if(!grid)return null;
  const error=grid.querySelector('.error:not(:empty)');
  if(error)return {el:error,label:'Check inputs',error:true};
  const inResults=grid.lastElementChild.getBoundingClientRect().top<window.innerHeight*.36;
  return inResults?{el:grid.firstElementChild,label:'Back to inputs',up:true}:
    {el:grid.lastElementChild,label:'View results'};
}
function updateDock(){
  const target=stacked.matches&&dockTarget();
  dock.hidden=!target;
  if(!target)return;
  const label=jump.querySelector('span');
  if(label.textContent!==target.label)label.textContent=target.label;
  jump.classList.toggle('up',!!target.up);
  $('jumpSteps').hidden=!!target.error;
}
function reveal(el){
  if(!el)return;
  if(!el.matches('summary'))el.tabIndex=-1;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'start',behavior:'instant'});
  updateDock();
}
jump.onclick=()=>reveal(dockTarget()?.el);
$('jumpSteps').onclick=()=>{
  const work=$(activeView).querySelector('.working');
  work.open=true;
  reveal(work.querySelector('summary'));
};
window.addEventListener('scroll',updateDock,{passive:true});
window.addEventListener('resize',updateDock);
new ResizeObserver(updateDock).observe(document.querySelector('main'));
const errorObserver=new MutationObserver(updateDock);
$$('.error').forEach(e=>errorObserver.observe(e,{childList:true}));

// Pickers show every choice at once, each with its number and title.
function pickerButton(number,title,label){
  return '<button type="button" aria-label="'+label+' · '+title+'"><span>'+number+'</span><b>'+title+'</b></button>';
}
function markPicked(buttons,index){
  buttons.forEach((b,i)=>{b.classList.toggle('selected',i===index);b.setAttribute('aria-pressed',String(i===index))});
}
$('chapterPicker').innerHTML=chapters.map((c,i)=>pickerButton(String(i+1).padStart(2,'0'),c.title,'Lecture '+(i+1))).join('');
const chapterButtons=[...$('chapterPicker').children];
chapterButtons.forEach((b,i)=>b.onclick=()=>{chapterIndex=i;renderChapter()});
// Store the position of the source action before replacing the visible view.
// Opening a tool only navigates. Only an explicit problem choice changes inputs.
let lectureOrigin=null;
function showLectureReturn(origin){
  lectureOrigin=origin;
  $('lectureReturn').hidden=!origin;
  if(!origin)return;
  $('backToLecture').querySelector('span').textContent='Back to Lecture '+origin.lecture;
  $('returnTopic').textContent=origin.title;
}
function openTopic(button){
  const lecture=chapterIndex+1, topic=button.closest('[data-slide]');
  const slide=Number(topic.dataset.slide),[tool,number]=topicTools[lecture][slide];
  const solve=button.dataset.action==='solve';
  const origin={lecture,slide,title:topic.querySelector('h3').textContent,solve,
    scroll:window.scrollY,width:window.innerWidth,height:window.innerHeight};
  if(solve){
    const index=PROBLEMS.findIndex(p=>p.tool===tool&&p.lec===lecture&&p.num===number);
    if(index<0)return;
    selectProblem(tool,index);
  }
  // Native Back and Forward should never reapply a problem over a student's edits.
  try{
    history.replaceState({reading:origin},'','#learn');
    history.pushState({fromLecture:origin},'','#'+tool);
  }catch{} // The in-page return button also works when History is unavailable.
  showView(tool,true,origin);
}
function restoreReading(origin){
  if(chapterIndex!==origin.lecture-1){
    chapterIndex=origin.lecture-1;
    renderChapter();
    typeset();
  }
  showView('learn',false);
  const topic=$('chapterBody').querySelector('[data-slide="'+origin.slide+'"]');
  const button=topic?.querySelector('[data-action="'+(origin.solve?'solve':'try')+'"]');
  button?.focus({preventScroll:true});
  if(topic&&(origin.width!==window.innerWidth||origin.height!==window.innerHeight)){
    topic.scrollIntoView({block:'center',behavior:'instant'});
  }else{
    window.scrollTo({top:origin.scroll,behavior:'instant'});
  }
}
$('backToLecture').onclick=()=>{
  if(history.state?.fromLecture)history.back();
  else if(lectureOrigin)restoreReading(lectureOrigin);
};
$('chapterBody').addEventListener('click',event=>{
  const action=event.target.closest('button[data-action]');
  if(action)openTopic(action);
});
function renderTopic([title,description,slide]){
  const lecture=chapterIndex+1;
  const [tool,number]=topicTools[lecture]?.[slide]||[];
  let links='';
  if(tool){
    const name=$(tool).getAttribute('aria-label');
    const arrow='<svg class="icon" aria-hidden="true"><use href="#icon-arrow"/></svg>';
    links='<div class="topicActions" role="group" aria-label="'+title+'">'+
      '<button type="button" data-action="try">Try in '+name+arrow+'</button>'+
      (number?'<button type="button" data-action="solve">Solve Problem '+number+arrow+'</button>':'')+
      '</div>';
  }
  return '<div class="topic" data-slide="'+slide+'"><h3>'+title+'</h3><p>'+description+
    '</p><div class="topicFoot"><div class="source">'+pageRef(lecture,slide)+'</div>'+links+'</div></div>';
}
function renderChapter(){
  markPicked(chapterButtons,chapterIndex);
  const c=chapters[chapterIndex];
  const head='<div class="chapterHead"><div><div class="eyebrow">LECTURE '+(chapterIndex+1)+' · '+c.pages+
    ' PAGES</div><h2>'+c.title+'</h2></div><span class="chapterNum">'+String(chapterIndex+1).padStart(2,'0')+'</span></div>';
  const processesMenu=chapterIndex===2?
    '<div class="fieldsep"><label>Manufacturing process<select id="processSelect">'+
    processes.map((p,i)=>'<option value="'+i+'">'+p[0]+' · '+p[1]+'</option>').join('')+
    '</select></label><div id="processBody"></div></div>':'';
  $('chapterBody').innerHTML=head+c.topics.map(renderTopic).join('')+processesMenu;
  $('learn').querySelector('.heading p').textContent=topicTools[chapterIndex+1]?
    '“Try” keeps your current inputs. “Solve Problem” loads the values from the slides, including any shared material and load settings.':
    'Choose a lecture to see its main topics. The page numbers refer to slides in that lecture.';
  if(chapterIndex===2){
    $('processSelect').onchange=renderProcess;
    renderProcess();
  }
}
function renderProcess(event){
  const [name,,page,steps,note,scene]=processes[+$('processSelect').value];
  $('processBody').innerHTML='<div id="processPlayer" class="player"></div>'+
    '<p class="help">'+note+'</p><div class="source">'+pageRef(3,page,typeof page==='string'?'pp. '+page:null)+'</div>';
  // Play when the reader picks a process, not when the lecture opens.
  processPlayer($('processPlayer'),name,steps,SCENES[scene],!!event);
}
$('microFields').innerHTML=Object.entries(microDefaults).map(([k,v])=>field('m_'+k,microLabels[k],v,k.startsWith('nu')?'.01':'.001',k.startsWith('nu')?'-.99':k==='af'||k==='am'?'':'.001',k.startsWith('nu')?'.499':'')).join('');
function updateMicro(){try{const c={};for(const k in microDefaults)c[k]=number('m_'+k);const v=number('vf')/100,xi=number('xi'),mass=number('mass'),model=$('microModel').value,r=microCalc(c,v,model,xi);$('vfOut').textContent=fmt(v*100,0)+'%';$('microMetrics').innerHTML=metric('Longitudinal E₁',fmt(r.E1,2),'GPa',true)+metric('Transverse E₂',fmt(r.E2,2),'GPa')+metric('Composite density',fmt(r.rho,0),'kg/m³');plot($('microChart'),[{cls:'long',fn:x=>microCalc(c,x/100,model,xi).E1},{cls:'trans',fn:x=>microCalc(c,x/100,model,xi).E2}],90,Math.ceil(Math.max(c.Ef,c.Em)/10)*10,v*100,'Fiber volume fraction (%)');$('microInsight').textContent='Fibers occupy '+fmt(v*100,1)+'% of the ply volume and carry '+fmt(r.load*100,1)+'% of the axial load.'+(v>Math.PI/4?' This volume fraction exceeds the limit for a square array of circular fibers.':'');let rows=[['G₁₂ · '+(model==='ht'?'Halpin–Tsai, ξ = '+fmt(xiShear(v),3):'strength of materials'),fmt(r.G,3)+' GPa'],['Major Poisson’s ratio ν₁₂',fmt(r.nu,4)],['Minor Poisson’s ratio ν₂₁',fmt(r.nu*r.E2/r.E1,4)],['Fiber / matrix mass fractions',fmt(r.wf*100,2)+'% / '+fmt((1-r.wf)*100,2)+'%'],['Composite volume',fmt(mass/r.rho*1e6,2)+' cm³'],['Fiber / matrix mass',fmt(mass*r.wf,3)+' / '+fmt(mass*(1-r.wf),3)+' kg'],['Fiber / matrix volume',fmt(mass/r.rho*v*1e6,2)+' / '+fmt(mass/r.rho*(1-v)*1e6,2)+' cm³'],['Thermal expansion α₁ / α₂',fmt(r.a1,3)+' / '+fmt(r.a2,3)+' μstrain/°C']];if($('rhomeasured').value!==''){const rm=number('rhomeasured');if(rm>r.rho)throw new Error('The measured density exceeds the calculated void-free density. Check both constituent densities and the fiber volume fraction.');rows.push(['Estimated void volume fraction',fmt((1-rm/r.rho)*100,2)+'%'])}$('microTable').innerHTML=rows.map(x=>tableRow(...x)).join('');const ef=c.sf/(c.Ef*1000),em=c.sm/(c.Em*1000),b=c.Em*1000*ef,den=c.sf-b,branch=c.sf*v+b*(1-v),matrix=c.sm*(1-v);if(ef>=em){$('tensileResults').innerHTML='<div class="notice warn">The model requires the fibers to break before the matrix. The failure strains are '+fmt(ef*100,3)+'% for the fibers and '+fmt(em*100,3)+'% for the matrix.</div>'}else{const vmin=(c.sm-b)/(den+c.sm),vcrit=(c.sm-b)/den;$('tensileResults').innerHTML='<div class="metrics">'+metric('Stress at fiber fracture',fmt(branch,2),'MPa',true)+metric('Minimum V<sub>f</sub>',fmt(vmin*100,2),'by volume (%)')+metric('Critical V<sub>f</sub>',fmt(vcrit*100,2),'by volume (%)')+'</div><p class="resultText">The fibers break at <b>'+fmt(ef*100,3)+'%</b> strain and the matrix at <b>'+fmt(em*100,3)+'%</b>. After fiber fracture, the remaining matrix can sustain <b>'+fmt(matrix,2)+' MPa</b> over the original area. '+(matrix>branch?'The matrix can carry additional load after the fibers break.':'The peak load occurs at first fiber fracture.')+'</p><div class="formula">$$'+EQ.tensile+'$$</div>'}setWork('microWork',()=>stepsMicro(c,v,model,xi,r,mass));$('microError').textContent=''}catch(e){$('microError').textContent=e.message;clearWork('microWork');$('microMetrics').innerHTML='';clearChart($('microChart'));$('microTable').innerHTML='';$('microInsight').textContent='Correct the input error to update the estimates.';$('tensileResults').innerHTML=''}}
$('microReset').onclick=()=>{Object.entries(microDefaults).forEach(([k,v])=>$('m_'+k).value=v);$('vf').value=70;$('xi').value=2;$('mass').value=4;$('rhomeasured').value='';$('microModel').value='rom';updateMicro()};$$('#micro input').forEach(e=>e.addEventListener('input',updateMicro));$('microSource').innerHTML=pageRef(7,9,'Tables 3.1–3.2 · constituent values · p. 9')+'<br>'+pageRef(7,19,'Mixture models · pp. 19–41');$('tensileSource').innerHTML=pageRef(8,4,'Tensile strength · pp. 4–7')+' · '+pageRef(8,15,'Thermal expansion · pp. 15–18');
$('materialEditor').innerHTML='<div class="panelHeader"><h3>Material</h3><small>TABLE 2.1</small></div><fieldset class="choice" id="laminaMaterial"><legend>Lamina preset</legend>'+Object.entries(names).map(([k,n],i)=>'<label><input type="radio" name="laminaMaterial" value="'+k+'"'+(i?'':' checked')+'><span>'+n+'</span></label>').join('')+'</fieldset><div class="fields spaced">'+field('E1','E₁ (GPa)',181,'.1','.001')+field('E2','E₂ (GPa)',10.3,'.1','.001')+field('nu','Major ν₁₂',.28,'.01','-.99','.99')+field('G','G₁₂ (GPa)',7.17,'.01','.001')+'</div><p id="presetNote" class="help"></p>';
// Let the calculators read and set a radio group through .value, as with any other input.
$$('.choice').forEach(group=>Object.defineProperty(group,'value',{
  get:()=>group.querySelector(':checked').value,
  set:v=>group.querySelectorAll('input').forEach(r=>{r.checked=r.value===String(v)})
}));
$('loadFields').innerHTML=field('sx','σₓ (MPa)',100,'1')+field('sy','σᵧ (MPa)',0,'1')+field('txy','τₓᵧ (MPa)',0,'1');
$('strengthFields').innerHTML=[['Xt','Longitudinal tension','σ',1,'T',1500],['Xc','Longitudinal compression','σ',1,'C',1500],['Yt','Transverse tension','σ',2,'T',40],['Yc','Transverse compression','σ',2,'C',246],['S','In-plane shear','τ',12,'',68]].map(([k,n,s,i,sign,v])=>field(k,'<span>'+n+' <span class="sym">('+s+'<sub>'+i+'</sub>'+(sign?'<sup>'+sign+'</sup>':'')+')<sub>ult</sub></span> (MPa)</span>',v,'1','.001')).join('');
function material(){const p={E1:number('E1'),E2:number('E2'),nu:number('nu'),G:number('G')};if(1-p.nu*p.nu*p.E2/p.E1<=0)throw new Error('Check E₁, E₂ and ν₁₂. Positive plane-stress stiffness requires 1 − ν₁₂²E₂/E₁ > 0.');return p}
function loadPreset(k){const p=presets[k];if(!p)return;['E1','E2','nu','G','Xt','Xc','Yt','Yc','S'].forEach(id=>$(id).value=p[id]);$('laminaMaterial').value=k;updateAll()}
function updateLamina(){try{const p=material(),angle=number('angle'),s=[number('sx'),number('sy'),number('txy')],l=localStress(s,angle),e=localStrain(l,p),qb=qbar(p,angle),sb=inverse(qb),eg=mv(sb,s);$('angleOut').textContent=angle+'°';$('presetNote').textContent=$('laminaMaterial').value==='custom'?'Changing the elastic constants leaves the strengths in Failure theories unchanged.':'Table 2.1 gives these properties for '+names[$('laminaMaterial').value].toLowerCase()+' with '+fmt(presets[$('laminaMaterial').value].v*100,0)+'% fiber by volume.';$('laminaMetrics').innerHTML=metric('Off-axis Eₓ',fmt(1/sb[0][0]/1000,2),'GPa',true)+metric('Off-axis Eᵧ',fmt(1/sb[1][1]/1000,2),'GPa')+metric('Minor ν₂₁',fmt(p.nu*p.E2/p.E1,4),'dimensionless');$('laminaTable').innerHTML=[['Normal stress 1 / x',fmt(l[0],3)+' MPa',fmt(s[0],3)+' MPa'],['Normal stress 2 / y',fmt(l[1],3)+' MPa',fmt(s[1],3)+' MPa'],['Shear stress 12 / xy',fmt(l[2],3)+' MPa',fmt(s[2],3)+' MPa'],['Normal strain 1 / x',fmt(e[0]*1e6,2)+' με',fmt(eg[0]*1e6,2)+' με'],['Normal strain 2 / y',fmt(e[1]*1e6,2)+' με',fmt(eg[1]*1e6,2)+' με'],['Engineering shear strain',fmt(e[2]*1e6,2)+' με',fmt(eg[2]*1e6,2)+' με']].map(r=>'<tr><td>'+r[0]+'</td><td class="num">'+r[1]+'</td><td class="num">'+r[2]+'</td></tr>').join('');$('laminaMatrices').innerHTML=matrixHTML('Local [Q]',qmatrix(p),'GPa',.001)+matrixHTML('Global [Q̄]',qb,'GPa',.001)+matrixHTML('Local [S]',inverse(qmatrix(p)),'GPa⁻¹',1000)+matrixHTML('Global [S̄]',sb,'GPa⁻¹',1000);plot($('angleChart'),[{cls:'long',fn:x=>1/inverse(qbar(p,x))[0][0]/1000}],90,Math.ceil(Math.max(p.E1,p.E2,p.G*3)/10)*10,Math.abs(angle),'|θ| (°)');axesFigure($('axisDiagram'),angle);setWork('laminaWork',()=>stepsLamina(p,angle,s));$('laminaError').textContent=''}catch(e){$('laminaError').textContent=e.message;clearWork('laminaWork');clearChart($('axisDiagram'));$('laminaMetrics').innerHTML='';$('laminaTable').innerHTML='';$('laminaMatrices').innerHTML='';clearChart($('angleChart'))}}
function drawEnvelope(p,st,l){
  const inter=$('twInteraction').value,curves=[0,1,2,4].map((c,i)=>({n:i+1,pts:envelopePoints(p,st,l[2],inter,c)}));
  envelopeChart($('envChart'),curves,st,[l[0],l[1]]);
  $('envNote').textContent=curves.every(c=>!c.pts)?'The shear stress alone reaches the limit at σ₁ = σ₂ = 0. The plot omits the curves for this case.':'The four curves hold τ₁₂ at '+fmt(l[2],2)+' MPa. The dot marks the current normal stresses. A criterion predicts failure if the dot lies on or outside its curve. The plot omits modified Tsai–Hill.';
}
function updateFailure(){try{const p=material(),s=[number('sx'),number('sy'),number('txy')],angle=number('angle'),l=localStress(s,angle),st={};['Xt','Xc','Yt','Yc','S'].forEach(k=>st[k]=number(k));const results=failureCalc(p,st,l,$('twInteraction').value);$('failureState').innerHTML='<b>'+names[$('laminaMaterial').value]+' · '+angle+'°</b><br>Global (σₓ, σᵧ, τₓᵧ) = ('+s.map(v=>fmt(v,2)).join(', ')+') MPa<br>Local (σ₁, σ₂, τ₁₂) = ('+l.map(v=>fmt(v,3)).join(', ')+') MPa';$('failureResults').innerHTML=results.map(r=>'<div class="failureRow"><div>'+r.name+'<div class="bar"><i class="'+(r.index>=1?'bad':'')+'" style="width:'+Math.max(0,Math.min(100,r.index*100))+'%"></i></div></div><div class="value">'+fmt(r.index,4)+'</div><span class="badge'+(r.ratio<=1?' bad':'')+'">'+fmt(r.ratio,3)+'×</span></div>').join('');const governing=Math.min(...results.map(r=>r.ratio)),n=results.filter(r=>r.index>=1).length;const ratios=[Math.abs(l[0])/(l[0]>=0?st.Xt:st.Xc),Math.abs(l[1])/(l[1]>=0?st.Yt:st.Yc),Math.abs(l[2])/st.S],mode=['longitudinal stress','transverse stress','shear'][ratios.indexOf(Math.max(...ratios))];$('failureInsight').classList.toggle('warn',n>0);const lowest=results.filter(r=>r.ratio===governing).map(r=>r.name).join(' and ');
  const status=n===0?'All five indices are below 1.':n===1?'One criterion predicts failure.':n+' of the five criteria predict failure.';
  $('failureInsight').textContent=governing===Infinity?'With zero applied stress, no finite load factor reaches failure.':
    status+' The lowest strength ratio is '+fmt(governing,3)+'× ('+lowest+'). The maximum stress criterion is governed by '+mode+'.';
  setWork('failureWork',()=>stepsFailure(p,st,s,angle,l,$('twInteraction').value,results));if(activeView==='failure')drawEnvelope(p,st,l);$('failureError').textContent=''}catch(e){$('failureError').textContent=e.message;clearWork('failureWork');clearChart($('envChart'));$('envNote').textContent='';$('failureResults').innerHTML='';$('failureState').textContent='Check the material, stresses and strength values.';$('failureInsight').textContent='Correct the input error to compare criteria.'}}
function updateAll(){updateLamina();updateFailure();if($('stackMaterial').value==='shared')updateStack()}
$('laminaMaterial').onchange=()=>{$('laminaMaterial').value==='custom'?updateAll():loadPreset($('laminaMaterial').value)};['E1','E2','nu','G'].forEach(k=>$(k).oninput=()=>{$('laminaMaterial').value='custom';updateAll()});['angle','sx','sy','txy'].forEach(k=>$(k).oninput=updateAll);['Xt','Xc','Yt','Yc','S','twInteraction'].forEach(k=>$(k).oninput=updateFailure);$('failureExample').onclick=()=>{loadPreset('graphite');$('angle').value=60;$('sx').value=2;$('sy').value=-3;$('txy').value=4;updateAll()};$('laminaSource').innerHTML=pageRef(5,14,'Table 2.1 · all lamina presets · p. 14')+'<br>'+pageRef(5,17,'Transformations · pp. 17–21');$('angleSource').innerHTML=pageRef(5,23,'Off-axis constants · pp. 23–32');$('failureSource').innerHTML=pageRef(6,10,'Problem 1 · pp. 10–11')+'<br>'+pageRef(6,9,'Failure criteria · pp. 9–30');
$('stackLoads').innerHTML=[['Nx','Nₓ (N/mm)',100],['Ny','Nᵧ (N/mm)',0],['Nxy','Nₓᵧ (N/mm)',0],['Mx','Mₓ (N·mm/mm)',0],['My','Mᵧ (N·mm/mm)',0],['Mxy','Mₓᵧ (N·mm/mm)',0]].map(([k,l,v])=>field(k,l,v,'1')).join('');
function stackMaterialFor(){
  if($('stackMaterial').value!=='shared')return presets[$('stackMaterial').value];
  const p=material();['Xt','Xc','Yt','Yc','S'].forEach(k=>p[k]=number(k));return p;
}
let profileFrame='global';
const MAT_SHORT={graphite:'Gr',glass:'Gl',boron:'B'};
// Ply indices as numbered ranges, for example 1–2, 7–8.
function plyRuns(list){
  const runs=[];
  for(const i of list){const r=runs[runs.length-1];if(r&&i===r[1]+1)r[1]=i;else runs.push([i,i])}
  return runs.map(([a,b])=>a===b?a+1:(a+1)+'–'+(b+1)).join(', ');
}
const failedPlies=rows=>(rows.length===1?'ply ':'plies ')+plyRuns(rows.map(r=>r.ply));
// Per-ply thickness typed in the ply list, by expanded ply position. undefined = blank = use the code's :t or the default.
// Values are kept as the typed strings so the list can show them back; 'bad' marks text the number field cannot read.
let plyT=[];
function clearPlyThickness(){plyT=[]}
function defaultThickness(){const el=$('plyThickness');return el.value.trim()!==''&&el.validity.valid?Number(el.value):NaN}
function applyPlyThickness(plies){
  return plies.map((pl,i)=>{
    if(plyT[i]===undefined)return pl;
    const x=Number(plyT[i]);
    if(!validThickness(plyT[i]))throw new Error('Enter 0.001 to 50 mm for ply '+(i+1)+' or clear the field to use the thickness from the code or the default.');
    return {...pl,t:x};
  });
}
function clearPlyEditor(){const h=$('plyEditor');h.innerHTML='';delete h.dataset.sig}
// True when every ply has a partner at the mirrored position with the same angle (±180°) and material.
function anglesMirror(plies){
  const def=$('stackMaterial').value;
  return plies.every((pl,i)=>{const o=plies[plies.length-1-i];return Math.abs(Math.sin((pl.a-o.a)*Math.PI/180))<1e-10&&(pl.mat||def)===(o.mat||def)});
}
const validThickness=v=>{const x=Number(v);return x>=.001&&x<=50};
// plyCount and plyMirror are set on each render for the input handler: mirror edits only if the option is on and the stack mirrors.
let plyCount=0,plyMirror=false;
// Rebuild the ply table only when the plies change, so typing in a field never loses focus.
function renderPlyEditor(plies){
  const host=$('plyEditor'),sig=plies.map(pl=>pl.a+'|'+(pl.mat||'')).join(',');
  if(host.dataset.sig!==sig){
    host.dataset.sig=sig;
    host.innerHTML='<div class="tableWrap sticky plyScroll"><table class="plyTable"><thead><tr><th>PLY</th><th>ANGLE</th><th>THICKNESS (mm)</th></tr></thead><tbody>'+
      plies.map((pl,i)=>'<tr><td class="plyNo">'+(i+1)+'</td><td>'+pl.a+'°'+(pl.mat?' <small>'+MAT_SHORT[pl.mat]+'</small>':'')+'</td><td><input type="number" min=".001" max="50" step="any" data-ply="'+i+'"></td></tr>').join('')+
      '</tbody></table></div><div class="plyBar"><button type="button" id="plyReset">Clear thickness overrides</button></div>';
  }
  const dt=defaultThickness(),mirrors=anglesMirror(plies),want=$('mirrorThickness').checked;
  plyCount=plies.length;plyMirror=want&&mirrors;
  $('mirrorThickness').closest('label').classList.toggle('off',!mirrors);
  $('mirrorNote').textContent=want&&!mirrors?'Only the edited ply changes. To copy edits, match each pair of angles and materials about the midplane.':'';
  host.querySelectorAll('input[data-ply]').forEach((el,i)=>{
    const custom=plyT[i]!==undefined;
    el.placeholder=fmt(plies[i].t||dt,4);
    el.classList.toggle('custom',custom);
    el.setAttribute('aria-label','Thickness of ply '+(i+1)+' in mm');
    if(document.activeElement!==el&&(!custom||Number.isFinite(Number(plyT[i]))))el.value=custom?plyT[i]:'';
  });
  $('plyReset').disabled=!plyT.some(v=>v!==undefined);
}
$('plyEditor').addEventListener('input',e=>{
  const el=e.target;if(!el.dataset||el.dataset.ply===undefined)return;
  const i=+el.dataset.ply,j=plyCount-1-i,v=el.validity.badInput?'bad':el.value.trim()===''?undefined:el.value.trim();
  plyT[i]=v;
  // Copy only a blank or valid value, so a half-typed entry flags one ply rather than two.
  if(plyMirror&&j!==i&&(v===undefined||validThickness(v)))plyT[j]=v;
  updateStack();
});
$('plyEditor').addEventListener('click',e=>{if(e.target.id==='plyReset'){clearPlyThickness();updateStack()}});
// Progressive failure panel: summary, load–deformation chart, failure sequence and steps.
function updateProgressive(p,plies,t,loads,env,crit){
  const pf=progressiveFailure(p,plies,t,loads,env,$('twInteraction').value,crit),c=pf.cycles,loaded=loads.some(v=>v!==0);
  $('progResults').hidden=!c.length;$('progWork').hidden=!c.length;
  const first=c[0],last=c[c.length-1],box=$('progSummary'),done=!!last&&!pf.intact;
  box.classList.toggle('warn',done&&last.lam<=1);
  if(!c.length){
    box.textContent=loaded?'No ply reaches the selected limit within the load range checked.':'Enter a force or moment to find the order in which the plies fail.';
    clearChart($('progChart'));clearWork('progWork');return;
  }
  const at=lam=>['Nₓ','Nᵧ','Nₓᵧ','Mₓ','Mᵧ','Mₓᵧ'].map((n,i)=>loads[i]?n+' = '+fmt(loads[i]*lam,2)+(i<3?' N/mm':' N·mm/mm'):'').filter(Boolean).join(', '),
    gain=done&&first.lam>0?last.lam/first.lam:NaN;
  box.textContent=!done?'Temperature and moisture alone cause '+failedPlies(c.flatMap(x=>x.failed).sort((a,b)=>a.ply-b.ply))+' to fail. Enter a force or moment to load the remaining plies.':
    !last.lam?'The specified temperature and moisture changes alone cause every ply to fail.':
    (plies.length===1?'The ply fails':gain<1+1e-6?'Every ply fails':last.failed.length===1?'The last ply fails':'The last plies fail')+' at '+fmt(last.lam,3)+'× the applied loads ('+at(last.lam)+').'+
    (plies.length===1||!gain?'':gain<1+1e-6?' The laminate has no reserve after first-ply failure.':' That is '+fmt(gain,2)+' times the first-ply failure load.')+
    (last.lam<1?' The current loads exceed this limit.':last.lam===1?' The current loads are at this limit.':'');
  $('progMetrics').innerHTML=metric('First-ply failure',fmt(first.lam,3)+'×','load factor λ')+metric('Last-ply failure',done?fmt(last.lam,3)+'×':'—','load factor λ',true)+metric('Failure cycles',c.length,'for '+plies.length+(plies.length===1?' ply':' plies'));
  $('progTable').innerHTML=c.map((x,i)=>{
    const groups=new Map();
    x.failed.forEach(r=>{const k=r.a+'|'+(r.mat||'')+'|'+r.mode;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
    return [...groups.values()].map((g,k)=>'<tr>'+(k?'':'<td rowspan="'+groups.size+'">'+(i+1)+'</td><td class="num" rowspan="'+groups.size+'">'+fmt(x.lam,3)+'</td>')+
      '<td>'+plyRuns(g.map(r=>r.ply))+' / '+g[0].a+'°'+(g[0].mat?' '+MAT_SHORT[g[0].mat]:'')+'</td><td>'+g[0].mode+'</td></tr>').join('');
  }).join('');
  // Plot the deformation that goes with the largest load. A moment M bends like a force of 6M/h at the surface.
  const h=first.total.h,size=loads.map((v,i)=>Math.abs(v)*(i<3?1:6/h)),k=size.indexOf(Math.max(...size)),scale=k<3?1e6:1e3,
    response=(x,lam)=>scale*(x.envOnly.response[k]+lam*(x.total.response[k]-x.envOnly.response[k])),stages=[];
  // Cycles at the same load share one point. The states between them carry more load than the laminate can hold.
  for(let i=0;i<c.length;i++){
    let j=i;while(j+1<c.length&&c[j+1].lam===c[i].lam)j++;
    const failed=c.slice(i,j+1).flatMap(x=>x.failed).sort((a,b)=>a.ply-b.ply);
    stages.push({lam:c[i].lam,before:response(c[i],c[i].lam),after:c[j+1]?response(c[j+1],c[i].lam):null,from:i+1,to:j+1,
      text:failedPlies(failed).replace(/^p/,'P')+(failed.length===1?' fails':' fail')});
    i=j;
  }
  $('progPlot').hidden=!(loaded&&last.lam>0);
  if($('progPlot').hidden)clearChart($('progChart'));
  else failureChart($('progChart'),response(first,0),stages,['εₓ⁰','εᵧ⁰','γₓᵧ⁰','κₓ','κᵧ','κₓᵧ'][k],k<3?'με':'10⁻³ mm⁻¹',k<3?1:4);
  setWork('progWork',()=>stepsProgressive(pf,loads,env,FAIL_CRITERIA[crit].replace(/^M/,'m')));
}
function updateStack(){try{
  let parsed;try{parsed=parseSequence($('sequence').value,$('symmetric').checked)}catch(e){clearPlyEditor();throw e}
  plyT.length=Math.min(plyT.length,parsed.length);renderPlyEditor(parsed);
  const t=number('plyThickness'),plies=applyPlyThickness(parsed),p=stackMaterialFor(),
    loads=['Nx','Ny','Nxy','Mx','My','Mxy'].map(number),
    env={dt:number('deltaT'),dc:number('deltaC'),a1:number('alpha1'),a2:number('alpha2'),b1:number('beta1'),b2:number('beta2')},
    r=laminateCalc(p,plies,t,loads,env),fpf=firstPlyFailure(p,plies,t,loads,env,$('twInteraction').value,+$('fpfCriterion').value),
    bmax=Math.max(...r.B.flat().map(Math.abs)),def=$('stackMaterial').value,mirrorAM=anglesMirror(plies),
    mirrorT=r.plies.every((pl,i)=>{const o=r.plies[r.plies.length-1-i];return Math.abs((pl.z1-pl.z0)-(o.z1-o.z0))<1e-9}),sym=mirrorAM&&mirrorT,
    abal=Math.max(Math.abs(r.A[0][2]),Math.abs(r.A[1][2])),g=fpf.governing;
  $('stackMetrics').innerHTML=metric('Expanded plies',plies.length,plies.some(pl=>pl.t&&pl.t!==t)?'mixed thickness':'equal thickness',true)+metric('Total thickness',fmt(r.h,3),'mm')+metric('Max |Bᵢⱼ|',matrixNumber(bmax/1000),'GPa·mm²')+metric('First-ply failure',Number.isFinite(g.lam)?fmt(g.lam,3)+'×':'—','load factor λ');
  $('abdMatrices').innerHTML=matrixHTML('Extensional [A]',r.A,'GPa·mm',.001)+matrixHTML('Coupling [B]',r.B,'GPa·mm²',.001)+matrixHTML('Bending [D]',r.D,'GPa·mm³',.001);
  $('stackInsight').textContent=(sym?'The layup is symmetric. The plies on either side of the midplane cancel each other’s contributions to B.':(mirrorAM?'The ply thicknesses differ across the midplane.':'The ply angles or materials differ across the midplane.')+' This layup can couple extension and bending.')+' '+(abal<1e-7?'A₁₆ and A₂₆ are zero, so in-plane extension and shear are uncoupled.':'A₁₆ or A₂₆ is nonzero, so in-plane extension can produce shear.');
  sideFigure($('stackVisual'),plies,r,g.ply);
  $('symmetric').closest('label').classList.toggle('off',/^\s*\[/.test($('sequence').value));
  $('stackSummary').textContent='Layup ['+plies.map(pl=>pl.a+(pl.mat?MAT_SHORT[pl.mat]:'')+(pl.t&&pl.t!==t?':'+pl.t:'')).join('/')+'] · top z = '+fmt(-r.h/2,3)+' mm · bottom z = '+fmt(r.h/2,3)+' mm. The dashed line marks the midplane.'+(g.ply>=0?' The outline marks the first ply to reach its limit.':'');
  $('responseTable').innerHTML=['x','y','xy'].map((s,i)=>'<tr><td>'+s+'</td><td class="num">'+fmt(r.response[i]*1e6,3)+'</td><td class="num">'+sci(r.response[i+3])+'</td></tr>').join('');
  $('envResult').textContent='The thermal and moisture loads in x, y, xy order add up to N = ['+r.N.map(v=>matrixNumber(v/1000)).join(', ')+'] GPa·mm and M = ['+r.M.map(v=>matrixNumber(v/1000)).join(', ')+'] GPa·mm².';
  $('plyResults').innerHTML=r.plies.map((pl,i)=>[pl.z0,pl.z1].map((z,j)=>{const l=plyStress(r,pl,z);
    return '<tr class="'+(j?'plybot':'plytop')+'">'+(j?'':'<td class="plycell" rowspan="2"><b>'+(i+1)+'</b> / '+pl.a+'°'+(pl.mat?'<small>'+names[pl.mat]+'</small>':'')+'</td>')+'<td>'+(j?'Bottom':'Top')+'</td><td class="num">'+fmt(z,3)+'</td>'+l.map(v=>'<td class="num">'+fmt(v,3)+'</td>').join('')+'</tr>'}).join('')).join('');
  const glob=profileFrame==='global',stressAt=(pl,z)=>glob?plyStressXY(r,pl,z):plyStress(r,pl,z),
    titles=glob?['σₓ (MPa)','σᵧ (MPa)','τₓᵧ (MPa)']:['σ₁ (MPa)','σ₂ (MPa)','τ₁₂ (MPa)'];
  ['prof1','prof2','prof3'].forEach((id,c)=>profileChart($(id),r.plies.map((pl,i)=>({n:i+1,z0:pl.z0,z1:pl.z1,v0:stressAt(pl,pl.z0)[c],v1:stressAt(pl,pl.z1)[c]})),titles[c]));
  const byPly=plies.map((pl,i)=>fpf.rows.filter(x=>x.ply===i).reduce((b,x)=>x.lam<b.lam?x:b));
  $('fpfTable').innerHTML=byPly.map(x=>'<tr'+(x.ply===g.ply?' class="hit"':'')+'><td>'+(x.ply+1)+' / '+x.a+'°</td><td>'+names[x.mat||(def==='shared'?'custom':def)]+'</td><td>'+(x.surface?'Bottom':'Top')+'</td><td class="num">'+fmt(x.lam,3)+'</td><td>'+x.mode+'</td></tr>').join('');
  $('fpfSummary').classList.toggle('warn',g.lam<=1);
  $('fpfSummary').textContent=!Number.isFinite(g.lam)?'No ply reaches the selected limit within the load range checked.':
    g.lam===0?'Ply '+(g.ply+1)+' ('+g.a+'°) reaches its limit under the specified temperature and moisture changes alone.':
    'The '+(g.surface?'bottom':'top')+' surface of ply '+(g.ply+1)+' ('+g.a+'°) reaches its limit at '+fmt(g.lam,3)+'× the applied loads. '+
    (g.lam<1?'The current loads exceed that limit.':g.lam>1?'The current loads are below that limit.':'The current loads are at that limit.');
  updateProgressive(p,plies,t,loads,env,+$('fpfCriterion').value);
  setWork('stackWork',()=>stepsLaminate(r,loads,env));
  $('stackError').textContent='';
}catch(e){$('stackError').textContent=e.message;clearWork('stackWork');clearWork('progWork');$('progResults').hidden=$('progWork').hidden=true;$('progSummary').textContent='';hideInspection();['prof1','prof2','prof3','progChart'].forEach(id=>clearChart($(id)));['stackMetrics','abdMatrices','responseTable','plyResults','stackVisual','stackSummary','envResult','fpfTable'].forEach(id=>$(id).innerHTML='');$('fpfSummary').textContent='';$('stackInsight').textContent='Correct the input error to update the laminate response.'}}
function stackEnvPreset(){const p=presets[$('stackMaterial').value];if(p){['a1','a2','b1','b2'].forEach((k,i)=>$(['alpha1','alpha2','beta1','beta2'][i]).value=p[k])}updateStack()}
$$('#laminate input').forEach(e=>e.oninput=updateStack);$('stackMaterial').onchange=stackEnvPreset;$$('[data-stack]').forEach(b=>b.onclick=()=>{$('sequence').value=b.dataset.stack;clearPlyThickness();if(b.dataset.t)$('plyThickness').value=b.dataset.t;if(b.dataset.mat){$('stackMaterial').value=b.dataset.mat;stackEnvPreset()}else updateStack()});$('stackSource').innerHTML=pageRef(9,22,'A, B, D equations · pp. 22–23')+'<br>'+pageRef(9,28,'Special laminates · pp. 28–29')+'<br>'+pageRef(9,38,'Environmental resultants · pp. 38–40');$('progSource').innerHTML=pageRef(9,45,'Progressive failure · pp. 44–46');
$('glossarySearch').oninput=renderGlossary;
renderChapter();renderGlossary();updateMicro();updateAll();updateStack();
function showLocation(){
  const id=location.hash.slice(1)||'overview';
  if(id==='learn'&&history.state?.reading)restoreReading(history.state.reading);
  else showView(id,false,history.state?.fromLecture);
}
(()=>{const root=document.documentElement,sys=matchMedia('(prefers-color-scheme: dark)'),now=()=>root.dataset.theme||(sys.matches?'dark':'light');
$('themeBtn').onclick=()=>{const next=now()==='dark'?'light':'dark';root.dataset.theme=next;try{localStorage.setItem('compositeLabTheme',next)}catch{}}})();
$$('[data-frame]').forEach(b=>b.onclick=()=>{profileFrame=b.dataset.frame;$$('[data-frame]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))});updateStack()});
$$('details.working').forEach(d=>d.addEventListener('toggle',()=>{if(d.open&&WORK[d.id])d.lastElementChild.innerHTML=WORK[d.id]()}));
$$('[data-eq]').forEach(e=>{e.textContent='$$'+EQ[e.dataset.eq]+'$$'});
const typeset=()=>{try{renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false})}catch(e){}};
showLocation();
window.addEventListener('hashchange',showLocation);
let typesetTimer=0;new MutationObserver(records=>{if(records.every(r=>r.target instanceof SVGElement||r.target.id==="chartTip"))return;clearTimeout(typesetTimer);typesetTimer=setTimeout(typeset,0)}).observe(document.body,{childList:true,subtree:true,characterData:true});typeset();
window.CompositeLab={presets,firstPlyFailure,progressiveFailure,envelopePoints,plyStress,microCalc,qmatrix,qbar,localStress,localStrain,expansion,laminateCalc,failureCalc,parseSequence,solve,inverse};
