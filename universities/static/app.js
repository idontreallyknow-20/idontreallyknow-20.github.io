'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SITE='Fairshot',C=window.Chance,KEY='topsix:v3'+(window.PRESET?':own':'');
const FIELDS={business:'business',engineering:'engineering','computer-science':'computer science',health:'health sciences',nursing:'nursing','life-science':'life science','physical-science-math':'math or physical science','social-science':'social science','arts-humanities':'arts and humanities',kinesiology:'kinesiology','fine-arts-design':'art and design',architecture:'architecture',education:'education','law-policy':'law and policy','environment-agriculture':'the environment'};
const NAMES=window.Parse.NAME,COURSES={...window.Parse.NAME,ENG4U:'English',MHF4U:'Advanced Functions',MCV4U:'Calculus',MDM4U:'Data Management',SBI4U:'Biology',SCH4U:'Chemistry',SPH4U:'Physics',ICS4U:'Computer Science',EWC4U:'Writer\u2019s Craft',ETS4U:'Studies in Literature'};
// `me.text` is what they typed. `fix` holds corrections, which are put back on after every new read of the text.
const EMPTY={text:'',fix:{marks:{},drop:[],set:{}},entry:null,from:null,to:null,avg:null,gpa:null,gpaW:null,st:null,sat:null,act:null,fields:[],courses:[],aps:[],acts:[],named:[],absent:[],topics:[]};
let me={...EMPTY},D,U,P,all=false,cache={};
try{me={...me,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const same=v=>v==null||v.length===0?'':JSON.stringify(v);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(me))}catch{}};
function read(text){
  const p=window.Parse.parse(text),f=me.fix,old=me.seen||{};
  // A correction lasts until they type a different value for the same thing.
  for(const k in f.set)if(same(old[k])!==same(p[k]))delete f.set[k];
  me={...EMPTY,...p,text,goal:me.goal,cal:me.cal,cmp:me.cmp,fix:f,seen:p,...f.set};
  me.courses=p.courses.filter(c=>f.marks[c.code]!==0).map(c=>f.marks[c.code]?{...c,mark:f.marks[c.code]}:c);
  // Marks added on the top six page are not in the text, so they are put back here.
  for(const k in f.marks)if(f.marks[k]>0&&!me.courses.some(c=>c.code===k))me.courses.push({code:k,mark:f.marks[k]});
  if(!me.from&&me.courses.length)me.from='ca';
  me.acts=p.acts.filter(a=>!f.drop.includes(a.t));me.named=[...p.named,...bulkNamed(text)].filter((n,i,a)=>a.indexOf(n)===i&&!f.drop.includes(n));if(big&&me.named.length)me.absent=me.absent.filter(a=>!me.named.some(n=>U[n]?.bulk&&(U[n].short.toLowerCase().includes(a.toLowerCase())||U[n].name.toLowerCase().includes(a.toLowerCase())||(U[n].al||[]).some(x=>x.toLowerCase()===a.toLowerCase()))));
  // Naming a school says a lot: which country, and for a named program, which field.
  const at=me.named.map(n=>P.find(q=>q.id===n)||{u:n}).filter(q=>U[q.u]);
  if(!me.to&&at.length){const us=at.some(isUS),ca=at.some(q=>!isUS(q));me.to=us&&ca?'any':us?'us':'ca'}
  if(!me.to)me.to=me.from;if(!me.fields.length)me.fields=[...new Set(at.map(q=>q.f).filter(Boolean))].slice(0,3);save();
}
// The 2,194 American colleges that have figures but no hand-written file. They load after the first screen.
const INDEX=[];let big=false;
const STOP=new Set('bc,nd,nova,city,ou,o.u.,fit,the u,u of a,uofa,william,case,mercy,york,york college,boulder,drake,incarnate,univ of,university of,mines,lehman,troy,staten island,wlu,wcu,texans,bentley,twu,pacific university,csi,sju,tsu,ucm,shu,uha,salisbury,manhattan,american,liberty,hampton,fairfield,butler,mercer,kean,cau,mec,medgar,wne,hcu,rattlers,big red,big green'.split(','));
const SOFT=new Set('chicago,oakland,brooklyn,temple,trinity,emerson,hunter,buffalo,albany,seattle,jacksonville,cincinnati,stockton,howard,bradley,reed,stevens,navy,georgetown,wilkes,xavier,bryant,caldwell,belmont,monmouth,suffolk,wesleyan,barnard,holy cross,auburn,ut arlington'.split(',')),STATE=new Set(window.Parse.STATES.map(x=>x.toLowerCase()));
function addBulk(B){
  if(!B||big)return;big=true;
  for(const k in B.unis)U[k]={...B.unis[k],country:'United States',bulk:1};
  for(const p of B.programs){const u=U[p.u];P.push({...p,n:u.name,k:undefined,su:'optional',supp:'optional',prereq:[],au:p.open||undefined,apps:undefined,app:u.x?.app||0,country:'United States',prov:u.prov,bulk:1})}
  // Full names always count. Nicknames only for schools many people apply to, and ones that are also a place or a common word need "at" or a list around them.
  for(const k in U){const u=U[k];if(!u.bulk)continue;const put=(n,soft)=>INDEX.push([n.toLowerCase().replace(/[-,]+/g,' ').replace(/\./g,'').trim(),k,soft]);put(u.name);if((u.x?.app||0)<8000)continue;
    for(const a of[u.short,...(u.al||[])]){const n=a.toLowerCase();if(STOP.has(n)||n.length<3&&!/^(gw|vt|ku)$/.test(n))continue;put(a,STATE.has(n)||SOFT.has(n))}}
  INDEX.sort((a,b)=>b[0].length-a[0].length);
}
// Longest name first, so "Boston College" is never read as something shorter.
function bulkNamed(text){
  if(!big||!text)return[];let t=' '+text.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/-/g,' ').replace(/[.](?=\s|$)|[;:\n]/g,' . ').replace(/\./g,m=>m).replace(/(\w)\.(?=\w)/g,'$1').replace(/,/g,' , ').replace(/[^a-z0-9&'.,| ]+/g,' ').replace(/ +/g,' ')+' ';const out=[];
  // Names of the hand-made schools come out first.
  for(const k in U)if(!U[k].bulk)for(const n of[U[k].name,U[k].short,NAME[k]])if(n&&n.length>3)t=t.replaceAll(' '+n.toLowerCase().replace(/^the /,'')+' ',' | ');
  t=t.replace(/ (live|living|student|school|junior|senior|born|grew up) (in|at|near|from) ([a-z]+ ){1,2}/g,' | ').replace(/ from [a-z]+ /g,' | ');
  for(const[n,k,soft]of INDEX){let i=t.indexOf(' '+n+' ');if(i>=0&&soft){const b=t.slice(Math.max(0,i-7),i).split(' ').pop();if(!/^(at|and|or|like|,|for|is|are|love)$/.test(b)||me.st===U[k].prov&&STATE.has(n)&&b===',')i=-1}if(i>=0){out.push([i,k]);t=t.slice(0,i+1)+'|'.repeat(n.length)+t.slice(i+1+n.length);if(out.length>11)break}}
  return out.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
const setTo=(k,v)=>{me[k]=v;me.fix.set[k]=v;save()};
const NAME={mcmaster:'McMaster',ottawa:'Ottawa',utsg:'U of T',rmc:'RMC',alberta:'Alberta',florida:'Florida',indiana:'Indiana',washington:'Washington','boston-university':'Boston U',ucla:'UCLA','ut-austin':'UT Austin',unc:'UNC',virginia:'UVA',victoria:'UVic',calgary:'Calgary',dalhousie:'Dalhousie'},uni=p=>NAME[p.u]||U[p.u].short;
// "Laurier BBA" already says Laurier under the row, so the school is dropped from the program name.
const label=p=>{let n=p.n.replace(/\s*\(.*?\)/g,'').replace(/^(uOttawa|UW|BU|IU|UF|U of A) /,'').trim();const u=uni(p)+' ';return n.startsWith(u)&&!/ and /.test(n)?n.slice(u.length):n};
const full=p=>{if(!isUS(p)&&/, (all )?other/.test(p.n))return uni(p)+', other programs';const l=label(p).replace(/, (all )?other.*|, New Brunswick$/,'').replace(', College of',''),u=uni(p);return l===u||l===U[p.u].short||l===U[p.u].name?u:l.startsWith(u+' ')?l:`${u} ${l}`};
const isUS=p=>U[p.u].country==='United States';
const field=()=>me.fields[0]||'';
const PAGES={Babson:'babson','Boston College':'boston-college',Georgetown:'georgetown-mcdonough'};
// A program's name can match what they said more exactly than its field: "social work", "journalism".
const topical=p=>(me.topics||[]).some(t=>p.n.toLowerCase().includes(t));
const marks=()=>me.courses.filter(c=>C.isTop(c.code));
// Six typed courses beat a typed average. Fewer than six only count when there is no average to use.
const byCourse=()=>me.from!=='us'&&!me.fix.set.avg&&(marks().length>=6||(!me.avg&&marks().length>0));
const plain=()=>me.from==='us'?(me.gpa?C.gpaToPct(me.gpa):null):byCourse()?C.topSix(me.courses,[]).avg:me.avg;
// The next class to be admitted, unless they said a grade or a year.
const entry=()=>+me.entry||2027;
const mine=p=>({entry:entry(),mode:byCourse()&&!isUS(p)?'courses':'quick',avg:plain(),sat:isUS(p)?me.sat:null,res:isUS(p)?(me.from==='us'?'us':'intl'):(me.from==='us'?'intl':'on'),gpa:me.from==='us'?me.gpa:null,st:me.from==='us'?me.st:null,courses:me.courses});
const covers=(p,f)=>!f||p.f===f||p.fs?.includes(f);
// Open-admission and unusual colleges can be looked up, but are never suggested.
const inPlace=p=>!(p.bulk&&(p.nar||p.open||!p.admit))&&(me.to==='any'||(me.to==='us')===isUS(p));
const est=(p,m)=>({p,e:C.estimate({...p,country:U[p.u].country,sys:U[p.u].country==='Canada'?'on':'x'},m||mine(p))});
const pool=()=>P.filter(p=>inPlace(p)&&(me.fields.length?me.fields:[field()]).some(f=>covers(p,f))).map(p=>est(p));
// A school named without a program means its hardest program in their field, or its first one.
const named=()=>{const seen=new Set();return me.named.map(n=>P.find(p=>p.id===n)||pick(n)).filter(p=>p&&!seen.has(p.id)&&seen.add(p.id)).map(p=>est(p)).sort((a,b)=>(b.e.at||0)-(a.e.at||0))};
// With no field given there is no "their program", so the middle one stands in for the school.
function pick(u){const x=P.filter(p=>p.u===u&&covers(p,field())).sort((a,b)=>topical(b)-topical(a)||(b.f===field())-(a.f===field())||hard({p:b})-hard({p:a}));return field()?x[0]||P.find(p=>p.u===u&&/other|arts|science/i.test(p.n))||P.find(p=>p.u===u):x.filter(p=>p.avg||p.admit)[Math.floor(x.filter(p=>p.avg||p.admit).length/2)]||x[0]}
// How many people apply is the fairest sign that a student has heard of an American school. Their own state's public ones come forward.
const known=p=>U[p.u].country==='Canada'?(U[p.u].size||4000)*2.6:p.bulk?Math.min(p.app||0,60000)+((p.app||0)>9000&&p.admit?(100-p.admit)*900:0):60000+(p.admit?(100-p.admit)*1200:0);
const fame=p=>(p.app||(p.bulk?0:U[p.u].country==='Canada'?(U[p.u].size||4000)*2.6:60000))*(me.st&&p.prov===me.st&&p.pub!=='private'?3:1);
const rank=(a,b)=>isUS(a.p)&&isUS(b.p)?fame(b.p)-fame(a.p):isUS(a.p)!==isUS(b.p)?0:hard(b)-hard(a);
const hard=o=>o.p.admit&&!o.p.avg?100-o.p.admit:o.p.avg?(o.p.avg[0]+(o.p.avg[1]||o.p.avg[0]))/2:0;
const txt=e=>e.none?'No estimate':e.below?'Under 5%':`${e.best}%`,range=e=>`${e.lo} to ${e.hi}%`;
// No marks yet: the page still shows what each school usually takes.
const peek=()=>!ready()&&(me.fields.length||me.named.length)>0;
const usual=p=>p.avg&&U[p.u].country==='Canada'?(p.avgKind==='minimum'?`${p.avg[0]}% minimum`:p.avg[1]&&p.avg[1]!==p.avg[0]?`${p.avg[0]} to ${p.avg[1]}%`:`about ${p.avg[0]}%`):p.admit?`Admits ${p.admit}%`:p.open?'Open admission':'';
const ready=()=>me.from==='us'?me.gpa>=1&&me.gpa<=4:me.from==='ca'?(me.avg>=50&&me.avg<=100)||marks().length>0:false;

const opt=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${l}</option>`).join('');
const num=(id,ph,v,w,l)=>`<input class="blank" id="${id}" inputmode="decimal" autocomplete="off" aria-label="${l}" placeholder="${ph}" value="${v??''}" style="width:${w}em">`;
const sel=(id,o,v,l)=>`<select class="blank" id="${id}" aria-label="${l}">${opt(o,v)}</select>`;
const nb=(x,p)=>`<span class="nb">${x}${p}</span>`;
const one=x=>Math.round(x*10)/10;
function sentence(){
  const mark=me.from==='us'?`My GPA is ${num('gpa','3.8',me.gpa,2.35,'Unweighted GPA out of 4')}`:byCourse()?`My ${marks().length>=6?'top six is':'average so far is'} <a class="blank" href="#/six">${one(plain())}</a>`:`My average is ${num('avg','88',me.avg,me.avg%1?2.55:1.7,'Top six average in percent')}`;
  const sat=me.to!=='ca'?` and my SAT is ${nb(num('sat','1400',me.sat,2.95,'SAT score, leave empty if none'),'.')}`:'.';
  return `I want to study ${sel('field',me.fields.length>1?{[me.fields.join()]:me.fields.map(f=>FIELDS[f]).join(' or '),...FIELDS,'':'anything'}:{...FIELDS,'':'anything'},me.fields.join(),'Field')} in ${sel('to',{ca:'Canada',us:'the US',any:'Canada or the US'},me.to,'Where')} from ${nb(sel('entry',{2027:'fall 2027',2028:'fall 2028',2029:'fall 2029',2030:'fall 2030'},entry(),'When you start university'),'.')} ${sat==='.'?nb(mark,'.'):mark+sat}${me.from==='us'?` I live in ${nb(sel('st',{'':'a state',...Object.fromEntries(window.Parse.STATES.map(s=>[s,s]))},me.st||'','Home state'),'.')}`:''}`;
}
// A select is as wide as its longest option by default. Size it to the words showing.
function size(s){const c=size.c??=document.createElement('canvas').getContext('2d'),f=getComputedStyle(s);c.font=`${f.fontWeight} ${f.fontSize} Host`;c.letterSpacing=f.letterSpacing;s.style.width=Math.ceil(c.measureText(s.selectedOptions[0].text).width+10)+'px'}
function wire(done){
  $$('.say select').forEach(x=>{size(x);x.onchange=()=>{if(x.id==='field'){setTo('fields',x.value?x.value.split(','):[]);me.topics=[];save()}else setTo(x.id,x.value);done()}});
  $$('.say input').forEach(i=>{i.oninput=()=>{const v=parseFloat(i.value.replace(',','.'));setTo(i.id,isNaN(v)?null:v);if(ready())out()};i.onkeydown=e=>{if(e.key==='Enter')i.blur()}});
}
const EG=`Grade 12 in Ottawa. English 88, Bio 91, Chem 87, Functions 85, French 90, Kin 93. I lifeguard on weekends, play volleyball and volunteer at a food bank. I want nursing or health sciences. Dream schools are McMaster, Queen's and McGill.`;
function ask(){
  $('#main').innerHTML=`<section class="tell"><h1>Where could you get in?</h1><p class="lead">Add your marks and what you want to study. You get a best guess and an honest range for every school.</p>
  <div class="box"><div class="quick"><label>GPA or average<input id="g" inputmode="decimal" autocomplete="off" placeholder="3.8 or 88"></label><label>SAT or ACT<input id="s" inputmode="numeric" autocomplete="off" placeholder="If you have one"></label><label class="w">What you want to study<select id="f"></select></label></div>
  <label class="more" for="t">Anything else?</label><textarea id="t" rows="3" spellcheck="false" placeholder="Schools you like, marks by course, where you live, what you do outside class. Or just write everything here.">${esc(me.text)}</textarea><div class="bar"><button class="lk" id="eg">Try an example</button><button class="go" id="see">See my chances</button></div></div>
  <p class="err" role="status"></p><p class="hint">What you type never leaves this browser.</p><div class="got" id="got" aria-live="polite"></div>
  <div class="look"><span>Canada and the United States, ${Object.keys(U).length>200?Object.keys(U).length.toLocaleString('en-CA'):'2,284'} universities and colleges</span><a class="lk" href="#/schools">Look up a school</a></div></section>`;
  const t=$('#t'),grow=()=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'};
  const g=$('#g'),sc=$('#s'),fl=$('#f');
  // The boxes and the writing are the same information. Whichever was changed last wins, and the other boxes follow.
  const fill=()=>{const on=document.activeElement;if(on!==g)g.value=(me.from==='us'?me.fix.set.avg||me.gpa||me.gpaW:byCourse()?one(plain()):me.avg||me.gpa||me.gpaW)||'';if(on!==sc)sc.value=(me.act&&!/\bsat\b/i.test(me.text)?me.act:me.sat)||'';const k=me.fields.join();fl.innerHTML=opt(Object.fromEntries(Object.entries({'':'anything',...(me.fields.length>1?{[k]:me.fields.map(f=>FIELDS[f]).join(' or ')}:{}),...FIELDS}).map(([a,b])=>[a,b[0].toUpperCase()+b.slice(1)])),k)};
  const put=o=>{for(const k in o)if(o[k]===undefined)delete me.fix.set[k];else me.fix.set[k]=o[k];read(t.value);fill();got();$('.err').textContent=''};
  g.oninput=()=>{const v=parseFloat(g.value.replace(',','.')),U_=undefined;if(v>=1&&v<=4)put({gpa:v,avg:U_,gpaW:U_,from:'us'});else if(v>4&&v<=6)put({gpa:null,gpaW:v,avg:U_,from:'us'});else if(v>=40&&v<=100){put({avg:v,gpa:U_,gpaW:U_,from:U_});if(me.from==='us')put({gpa:one(C.pctToGpa(v)*10)/10});else if(!me.from)put({from:'ca'})}else put({gpa:U_,avg:U_,gpaW:U_,from:U_})};
  sc.oninput=()=>{const v=parseInt(sc.value,10);put(v>=400&&v<=1600?{sat:v,act:null}:v>=15&&v<=36?{act:v,sat:window.Parse.ACTSAT[v]||null}:{sat:undefined,act:undefined})};
  fl.onchange=()=>{me.topics=[];put({fields:fl.value?fl.value.split(','):undefined,topics:fl.value?[]:undefined})};
  t.oninput=()=>{grow();read(t.value);fill();got();$('.err').textContent=''};
  $('#eg').onclick=()=>{t.value=EG;t.oninput();t.focus()};
  $('#see').onclick=()=>{if(ready()||peek()){location.hash='#/chances';return}$('.err').textContent=me.gpaW&&!me.gpa?'That GPA looks weighted. Add your unweighted one, out of 4.':me.rscore?'R scores don\u2019t turn into a percent. Add your average out of 100 too, and I can work out your chances.':g.value.trim()?'Use a GPA out of 4 or an average out of 100.':'Add your GPA or average first. That alone is enough to start.';g.focus()};
  grow();fill();got();if(innerWidth>800)g.focus();
}
// What the text was read as. Every item can be corrected here.
function got(){
  const b=$('#got'),x=(k,l)=>`<button class="x" data-x="${esc(k)}" aria-label="Remove ${esc(l)}">\u00d7</button>`,sec=(h,c)=>c?`<h2>${h}</h2>${c}`:'';
  const cs=me.courses.map(c=>`<li><span>${esc(COURSES[c.code]||c.code)}${c.g11?' <small>Grade 11 mark</small>':''}</span><span><input data-c="${c.code}" inputmode="decimal" value="${c.mark}" aria-label="${esc(COURSES[c.code]||c.code)} mark">${x('c:'+c.code,COURSES[c.code]||c.code)}</span></li>`).join('');
  const li=(a,v)=>v?`<li><span>${a}</span><span>${v}</span></li>`:'';
  const rough=me.rough?` <small>rough, from ${esc(me.rough)}</small>`:'';
  const nums=(rough&&!me.fix.set.avg&&!me.fix.set.gpa?li('Average'+rough,me.avg)+li('GPA'+rough,me.gpa):'')+li('R score <small>add an average too, it has no percent</small>',me.rscore)+li('Weighted GPA <small>not used, schools weight differently</small>',me.gpa?null:me.gpaW)+(me.act&&!/\bsat\b/i.test(me.text)?li(`SAT <small>from your ACT of ${me.act}</small>`,me.sat):'');
  const aps=me.aps.length?li('APs',me.aps.map(a=>esc(a.n)+(a.s?' '+a.s:'')).join(', ')):'';
  const nm=me.named.map(n=>{const p=P.find(q=>q.id===n),l=p?full(p):U[n]?.name;return l?`<li><span>${esc(l)}</span>${x('d:'+n,l)}</li>`:''}).join('')+(me.absent||[]).map(n=>`<li><span>${PAGES[n]?`<a href="${window.BASE||''}${PAGES[n]}/">${esc(n)}</a> <small>has a page, no estimate yet</small>`:`${esc(n)} <small>not in here yet</small>`}</span></li>`).join('');
  const six=byCourse()&&marks().length>=6?`<p class="six">Top six: <b>${one(plain())}</b></p>`:'';
  b.innerHTML=(me.courses.length||nums||me.acts.length||nm)?sec('Your marks',cs||nums||aps?`<ul>${cs}${nums}${aps}</ul>${six}`:'')+sec('What you do',me.acts.length?`<ul>${me.acts.map(a=>`<li><span>${esc(a.t)}</span>${x('d:'+a.t,a.t)}</li>`).join('')}</ul>`:'')+sec('Schools you named',nm?`<ul>${nm}</ul>`:''):'';
  $$('[data-x]',b).forEach(e=>e.onclick=()=>{const k=e.dataset.x.slice(2);e.dataset.x[0]==='c'?me.fix.marks[k]=0:me.fix.drop.push(k);read(me.text);got()});
  $$('[data-c]',b).forEach(e=>e.onchange=()=>{const v=parseFloat(e.value);if(v>=0&&v<=100)me.fix.marks[e.dataset.c]=v;read(me.text);got()});
}
// Nine at most, one per university in each group. Three of each, and a short group gives its places to the others.
function shortlist(r,max=9){
  const g=[[],[],[]],ok=r.filter(o=>!o.e.none),order=(a,b)=>topical(b.p)-topical(a.p)||(a.e.weak||false)-(b.e.weak||false)||rank(a,b);
  // Both countries take turns when they asked for both.
  const ca=ok.filter(o=>!isUS(o.p)).sort(order),us=ok.filter(o=>isUS(o.p)).sort(order),mix=[];for(let i=0;i<Math.max(ca.length,us.length);i++){if(ca[i])mix.push(ca[i]);if(us[i])mix.push(us[i])}
  mix.forEach(o=>{const x=g[o.e.zone>=3?0:o.e.zone===2?1:2];if(!x.some(q=>q.p.u===o.p.u||(!field()&&!o.p.bulk&&!q.p.bulk&&x.length<8&&q.p.f===o.p.f)))x.push(o)});
  const n=g.map(x=>Math.min(max/3,x.length));let left=max-n[0]-n[1]-n[2];
  [1,2,0].forEach(k=>{const add=Math.min(left,g[k].length-n[k]);n[k]+=add;left-=add});
  return g.map((x,k)=>{
    // Reaches run from the hardest to the nearest, so the list is not only long shots.
    if(k===2&&x.length>n[2]){if(x.some(o=>isUS(o.p)))x=x.slice(0,12);x.sort((a,b)=>topical(b.p)-topical(a.p)||b.e.at-a.e.at);if(n[0]+n[1]>3)x=Array.from({length:n[2]},(_,i)=>x[Math.round(i*(x.length-1)/Math.max(1,n[2]-1))])}
    return x.slice(0,n[k]).sort((a,b)=>b.e.at-a.e.at)});
}
const place=u=>esc(u.city.replace(/\s*\(.*?\)/,''))+(u.country==='Canada'?'':', '+esc(u.prov));
const lane=e=>`<span class="lane ${e.weak?'weak':''}" style="--a:${e.below?0:e.lo};--b:${e.below?5:e.hi};--m:${e.below?2:e.best}" aria-hidden="true"><i></i>${e.below?'':'<u></u>'}</span>`;
const row=({p,e})=>`<a class="row" href="#/p/${p.id}"><span class="nm"><b>${esc(full(p))}</b><small>${place(U[p.u])}</small></span>${e.none?`<span class="none">No ${U[p.u].country==='Canada'?'average':'admission rate'} published</span>`:`<span class="pc${e.below?' t':''}">${txt(e)}</span>${lane(e)}<span class="rg">${e.below?'':range(e)}</span>`}</a>`;
function results(){
  if(!ready()&&!peek()){location.hash='#/';return}
  if(!me.from)me.from=me.to==='us'?'us':'ca';
  $('#main').innerHTML=`<section class="ans"><div class="say">${sentence()}</div>${usedMarks(C.topSix(me.courses,[]).picked)}<div id="out"></div></section>`;
  wire(()=>ready()||peek()?results():(location.hash='#/'));out();
}
function out(){
  if(!ready()){const n=named(),ids=new Set(n.map(o=>o.p.id)),us=new Set(n.map(o=>o.p.u)),o=pool().filter(o=>!ids.has(o.p.id)&&!o.p.bulk&&usual(o.p)).sort((a,b)=>topical(b.p)-topical(a.p)||hard(b)-hard(a)).filter(o=>!us.has(o.p.u)&&us.add(o.p.u)),x=o.length>8?Array.from({length:8},(_,i)=>o[Math.round(i*(o.length-1)/7)]):o;
    const r=l=>l.map(({p})=>`<a class="row" href="#/p/${p.id}"><span class="nm"><b>${esc(full(p))}</b><small>${esc(U[p.u].city.replace(/\s*\(.*?\)/,''))}</small></span><span class="usual">${usual(p)||'No average published'}</span></a>`).join('');
    $('#out').innerHTML=`<p class="note first">Put your ${me.from==='us'?'GPA':'average'} in the line above for your own chances. Until then, here is what they usually take.</p>${n.length?`<h2 class="grp">Schools you named</h2>${r(n)}`:''}${x.length?`<h2 class="grp">Others, hardest first</h2>${r(x.sort((a,b)=>hard(b)-hard(a)))}`:''}`;return}
  const mineN=named(),ids=new Set(mineN.map(o=>o.p.id)),r=pool(),g=shortlist(r.filter(o=>!ids.has(o.p.id)),mineN.length>5?3:mineN.length>2?6:9),list=[...mineN,...g.flat()],weak=(all?r:list).some(o=>o.e.weak);
  const L=['Likely','Could go either way','Reach'],grp=(h,x)=>x.length?`<h2 class="grp">${h}</h2>${x.map(row).join('')}`:'';
  $('#out').innerHTML=!r.length&&!mineN.length?`<p class="lead">Nothing here yet for ${FIELDS[field()]}. Try another field.</p>`:
  `${all?(r.length>60?[...r].sort((a,b)=>topical(b.p)-topical(a.p)||rank(a,b)).slice(0,60):r).sort((a,b)=>(a.e.none||false)-(b.e.none||false)||b.e.at-a.e.at).map(row).join(''):grp('Schools you named',mineN)+g.map((x,i)=>grp(L[i],x)).join('')}
  <div class="after">${all||list.length<r.length?`<button class="lk" id="all">${all?'Show my short list':`Show ${r.length>60?'60 more':`all ${r.length}`}`}</button>`:''}<a class="lk" href="#/">Change what I wrote</a></div>
  <p class="note">Estimates from published admission averages and rates, not decisions. The number is our best guess and the shaded part is the likely range, from 0 to 100. Tap a school to see why.${weak?' Striped bars are rougher, because the school only publishes a minimum or one rate for the whole university.':''}</p>${all?'':low(r)}${RISE()}${all?'':mover(list)}`;
  const b=$('#all');if(b)b.onclick=()=>{all=!all;out();if(!all)scrollTo(0,0)};
}
const bump=(m,n)=>({...m,gpa:m.gpa?Math.min(4,m.gpa+n*.075):m.gpa,avg:m.avg?Math.min(100,m.avg+n):m.avg,courses:m.courses.map(c=>({...c,mark:Math.min(100,c.mark+n)}))});
// When almost nothing in reach came up, say what else there is instead of leaving a page of long shots.
function low(r){
  if(me.to==='us'||plain()>=78||r.filter(o=>!o.e.none&&o.e.zone>=2).length>4)return'';
  return`<div class="next"><h2>This is not the whole map.</h2><p>Ontario colleges have agreements that move a diploma into a degree, often with credit for the years you did. <a href="https://www.ontransfer.ca/" target="_blank" rel="noopener">ONTransfer has a search for them</a>. A field with room, or one stronger mark in a required course, can change this page too.</p></div>`;
}
function mover(list){
  const t=[],push=(w,f)=>{let best=null;list.filter(o=>!o.e.none).forEach(o=>{const m=f(mine(o.p),o.p);if(!m)return;const e=est(o.p,m).e;if(!best||e.mid-o.e.mid>best.d)best={d:e.mid-o.e.mid,o,e}});if(best&&best.d>=3)t.push({w,...best})};
  if(me.from==='us'?me.gpa<4:plain()<=98)push(me.from==='us'?'A slightly higher GPA':'Two more points on your average',m=>bump(m,2));
  if(me.sat&&me.sat<=1550)push('Fifty more points on your SAT',(m,p)=>isUS(p)&&{...m,sat:m.sat+50});
  const x=t.sort((a,b)=>b.d-a.d)[0];if(!x)return'';
  return`<div class="next"><h2>${x.w} would move you most. ${esc(full(x.o.p))} goes from ${txt(x.o.e)} to <em>${txt(x.e)}</em>.</h2></div>`;
}
// One plain line on how an old average was moved forward to their year.
function rising(p){
  const t=C.trend(p,entry());if(!t||isUS(p))return'';if(p.avgKind==='minimum')return`We only have a minimum here, so the average you would really need is our guess. For fall ${entry()} we set it ${one(t.up)} higher${t.rule?', for the yearly trend and Ontario\u2019s new marking rules':''}, and made the range wider.`;if(p.rm)return`Those averages are from classes up to fall 2026. For fall ${entry()} we set the bar about ${one(t.up)} higher${t.rule?', for the slow yearly rise and Ontario\u2019s new marking rules':''}. That is our estimate.`;const n=x=>one(x),k=p.avg[1]&&p.avg[1]!==p.avg[0]?`${p.avg[0]} to ${p.avg[1]}`:`${p.avg[0]}`,v=p.avg[1]&&p.avg[1]!==p.avg[0]?`${n(p.avg[0]+t.up)} to ${n(Math.min(100,p.avg[1]+t.up))}`:n(Math.min(100,p.avg[0]+t.up));
  return`Our estimate: ${k} works out to about <strong>${v}</strong> by fall ${entry()}. ${t.undated?'The page gives no year, so we treat it as the fall 2025 class.':`The newest class it can be based on is fall ${t.from}.`} We add ${t.own?'nothing for the trend, since this school\u2019s average has been flat since 2021':`${n(t.n*t.rate)||'under 0.1'} for the yearly trend in this field`}${t.rule?`, and ${.5} for Ontario\u2019s new marking rules`:''}. The range is wider to match.`;
}
const RISE=()=>me.from==='us'||me.to==='us'?'':`<details class="how"><summary>How rising marks are handled</summary><p>Ontario averages did climb, but not in a straight line. They jumped in 2020 and 2021. Since then some schools have come most of the way back down and others have stayed near the peak.</p><ul><li>TMU\u2019s entering average went from 85.4 in 2019 to 89.0 in 2021, and was 86.1 in 2025. <a href="https://www.torontomu.ca/content/dam/university-planning/Data-Statistics/TMU_Progress_Indicators_January_2026.pdf">TMU</a></li><li>U of T Engineering went from 93.1 in 2016 to 96.0 in 2022, and was 95.7 in 2025. <a href="https://www.engineering.utoronto.ca/about/annual-reports/by-the-numbers-2026/chapter-1-undergraduate-studies-2026/">U of T</a></li><li>At Waterloo Engineering, 40% of students came in with 95 or more in 2019, 67% in 2021 and 59% in 2025. <a href="https://uwaterloo.ca/performance-indicators/students/entering-averages">Waterloo</a></li><li>Queen\u2019s was 90.6 in 2021 and 90.5 in 2025. <a href="https://www.queensu.ca/registrar/resources/reports">Queen\u2019s</a></li></ul><p>So each Ontario program\u2019s average is moved forward by the slow long-run trend for its field, up to 0.35 of a point a year. Then we add half a point for the marking rules that started in September 2026, when 10% of a Grade 11 or 12 mark became attendance and participation. <a href="https://www.ontario.ca/page/growing-success-assessment-evaluation-and-reporting-ontario-schools-kindergarten-grade-12">Ontario</a> No class has been admitted under those rules yet, so that half point is our guess. Another jump like 2021 would break this.</p></details>`;
// Why the range is as wide as it is, and what would tighten it.
function why(p,e){
  if(e.none||e.below)return'';const u=esc(uni(p));
  const w={marks:'It is wide because you have only typed '+(e.six?.count||0)+' of the six marks this program uses. Add the rest to tighten it.',
    min:`It is wide because ${u} only publishes a minimum, not what students really get in with.`,
    supp:p.supp==='required'?'It is this wide because the program also reads something you send, and nobody publishes how that is scored. A strong one puts you near the top of the range, and a rushed one near the bottom.':'It is this wide because strong applicants still get turned away for reasons no school publishes.',
    bar:(p.rm?`It is this wide because ${u} does not publish the averages it really admits`:'It is this wide because the published average is only a guide'+(p.supp==='required'?',':' and')+' the real bar moves each year')+(p.supp==='required'?`${p.rm?', or':', and nobody publishes'} how it scores the extra application. A strong one puts you near the top.`:'. A higher average is what moves you up.'),
    wide:`It is wide because this school does not publish its own rate, so we start from ${u} as a whole.`,
    auto:'This program says students who meet the average and have the courses are normally admitted. Your final marks still have to hold up.',
    us:'It is this wide because people read your essays and activities here, and no school publishes how they score them. Strong essays put you near the top of the range.',
    state:`It is this wide because ${u} admits its own state at a different rate, and I don\u2019t know where you live. Pick your state at the top of your chances to narrow it.`}[e.why]||'';
  const n=e.six&&e.six.count<6&&e.why!=='marks'?` Adding your other ${6-e.six.count===1?'mark':6-e.six.count+' marks'} will narrow it.`:'';
  return w+n;
}
// How they line up with one program: average, courses, test, activities, and what would change the number.
function lineup(p,q,e,d){
  const L=[],add=(h,b)=>b&&L.push(`<li><b>${h}</b><span>${b}</span></li>`),us=isUS(p),nm=c=>esc(COURSES[c]||c);
  const six=!us&&me.from!=='us'&&marks().length?C.topSix(me.courses,p.prereq):null;
  if(byCourse()&&six)add('Your average here',`<strong>${one(six.avg)}</strong>${e.none?`, from ${six.picked.map(c=>`${nm(c.code)} ${c.mark}`).join(', ')}`:''}.${six.count<6?` That is ${six.count} of the six courses it uses, so it will shift as you add marks.`:''}`);
  if(p.avg&&e.avg){const lo=p.avg[0],hi=p.avg[1]||p.avg[0],a=e.avg;
    add(p.rm?'Against its guide':'Against its range',p.rm&&a>hi?`You are ${one(a-hi)} above the ${hi} at the top of its guide, but people who get in tend to be above it too.`:p.avgKind==='minimum'?`You are ${one(Math.abs(a-lo))} ${a>=lo?'above':'below'} the ${lo} minimum. Meeting a minimum doesn\u2019t mean you get in.`:a>hi?`You are ${one(a-hi)} above ${lo===hi?`the usual ${hi}`:`the ${lo} to ${hi} it usually sees`}.`:a<lo?`You are ${one(lo-a)} below ${lo===hi?`the usual ${lo}`:`the ${lo} to ${hi} it usually sees`}.`:`You are inside the ${lo} to ${hi} it usually sees.`);
    if(p.avgKind==='competitive'&&!p.rm)add('How sure is that range','It is the university\u2019s own guide, not a cut-off. This estimate assumes the real bar sits near the top of it.')}
  if(p.rm)add('What students got in with',`The middle average was <strong>${p.rm}</strong> among ${p.rn} people who posted an offer. They chose to post, so real averages are probably a bit lower. We trust this more than the published guide.${d.cite('reported')}`);
  if(p.id==='utsg-rotman-commerce')add('How many apply',`7,584 people applied for 869 first-year places in 2022-23. Rotman does not say how many offers it makes, and it has to make more offers than it has places.${d.cite('apps')}`);
  add('Rising marks',rising(p));
  if(/^waterloo-.*-eng$/.test(p.id))add('Your high school','Waterloo Engineering also adjusts averages by how past students from your school did there. It says that is a small part of the decision, and we don\u2019t know your school\u2019s number, so it is not in this estimate.<a class="ref" href="https://uwaterloo.ca/engineering/future-undergraduate-students/application-process/ranking-high-schools" title="Waterloo Engineering: ranking high schools">i</a>');
  if(six&&p.prereq.length){const need=six.missing.map(r=>r.map(nm).join(' or '));add('Required courses',need.length?`I didn\u2019t see ${need.join(', or ')} in what you wrote. You need ${need.length>1?'them':'it'} to be considered.`:'You have all of them.');
    if(six.low.length)add('Below a course minimum',six.low.map(l=>`${nm(l.code)} is ${l.mark} and it asks for ${l.min}`).join('. ')+'.')}
  if(us&&e.home)add('Where you live',`${esc(me.st)} makes you ${e.home==='in'?'in-state':'out of state'} here. ${p.ain?`${uni(p)} admits ${e.home==='in'?p.ain:p.aout}% of ${e.home==='in'?'in-state':'out-of-state'} applicants`:`The whole university admits ${e.home==='in'?p.hin:p.hout}% of ${e.home==='in'?'in-state':'out-of-state'} applicants, so we move this program\u2019s rate by the same step`}, and that is counted above.`);
  if(us&&me.from==='us'&&me.gpa&&p.admit){const g=C.midGpa(p);add('Your GPA',`${me.gpa} ${me.gpa>=g+.03?'is above':me.gpa<=g-.03?'is below':'is right at'} the middle of the class, ${p.gpa?`about ${one(g*10)/10}`:`which we put near ${g.toFixed(1)} from its test scores and admission rate, because it doesn\u2019t publish one we could use`}.`)}
  if(us)add('Your SAT',q.tests==='not used'?'It doesn\u2019t look at the SAT or ACT.':!q.sat?(me.sat?`You have ${me.sat}. We don\u2019t have this school\u2019s range.`:''):!me.sat?`Half its students scored ${q.sat[0]} to ${q.sat[1]}. ${q.tests==='required'?'It requires a score.':'Add yours for a tighter estimate.'}`:me.sat>=q.sat[1]?`${me.sat} is in the top quarter there.`:me.sat>=q.sat[0]?`${me.sat} is inside the middle half, ${q.sat[0]} to ${q.sat[1]}.`:`${me.sat} is in the bottom quarter. The middle half is ${q.sat[0]} to ${q.sat[1]}.${q.tests==='optional'?' It is test-optional, so you could leave it out.':''}`);
  const acts=me.acts.length?`<ul class="acts">${me.acts.map(a=>`<li>${esc(a.t)}</li>`).join('')}</ul>`:'';
  add('What you do',!us&&p.supp==='none'?'This program goes by marks. Your activities won\u2019t change your chance here, but they can still win you scholarships.':`${us||p.supp==='required'?'People read about your activities here, and they matter.':'You can send something extra here, and it can help if you are close.'} No school publishes how much they count, so they don\u2019t change the number above. They are a big part of why the range is this wide.${acts}`);
  if(!e.none){const t=[],m=mine(p),go=(w,n)=>{const r=est(p,n).e;if(r.mid-e.mid>=(e.mid<10?1:5))t.push([r.mid,`${w}: ${txt(e)} becomes <strong>${txt(r)}</strong>`])};
    if(me.from==='us'?me.gpa<4:e.avg<=98)go(me.from==='us'?'A GPA about 0.15 higher':'Two more points on your average',bump(m,2));
    if(m.mode==='courses'&&six){const w=[...six.picked].sort((a,b)=>a.mark-b.mark)[0];if(w&&w.mark<=93)go(`${nm(w.code)} up from ${w.mark} to ${w.mark+5}`,{...m,courses:m.courses.map(c=>c.code===w.code?{...c,mark:c.mark+5}:c)})}
    if(us&&me.sat&&me.sat<=1550)go('Fifty more SAT points',{...m,sat:me.sat+50});
    add('What would move it',t.sort((a,b)=>b[0]-a[0]).map(x=>x[1]).join('<br>')||(e.mid>75?'Not much. You are already near the top of what we show.':'Nothing small. This one turns away most strong applicants.'))}
  return L.length?`<h2 class="sub">How you line up</h2><ul class="need">${L.join('')}</ul>`:'';
}
// Other schools in the same field that are easier to get into, nearest first.
function safer(p,e){
  if(e.none||e.zone>=3)return'';const seen=new Set([p.u]);
  const x=P.filter(o=>o.id!==p.id&&(covers(o,p.f)||p.bulk)&&isUS(o)===isUS(p)).filter(o=>!(o.bulk&&(o.nar||o.open||!o.admit))).map(o=>est(o)).filter(o=>!o.e.none&&o.e.mid>=e.mid+12&&o.e.mid<=e.mid+55).sort(rank).filter(o=>!seen.has(o.p.u)&&seen.add(o.p.u)).slice(0,3).sort((a,b)=>b.e.at-a.e.at);
  return x.length?`<h2 class="sub">Like this, but easier to get into</h2><div class="like">${x.map(row).join('')}</div>`:'';
}
const money=n=>'$'+Math.round(n).toLocaleString('en-CA'),date=d=>new Date(d+'T12:00').toLocaleDateString('en-CA',{month:'long',day:'numeric',year:'numeric'});
async function program(id){
  let p=P.find(x=>x.id===id);if(!p&&!big){await BULK;p=P.find(x=>x.id===id)}if(!p){location.hash='#/';return}const u=U[p.u];
  const d=await detail(p.u),q=d.programs.find(x=>x.id===id),s=q.s||{},used=[];
  const cite=k=>[].concat(k||[]).filter(x=>d.src[x]).map(x=>{let i=used.indexOf(x);if(i<0)i=used.push(x)-1;return`<a class="ref" href="${esc(d.src[x][0])}" title="${esc(d.src[x][1])}">${i+1}</a>`}).join('');
  d.cite=k=>cite(s[k]);const e=est(p).e,t=q.tuition||{},dl=q.deadline||{},inUS=u.country==='United States',cur=inUS?'US':'',fee=!inUS&&me.from!=='us'?t.dom:t.intl,both=inUS&&me.from==='us'&&t.dom&&t.dom!==t.intl;
  const li=(h,b)=>b?`<li><b>${h}</b><span>${b}</span></li>`:'',de=(h,b)=>b?`<details><summary>${h}</summary>${b}</details>`:'',para=(x,k)=>x?`<p>${esc(x)}${cite(k)}</p>`:'';
  const pub=p.open?`It takes almost everyone who finished high school${cite(s.admit)}. Some programs, like nursing, can still have their own bar.`:!q.admit&&q.admitIn&&q.admitOut?`It admits about ${q.admitIn}% of in-state and ${q.admitOut}% of out-of-state applicants${cite(s.admitIn)}.`:q.admit&&!q.avg?(p.wide?`${esc(u.short)} as a whole admits about ${q.admit}% of applicants${cite(s.admit)}. This school doesn\u2019t publish its own rate and may be harder, so treat this as rough.`:`It admits about ${q.admit}% of applicants${cite(s.admit)}${me.from==='us'&&q.admitIn&&q.admitOut?`: ${q.admitIn}% from in-state and ${q.admitOut}% from out of state${cite(s.admitIn)}`:''}${me.from!=='us'&&q.admitIntl?`, and ${q.admitIntl}% of international applicants${cite(s.admitIntl||s.admit)}`:''}.`):!q.avg?`It does not publish ${u.country==='Canada'?'an average':'an admission rate'}, so there is no honest estimate.`:q.avgKind==='minimum'?`It only publishes a minimum of ${q.avg[0]}${cite(s.avg)}, so this is a rough guess.`:q.avgKind==='actual'?`Students who got in averaged about ${q.avg[0]}${cite(s.avg)}.`:`${p.rm?'Its published guide is':'It looks for'} ${q.avg[1]?q.avg[0]+' to '+q.avg[1]:q.avg[0]+' or higher'}${cite(s.avg)}.`;
  const body=`${ready()?lineup(p,q,e,d):""}<h2 class="sub">What it takes</h2><ul class="need">${li('Courses',q.prereq?.length?q.prereq.map(r=>esc(r.any.filter(c=>c!=='EAE4U').map(c=>COURSES[c]||c).join(' or '))+(r.min?` (${r.min}+)`:'')).join(', ')+cite(s.prereq):'')}${li('Also send',q.supp.need==='none'?'':esc(q.supp.what)+cite(s.supp))}${li('Middle SAT',q.sat?`${q.sat[0]} to ${q.sat[1]}${cite(s.sat)}`:'')}${li('Apply by',dl.due?date(dl.due)+cite(s.deadline)+(entry()>2027?` for fall 2027. Yours will be about ${entry()-2027===1?'a year':entry()-2027+' years'} later.`:''):'')}${li('Tuition',fee?`${both?`${cur}${money(t.dom)} a year in-state, ${cur}${money(t.intl)} out of state${me.st?u.prov===me.st?'. You would pay the in-state price':'. You would pay the out-of-state price':''}`:`${cur}${money(fee)} a year`}${cite(s.tuition)}`:'')}</ul>
  ${de('What you study',para(q.learn,s.learn))}${de('Scholarships and aid',para(d.uni.aid?.text,d.uni.aid?.s))}${de('Living there',para(d.uni.life,d.uni.s_life)+para(d.uni.resid,d.uni.s_resid))}${de('After you graduate',para(q.after,s.after))}${de('Good to know',para(q.prereqNote,s.prereq))}`;
  $('#main').innerHTML=`<article class="prog"><a class="lk" href="${ready()||peek()?'#/chances':'#/'}">${ready()?'Back to my chances':peek()?'Back to the list':'Work out my chances'}</a><h1>${esc(p.bulk?u.name:label(p))}</h1><p>${p.bulk?place(u):esc(u.name)}</p>
  <div class="sum">${ready()&&!e.none?`<div class="n"><b>${e.below?'Under 5%':txt(e)}</b><span>${e.below?'':`best guess, likely ${range(e)}`}</span></div>${lane(e)}<p>${why(p,e)}</p><p>${pub}</p>${usedMarks(C.topSix(me.courses,isUS(p)?[]:p.prereq).picked)}`:`<p class="big">${pub}</p>`}
  <div class="acts2"><a class="go" href="${window.BASE||''}${p.u}/${p.bulk?'':'#'+p.id}">See ${esc(uni(p))}</a>${mineToo(p)?'<span class="mu">On your list</span>':'<button class="lk" id="addl">Add to my list</button>'}</div></div>
  ${body}${ready()?safer(p,e):''}${de('Sources',`<ol>${used.map(k=>`<li><a href="${esc(d.src[k][0])}">${esc(d.src[k][1])}</a>, checked ${date(d.src[k][2])}</li>`).join('')}</ol>`)}</article>`;
  const al=$('#addl');if(al)al.onclick=()=>{const c=me.cal??={off:[],add:[],aid:false};c.off=c.off.filter(x=>x!==p.id);c.add.push(p.id);save();al.outerHTML='<span class="mu">Added to your list</span>'};
}
const mineToo=p=>{const c=me.cal;return !!c&&!c.off.includes(p.id)&&(c.add.includes(p.id)||me.named.includes(p.id))};
// Ontario top six: the plain best six, what the rest would need to be, and how each program picks its own six.
function sixPage(){
  const rows=()=>{const c=me.courses.filter(c=>C.isTop(c.code)).sort((a,b)=>b.mark-a.mark),have=c.map(x=>x.code);return[...c,...(c.length<6?['ENG4U','MHF4U','MCV4U'].filter(k=>!have.includes(k)).slice(0,6-c.length).map(code=>({code})):[])]};
  const four=Object.keys(COURSES).filter(C.isTop);
  function draw(focus){
    const r=rows(),t=C.topSix(me.courses,[]),used=new Set(t.picked.map(c=>c.code)),n=t.count,sum=t.picked.reduce((s,c)=>s+c.mark,0),goal=me.goal||95;
    const left=6-n,need=left>0?(6*goal-sum)/left:0,gain=6*goal-sum;
    const say=!n?'Add your marks and your average shows up here.':left>0?(need>100?`Even with 100 in the other ${left===1?'one':left}, you would finish at ${one((sum+100*left)/6)}.`:need<=50?`You are nearly there. Your other ${left===1?'mark':left+' marks'} can be anything you would pass with.`:`Your other ${left===1?'mark needs to be':`${left} marks need to average`} <b>${one(need)}</b>.`):gain<=0?'You are already there.':`You need <b>${one(gain)}</b> more points in total across these six. That is about ${one(gain/6)} on each.`;
    const mineN=named().map(o=>o.p),ont=p=>U[p.u].country==='Canada'&&['ON','Ontario'].includes(U[p.u].prov);
    let list=mineN.filter(ont);const seen=new Set(list.map(p=>p.id));
    if(list.length<8)list=[...list,...P.filter(p=>ont(p)&&p.avg&&covers(p,field())&&!seen.has(p.id)).sort((a,b)=>hard({p:b})-hard({p:a})).filter((p,i,a)=>a.findIndex(q=>q.u===p.u)===i&&!mineN.some(q=>q.u===p.u)).slice(0,8-list.length)];
    const prog=p=>{const x=C.topSix(me.courses,p.prereq),inn=x.picked.filter(c=>!used.has(c.code)),out=t.picked.filter(c=>!x.picked.some(q=>q.code===c.code)),miss=x.missing.map(m=>m.map(c=>COURSES[c]||c).join(' or '));
      const why=[inn.length?`It has to count ${inn.map(c=>`${COURSES[c.code]} (${c.mark})`).join(' and ')}, so ${out.map(c=>COURSES[c.code]).join(' and ')} ${out.length>1?'drop':'drops'} out.`:'',miss.length?`You still need ${miss.join(', and ')}.`:'',x.low.length?x.low.map(l=>`${COURSES[l.code]} is under its ${l.min} minimum.`).join(' '):''].filter(Boolean).join(' ')||(p.prereq.length?(x.count<6?'You have the courses it requires so far.':'It uses your best six as they are.'):'We don\u2019t have its course list, so this is your plain best six.');
      return`<a class="sx" href="#/p/${p.id}"><span class="nm"><b>${esc(full(p))}</b><small>${esc(why)}</small></span><span class="av">${x.count?one(x.avg):''}</span></a>`};
    $('#main').innerHTML=`<section class="calc"><div class="cl"><h1>Your top six</h1><ul class="cs">${r.map(c=>`<li class="${c.mark&&!used.has(c.code)?'off':''}"><label for="m-${c.code}">${esc(COURSES[c.code]||c.code)}<small>${c.code}${c.g11?', using your Grade 11 mark':''}${c.mark&&!used.has(c.code)?', not in your best six':''}</small></label><span><input id="m-${c.code}" data-c="${c.code}" inputmode="decimal" autocomplete="off" placeholder="mark" value="${c.mark??''}">${c.mark?`<button class="x" data-x="${c.code}" aria-label="Remove ${esc(COURSES[c.code]||c.code)}">\u00d7</button>`:'<i class="x"></i>'}</span></li>`).join('')}</ul>
    <select class="add" id="add" aria-label="Add a course"><option value="">Add a course</option>${four.filter(k=>!r.some(c=>c.code===k)).map(k=>`<option value="${k}">${esc(COURSES[k])} (${k})</option>`).join('')}</select><p class="err" role="status"></p></div>
    <div class="cr" aria-live="polite"><p class="huge">${n?one(sum/n):'\u2013'}</p><p class="of">${n>=6?'Your best six Grade 12 U and M courses':n?`Average of the ${n} mark${n>1?'s':''} so far, out of six`:'No marks yet'}</p>
    <p class="goal">To finish with ${`<input class="blank" id="goal" inputmode="decimal" aria-label="Target average" value="${goal}" style="width:2.4em">`}:<br>${say}</p></div></section>
    ${n?`<section class="ans"><h2 class="sub">Each program picks its own six</h2><p class="lead">Required courses always count, even your weak ones. The rest are filled with your best marks.</p>${list.map(prog).join('')}<p class="note">Worked out from each program\u2019s listed courses. Some programs weigh courses their own way, or adjust averages, so check with the school before you count on a decimal.</p></section>`:''}`;
    $$('[data-c]').forEach(e=>e.onchange=()=>{const v=parseFloat(e.value.replace(',','.'));if(e.value.trim()&&!(v>=1&&v<=100)){$('.err').textContent='A mark has to be between 1 and 100.';return}me.fix.marks[e.dataset.c]=e.value.trim()?v:0;const nx=e.closest('li').nextElementSibling?.querySelector('input')?.id;read(me.text);draw(nx)});
    $$('[data-x]').forEach(b=>b.onclick=()=>{me.fix.marks[b.dataset.x]=0;read(me.text);draw()});
    $('#add').onchange=e=>{const k=e.target.value,li=document.createElement('li');if(!k)return;li.innerHTML=`<label for="m-${k}">${esc(COURSES[k])}<small>${k}</small></label><span><input id="m-${k}" data-c="${k}" inputmode="decimal" autocomplete="off" placeholder="mark"><i class="x"></i></span>`;$('.cs').append(li);e.target.selectedOptions[0].remove();e.target.value='';const i=$('input',li);i.onchange=()=>{const v=parseFloat(i.value.replace(',','.'));if(!(v>=1&&v<=100)){$('.err').textContent='A mark has to be between 1 and 100.';return}me.fix.marks[k]=v;read(me.text);draw()};i.focus()};
    $('#goal').onchange=e=>{const v=parseFloat(e.target.value.replace(',','.'));if(v>=50&&v<=100){me.goal=v;save()}draw()};
    if(focus)$('#'+focus)?.focus();
  }
  draw();
}
// Every date for their schools, in order. Only fall 2027 dates exist so far, so later years are told so and nothing is shifted.
const day=d=>new Date(d+'T12:00'),detail=async u=>cache[u]??=window.UNIS?.[u]||(U[u]?.bulk?figures(u):await fetch(`data/${u}.json`).then(r=>r.json()));
// A college from the government figures, in the same shape as a hand-written file.
function figures(k){
  const u=U[k],x=u.x||{},p=P.find(q=>q.u===k),C2='2026-12-22',src={nav:[`https://nces.ed.gov/collegenavigator/?id=${x.id}`,'US Department of Education: College Navigator',C2],card:[`https://collegescorecard.ed.gov/school/?${x.id}`,'US Department of Education: College Scorecard',C2]};
  if(x.cds)src.cds=[`https://www.quadfile.org/schools/${x.cds}`,'Common Data Set, collected by Quadfile (CC BY 4.0)',C2];const a=x.src==='cds'&&x.cds?'cds':'nav';
  const after=[x.earn?`Ten years after starting, the middle student who had federal aid earned US${money(x.earn)} a year.`:'',x.grad?`${x.grad}% finish within six years.`:''].filter(Boolean).join(' ');
  return{uni:{...u,aid:x.net?{text:`American students who got federal aid paid US${money(x.net)} a year on average after grants, with housing and food.${p.pub==='public'?' That is for in-state students.':''}`,s:'card'}:null,life:`In ${u.city}, ${u.prov}, in a ${x.set||'town'}${u.size?`, with about ${u.size.toLocaleString('en-CA')} undergraduates`:''}.`,s_life:'nav'},src,dates:[],essays:null,
    programs:[{id:p.id,name:u.name,admit:p.admit,admitIn:p.ain,admitOut:p.aout,admitIntl:p.admitIntl,sat:p.sat,tests:p.tests,prereq:[],supp:{need:'optional',what:'Check the college\u2019s own site for its essay and letters.'},deadline:{},tuition:{dom:p.td,intl:p.ti},after,prereqNote:'The rate is for the whole college. Popular majors like nursing, engineering and computer science are often harder. Deadlines are on the college\u2019s own site.',s:{admit:a,admitIn:x.cds?'cds':a,admitIntl:x.cds?'cds':a,sat:'nav',tuition:'nav',after:'card',supp:[]}}]};
}
// The schools they are looking at: named ones, or the short list, plus any they add. Dates and Essays share them.
const names=()=>Object.entries(U).sort((a,b)=>a[1].name<b[1].name?-1:1),byName=v=>{const l=v.trim().toLowerCase();return l&&(Object.keys(U).find(k=>U[k].name.toLowerCase()===l||U[k].short.toLowerCase()===l)||names().find(([,u])=>u.name.toLowerCase().includes(l)&&l.length>3)?.[0])};
const finder=(attr,label,v='')=>{if(!$('#allu')||$('#allu').children.length!==Object.keys(U).length){$('#allu')?.remove();const d=document.createElement('datalist');d.id='allu';d.innerHTML=names().map(([,u])=>`<option value="${esc(u.name)}">`).join('');document.body.append(d)}return`<input class="inp" ${attr} list="allu" autocomplete="off" placeholder="${label}" aria-label="${label}" value="${esc(v)}">`};
function schools(){
  const cal=me.cal??={off:[],add:[],aid:false},pick=u=>P.filter(p=>p.u===u&&covers(p,field())).sort((a,b)=>hard({p:b})-hard({p:a}))[0]||P.find(p=>p.u===u);
  let base=named().map(o=>o.p);if(!base.length&&ready())base=shortlist(pool()).flat().map(o=>o.p);
  const own=[...base,...cal.add.map(i=>P.find(p=>p.id===i)).filter(p=>p&&!base.some(q=>q.id===p.id))],on=own.filter(p=>!cal.off.includes(p.id));
    const html=`<details class="pa sc"${on.length&&!me.scOpen?'':' open'}><summary>${on.length?`${on.length} school${on.length>1?'s':''}. Add or remove`:'Add a school'}</summary><div class="pk">${on.map(p=>`<span>${esc(full(p))}<button class="x" data-off="${p.id}" aria-label="Hide ${esc(full(p))}">\u00d7</button></span>`).join('')}${finder('id="addu"','Add a school')}</div></details>`;
  const wire=go=>{$('.sc').ontoggle=e=>{me.scOpen=e.target.open};
    $$('[data-off]').forEach(b=>b.onclick=()=>{const i=b.dataset.off;cal.add=cal.add.filter(x=>x!==i);if(base.some(p=>p.id===i))cal.off.push(i);go()});
    $('#addu').onchange=e=>{const k=byName(e.target.value),p=k&&(own.find(p=>p.u===k)||pick(k));if(!p)return;cal.off=cal.off.filter(x=>x!==p.id);if(!own.some(q=>q.id===p.id))cal.add.push(p.id);go()}};
  return{cal,on,html,wire};
}
async function datesPage(){
  const{cal,on,html,wire}=schools();
  const got=await Promise.all(on.map(async p=>({p,d:await detail(p.u).catch(()=>null)})));if(location.hash!=='#/dates')return;
  const now=new Date();now.setHours(0,0,0,0);const home=me.from!=='us',rows=[],by=new Map();
  got.forEach(({p,d})=>(d?.dates||[]).forEach(r=>{
    if(r.ids&&!r.ids.includes(p.id)||['aid','offers'].includes(r.kind)&&!cal.aid)return;
    // Rows that only apply to someone else: other provinces when they typed Ontario courses, Ontario rows for US students.
    if(home&&marks().length&&U[p.u].country==='Canada'&&/outside (of )?Ontario|out-of-province|not (living|studying) in Ontario|^international/i.test(r.who))return;
    if(!home&&/^Ontario high school/.test(r.who))return;
    const k=[p.u,r.due,r.what,r.s].join('|');if(by.has(k)){by.get(k).ps.push(p);return}
    const x={...r,ps:[p],src:d.src[r.s]};by.set(k,x);rows.push(x)}));
  rows.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0);const past=rows.filter(r=>day(r.due)<now),next=rows.filter(r=>day(r.due)>=now);
  const name=r=>r.ps.length>1?uni(r.ps[0]):full(r.ps[0]),host=r=>new URL(r.src[0]).hostname.replace(/^www\./,'');
  const extra=r=>[/^all (programs|majors|applicants)$/i.test(r.who)||r.ids?.length===1||r.ps.some(p=>r.who===p.n)?'':`For: ${r.who}.`,r.note].filter(Boolean).map(esc).join(' ');
  const item=r=>`<li><span class="dn"><b>${day(r.due).getDate()}</b><small>${day(r.due).toLocaleDateString('en-CA',{weekday:'short'}).replace('.','')}</small></span><span class="dw"><b>${esc(name(r))}</b><span>${esc(r.what)}</span>${extra(r)?`<small>${extra(r)}</small>`:''}</span><a class="lk" href="${esc(r.src[0])}" target="_blank" rel="noopener" aria-label="${esc(name(r))}, ${esc(r.what)}: open the page this date is from">${esc(host(r))}</a></li>`;
  const months=x=>{const g=new Map();x.forEach(r=>{const k=r.due.slice(0,7);g.set(k,[...(g.get(k)||[]),r])});return[...g].map(([k,v])=>`<div class="mo"><h2>${day(k+'-01').toLocaleDateString('en-CA',{month:'long'})}<small>${k.slice(0,4)}</small></h2><ul>${v.map(item).join('')}</ul></div>`).join('')};
  const none=on.filter(p=>!rows.some(r=>r.ps.includes(p)&&['apply','early'].includes(r.kind)));
  const later=entry()-2027;
  $('#main').innerHTML=`<section class="dt"><h1>Your dates</h1><p class="lead">${later>0?`These are for students starting in fall 2027. Fall ${entry()} dates aren\u2019t out yet, so use this to see how the year goes. Yours should land around the same days, ${later===1?'a year':later+' years'} later.`:'For students starting in fall 2027. Every date links to the page it came from. Check there before you rely on it.'}</p>
  ${html}
  ${past.length?`<details class="pa"><summary>${past.length} already passed this fall</summary>${months(past)}</details>`:''}${months(next)||`<p class="lead">${on.length?'Nothing left this year for these schools.':'Add a school and its dates show up here.'}</p>`}
  ${none.some(p=>!p.bulk)?`<p class="note">No application date found for ${none.filter(p=>!p.bulk).map(p=>esc(full(p))).join(', ')}. Some schools take applications until they are full.</p>`:''}${none.some(p=>p.bulk)?`<p class="note">We don\u2019t have dates yet for ${none.filter(p=>p.bulk).map(p=>esc(full(p))).join(', ')}. Check each one\u2019s own site.</p>`:''}
  ${on.length?`<p class="after"><button class="lk" id="aid">${cal.aid?'Hide':'Show'} scholarship, aid and decision dates</button></p><p class="note">Checked December 22, 2026. Where a page gives no year, we say so.</p>`:''}</section>`;
  const go=()=>{save();const y=scrollY;datesPage().then(()=>scrollTo(0,y))};wire(go);
  const a=$('#aid');if(a)a.onclick=()=>{cal.aid=!cal.aid;go()};
}
// The marks behind a number, shown right beside it with a way to fix them.
const usedMarks=cs=>byCourse()&&cs.length?`<p class="used">Using ${cs.map(c=>`${esc(c.code==='HSB4U'?/anthro/i.test(me.text)?'Anthropology':'Social science':COURSES[c.code]||c.code)} <b>${c.mark}</b>`).join(', ')}. <a class="lk" href="#/six">Fix a mark</a></p>`:'';
// Essay overlap: the same question asked by several schools is grouped, so one draft can start several answers.
const THEME={main:['Your main personal essay','The same essay goes to every Common App school. Write it once.'],uc:['University of California questions','Pick four of eight. Every UC campus gets the same answers.'],
  activity:['One activity that matters to you','Pick the activity you can say the most about.'],community:['Who you are and where you come from','People, places and groups that shaped you, and what you add to them.'],challenge:['A hard time, or a change of plan','What happened, what you did, and what you would do now.'],
  issue:['A problem you care about','An issue in the world or your community, and why it is yours.'],idea:['An idea that excites you','Something you follow because you want to, not for a mark.'],disagree:['A disagreement, or a gap you bridged','How you dealt with someone who saw it differently.'],
  field:['Why this subject','What got you into it and what you have done about it. Most of this carries over.'],goals:['What you want to do after','Your plan, even if it changes.'],school:['Why this school','This one does not carry over. Write each from scratch.'],
  quick:['Short answers about you','Little questions. Keep a list of honest answers and pull from it.'],list:['Your activity list','Make one master list with dates, hours, your role and a contact. Every form pulls from it.'],
  video:['Recorded video answers','You see most questions on the spot, so practise talking, not a script.'],timed:['Timed writing','One question, a few minutes. Practise with a clock.'],made:['Portfolio and creative work','Things you have made, with notes.'],
  interview:['Interview','A real conversation.'],audition:['Audition','Set by each department.'],casper:['Casper test','An online test of judgement. One sitting can go to more than one school.'],unknown:['Questions not posted yet','The school asks for writing but does not show the question ahead of time.']};
const REUSE=['main','uc','activity','community','challenge','issue','idea','disagree','field','goals','quick','list'];
async function essaysPage(){
  const{on,html,wire}=schools(),got=await Promise.all(on.map(async p=>({p,d:await detail(p.u).catch(()=>null)})));if(location.hash!=='#/essays')return;
  const g={},seen=new Map(),nil=[];
  got.forEach(({p,d})=>{let n=0;(d?.essays?.items||[]).forEach((x,i)=>{if(!x.k||x.ids&&!x.ids.includes(p.id))return;n++;const k=p.u+i;if(seen.has(k)){seen.get(k).ps.push(p);return}const o={x,ps:[p]};seen.set(k,o);(g[x.k]??=[]).push(o)});if(!n)nil.push(p)});
  const name=o=>o.ps.length>1||!o.x.ids?uni(o.ps[0]):full(o.ps[0]),n=k=>new Set(g[k].map(o=>o.ps[0].u)).size,keys=Object.keys(THEME).filter(k=>g[k]).sort((a,b)=>REUSE.includes(b)-REUSE.includes(a)||(REUSE.includes(a)?n(b)-n(a):0));
  const plain=t=>esc(t.replace(/\{[^}]*\}/g,'')),lim=x=>x.limit?(x.lim&&/\d/.test(x.lim)?x.lim:`${x.limit.toLocaleString('en-CA')} ${x.lim||x.unit||''}`):'';
  // Start from the longest version in words, then cut it down.
  const start=k=>{if(!REUSE.includes(k)||['main','uc','quick','list'].includes(k))return'';const w=g[k].filter(o=>o.x.unit==='words'&&o.x.limit).sort((a,b)=>b.x.limit-a.x.limit);return w.length>1&&w[0].x.limit>w[w.length-1].x.limit?` Start with the longest, ${esc(name(w[0]))} at ${w[0].x.limit} words, then cut it down for the rest.`:''};
  const sec=k=>`<div class="mo th"><h2>${THEME[k][0]}<small>${n(k)} of your schools</small></h2><div><p class="lead">${THEME[k][1]}${start(k)}</p><ul>${(['main','uc'].includes(k)?[{...g[k][0],all:g[k].map(name).join(', ')}]:g[k]).map(o=>`<li><span class="dw"><b>${esc(o.all||name(o))}</b><span>${plain(o.x.body)}</span>${o.x.options?.length?`<small>Choices: ${o.x.options.map(plain).join('; ')}</small>`:''}</span><span class="el">${lim(o.x)?`<b>${esc(lim(o.x))}</b>`:''}${o.x.req==='Required'?'':`<small>${esc(o.x.req)}</small>`}<a class="lk" href="${esc(o.x.link[0])}" target="_blank" rel="noopener">Exact wording</a></span></li>`).join('')}</ul></div></div>`;
  const share=keys.filter(k=>REUSE.includes(k)&&k!=='quick'&&n(k)>1),total=share.reduce((a,k)=>a+g[k].length,0);
  $('#main').innerHTML=`<section class="dt"><h1>Your essays</h1><p class="lead">${share.length?`<b>${share.length} draft${share.length>1?'s':''} can start ${total} of your answers.</b> Schools ask the same things in different words, so they are grouped here by what they want.`:on.length?'What your schools ask you to write, grouped by what they want.':'Add a school and what it asks you to write shows up here.'} We describe each question in our own words, for fall 2027. The link has the real one.</p>
  ${html}${keys.map(sec).join('')}${nil.some(p=>!p.bulk)?`<p class="note">Nothing to write that we found: ${nil.filter(p=>!p.bulk).map(p=>esc(full(p))).join(', ')}.</p>`:''}${nil.some(p=>p.bulk)?`<p class="note">We don\u2019t have the essay questions yet for ${nil.filter(p=>p.bulk).map(p=>esc(full(p))).join(', ')}. Check each one\u2019s own site.</p>`:''}</section>`;
  wire(()=>{save();const y=scrollY;essaysPage().then(()=>scrollTo(0,y))});
}
// Up to three programs next to each other.
async function comparePage(){
  const at=o=>{const i=me.named.findIndex(n=>n===o.p.id||n===o.p.u);return i<0?99:i},def=[...named().sort((a,b)=>at(a)-at(b)),...(named().length<3&&ready()?shortlist(pool()).flat():[])].map(o=>o.p.id);me.cmp??=[...new Set(def)].slice(0,3);
  const ps=[0,1,2].map(i=>P.find(p=>p.id===me.cmp[i])),got=await Promise.all(ps.map(async p=>p&&{p,d:await detail(p.u).catch(()=>null)}));if(location.hash!=='#/compare')return;
  const c=got.map(o=>o&&{...o,q:o.d?.programs.find(x=>x.id===o.p.id)||{},e:est(o.p).e,u:U[o.p.u]}),nm=x=>COURSES[x]||x;
  const ref=(o,k)=>{const s=[].concat(o.q.s?.[k]||[]).map(x=>o.d.src[x]).find(Boolean);return s?`<a class="ref" href="${esc(s[0])}" title="${esc(s[1])}" target="_blank" rel="noopener">i</a>`:''};
  const line=(h,f)=>{const v=c.map(o=>o?f(o)||'':'');return v.some(Boolean)?`<div class="cw"><h2>${h}</h2>${v.map((x,i)=>`<div>${c[i]?x||'<span class="mu">Not found</span>':''}</div>`).join('')}</div>`:''};
  const pickr=i=>{const p=ps[i],x=p?P.filter(q=>q.u===p.u):[];return finder(`data-s="${i}"`,'Type a school',p?U[p.u].name:'')+(x.length>1?`<select class="inp" data-i="${i}" aria-label="Program ${i+1}">${x.map(q=>`<option value="${q.id}"${q.id===p.id?' selected':''}>${esc(label(q))}</option>`).join('')}</select>`:'')};
  const need=o=>o.q.supp?.need==='none'?'Marks only':o.q.supp?esc(o.q.supp.what)+ref(o,'supp'):'';
  $('#main').innerHTML=`<section class="dt cmp"><h1>Side by side</h1><div class="cw hd"><h2>Programs</h2>${[0,1,2].map(i=>`<div>${pickr(i)}</div>`).join('')}</div>
  ${ready()?line('Your chance',o=>o.e.none?'<span class="mu">No honest estimate</span>':`<b class="bn">${txt(o.e)}</b><small>${o.e.below?'':'Likely '+range(o.e)}</small>`):''}
  ${line('Who gets in',o=>o.p.rm?`Offers people posted centre on ${o.p.rm}${ref(o,'reported')}`:o.q.avg?`${o.q.avgKind==='minimum'?'Minimum of ':o.q.avgKind==='actual'?'Averages about ':''}${o.q.avg[1]&&o.q.avg[1]!==o.q.avg[0]?o.q.avg.join(' to '):o.q.avg[0]}${ref(o,'avg')}`:o.q.admit?`${o.q.admit}% of applicants${o.p.wide?', whole university':''}${ref(o,'admit')}`:'')}
  ${ready()&&byCourse()?line('Your average there',o=>isUS(o.p)?'<span class="mu">Reads your whole transcript</span>':`${one(C.topSix(me.courses,o.p.prereq).avg)}`):''}
  ${line('Courses',o=>o.q.prereq?.length?o.q.prereq.map(r=>esc(r.any.filter(x=>x!=='EAE4U').map(nm).join(' or '))+(r.min?` (${r.min}+)`:'')).join('<br>')+ref(o,'prereq'):'')}
  ${line('What you send',need)}
  ${line('Middle SAT',o=>o.q.sat?`${o.q.sat.join(' to ')}${ref(o,'sat')}`:isUS(o.p)?'':me.from==='us'?'See its own site':'Not needed from Canada')}
  ${line('Tuition a year',o=>{const t=o.q.tuition||{},x=isUS(o.p)?(me.from==='us'?t.dom:t.intl):(me.from==='us'?t.intl:t.dom);return x?`${isUS(o.p)?'US':''}${money(x)}${isUS(o.p)&&me.from==='us'&&t.dom!==t.intl?' in-state':''}${ref(o,'tuition')}`:''})}
  ${line('First-year places',o=>o.q.seats?`${o.q.seats.toLocaleString('en-CA')}${ref(o,'seats')}`:'')}
  ${line('Apply by',o=>o.q.deadline?.due?`${date(o.q.deadline.due)}${ref(o,'deadline')}`:o.p.bulk?'On its own site':o.q.deadline?'No fixed date':'')}
  ${line('After you graduate',o=>o.q.after?esc(o.q.after)+ref(o,'after'):'')}
  <p class="note">${c.some(Boolean)?'Blank spots mean we did not find it on the school\u2019s own page. Tuition is for '+(me.from==='us'?'US':'Canadian')+' students and leaves out housing and fees.':'Pick two or three programs to see them next to each other.'}${entry()>2027?' Dates are for fall 2027.':''}</p></section>`;
  const put=(i,v)=>{const x=[0,1,2].map(i=>me.cmp[i]||'');x[i]=v;me.cmp=x;save();const y=scrollY;comparePage().then(()=>scrollTo(0,y))};
  $$('[data-i]').forEach(s=>s.onchange=()=>put(+s.dataset.i,s.value));
  $$('[data-s]').forEach(s=>{s.onfocus=()=>s.select();s.onchange=()=>{const k=byName(s.value);if(!s.value.trim())put(+s.dataset.s,'');else if(k)put(+s.dataset.s,pick(k).id)}});
}
// Their list: is it balanced, what would fill the gap, and a picture of it to share.
function listPage(){
  const{cal,on,html,wire}=schools(),all=on.map(p=>est(p)),z=o=>o.e.none?3:o.e.zone>=3?0:o.e.zone===2?1:2,g=[0,1,2,3].map(k=>all.filter(o=>z(o)===k).sort((a,b)=>b.e.at-a.e.at));
  const have=new Set(on.map(p=>p.u)),find=(k,n)=>{const s=new Set();return pool().filter(o=>!o.e.none&&!o.e.weak&&z(o)===k&&!have.has(o.p.u)).sort(rank).filter(o=>!s.has(o.p.u)&&s.add(o.p.u)).slice(0,n)};
  const num=['no','one','two','three','four','five','six','seven','eight','nine'],w=(k,s,pl)=>`${num[g[k].length]||g[k].length} ${g[k].length===1?s:pl}`,cap=t=>t[0].toUpperCase()+t.slice(1);
  const gap=g[0].length<2?0:g[1].length<2?1:g[2].length<1?2:-1,sug=gap<0?[]:find(gap,3);
  const say=!on.length?'Add a school to start your list.':gap===0?(g[0].length?'You have one school you would probably get into. Two is safer, in case one goes wrong.':'Nothing here is likely yet. Add two schools you would be happy to go to and would probably get into.'):gap===1?'You are missing a middle. Add a couple that could go either way.':gap===2?'It is a safe list. You have room for a reach or two.':'That is a balanced list. You have likely ones, some in the middle and something to aim for.';
  const L=['Likely','Could go either way','Reach','No estimate'];
  $('#main').innerHTML=`<section class="ans li"><h1>Your list</h1><p class="lead">${on.length?`<b>${cap(w(0,'likely','likely'))}, ${w(1,'in the middle','in the middle')}, ${w(2,'reach','reaches')}.</b> `:''}${say}</p>${html}
  ${sug.length?`<h2 class="grp">${['Likely ones','Ones in the middle','Reaches'][gap]} that would fit</h2><div class="sg">${sug.map(o=>`<div><a href="#/p/${o.p.id}"><b>${esc(full(o.p))}</b></a><small>${txt(o.e)}, likely ${range(o.e)}</small><button class="lk" data-add="${o.p.id}" aria-label="Add ${esc(full(o.p))}">Add to my list</button></div>`).join('')}</div>`:''}
  ${g.map((x,i)=>x.length?`<h2 class="grp">${L[i]}</h2>${x.map(row).join('')}`:'').join('')}
  ${on.length?`<div class="sh"><h2 class="sub">Share it</h2><p class="lead">A picture of your list. Your marks are never on it.</p><label><input type="checkbox" id="odds"${cal.odds?' checked':''}> Show my chances too</label><button class="go" id="mk">Make the picture</button><div id="pic"></div></div>`:''}
  <p class="note">Two likely, a few in the middle and a few reaches is a common rule of thumb, not a rule. Chances are estimates.</p></section>`;
  const go=()=>{save();const y=scrollY;listPage();scrollTo(0,y)};wire(go);
  $$('[data-add]').forEach(b=>b.onclick=()=>{const i=b.dataset.add;cal.off=cal.off.filter(x=>x!==i);if(!schools().on.some(p=>p.id===i))cal.add.push(i);go()});
  const mk=$('#mk');if(mk){mk.onclick=()=>card(g,L,cal.odds);$('#odds').onchange=e=>{cal.odds=e.target.checked;save();if($('#pic img'))card(g,L,cal.odds)}}
}
// Drawn at 1080 wide, the size phones share. Long lists get a taller picture, never smaller text.
function card(g,L,odds){
  const n=g.flat().length,k=g.filter(x=>x.length).length,W=1080,H=Math.max(1350,330+n*74+k*86+110),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const t=(s,px,py,z,col,wt=600,al='left')=>{x.font=`${wt} ${z}px Host,sans-serif`;x.letterSpacing=z>50?`${-z*.045}px`:'-.5px';x.fillStyle=col;x.textAlign=al;x.fillText(s,px,py)};
  const f=me.fields.length?FIELDS[me.fields[0]]:'university';
  x.fillStyle='#fff';x.fillRect(0,0,W,H);t('My list',76,176,116,'#15171a');t(`${f[0].toUpperCase()+f.slice(1)}, fall ${entry()}`,80,236,34,'#5c6166',400);
  let y=330;
  g.forEach((v,i)=>{if(!v.length)return;t(L[i],80,y,30,'#5c6166',400);y+=16;
    v.forEach(o=>{x.fillStyle='#0d5f3c';x.fillRect(80,y+14,12,42);let s=full(o.p);x.font='600 42px Host,sans-serif';while(x.measureText(s).width>(odds?640:880)&&s.length>8)s=s.replace(/\u2026$/,'').slice(0,-1).trimEnd()+'\u2026';t(s,116,y+50,42,'#15171a');if(odds)t(o.e.none?'No estimate':txt(o.e),W-80,y+50,42,'#0d5f3c',600,'right');y+=74});y+=70});
  t(odds?`${SITE}. Chances are estimates, not decisions.`:SITE,80,H-60,28,'#5c6166',400);
  const url=c.toDataURL('image/png');$('#pic').innerHTML=`<img src="${url}" alt="Your list as a picture, ${n} schools"><p class="note">Hold the picture on a phone, or right-click it on a computer, to save it.${window.CORE?'':` <a class="lk" download="my-list.png" href="${url}">Save it</a>`}</p>`;
}
// Every school, by name, place or how well known it is.
let q0={q:'',at:'',by:'known',n:40};
function schoolsPage(){
  const ca=[...new Set(Object.values(U).filter(u=>u.country==='Canada').map(u=>PROV[u.prov]||u.prov))].sort(),us=[...new Set(Object.values(U).filter(u=>u.country!=='Canada').map(u=>u.prov))].sort();
  $('#main').innerHTML=`<section class="dt"><h1>Schools</h1><div class="find"><input id="sq" type="search" placeholder="Name or city" aria-label="School name or city" autocomplete="off" value="${esc(q0.q)}"><select id="sat" aria-label="Where">${opt({'':'Anywhere',ca:'All of Canada',us:'All of the US'},q0.at)}<optgroup label="Canada">${ca.map(x=>`<option${x===q0.at?' selected':''}>${x}</option>`).join('')}</optgroup><optgroup label="United States">${us.map(x=>`<option${x===q0.at?' selected':''}>${x}</option>`).join('')}</optgroup></select><select id="sby" aria-label="Sort by">${opt({known:'Best known',hard:'Hardest first',easy:'Easiest first',cost:'Lowest tuition',az:'A to Z'},q0.by)}</select></div><div id="sl" aria-live="polite"></div></section>`;
  const draw=()=>{const w=q0.q.toLowerCase().trim(),X=[];
    for(const k in U){const u=U[k],pl=PROV[u.prov]||u.prov;if(q0.at==='ca'?u.country!=='Canada':q0.at==='us'?u.country==='Canada':q0.at&&pl!==q0.at)continue;if(w&&!(u.name+' '+u.short+' '+u.city+' '+(u.al||[]).join(' ')).toLowerCase().includes(w))continue;X.push(k)}
    const S=X.map(k=>{const ps=BYU[k],a=ps.filter(p=>p.avg),r=ps.find(p=>/-general$/.test(p.id)&&p.admit)||ps.find(p=>p.admit),lo=a.length?Math.min(...a.map(p=>p.avg[0])):0,hi=a.length?Math.max(...a.map(p=>p.avg[1]||p.avg[0])):0,m=a.length?a.reduce((t,p)=>t+(p.avg[1]||p.avg[0]),0)/a.length:0;
      return{k,u:U[k],r,p:ps[0],takes:U[k].country==='Canada'&&a.length?`${lo}${hi!==lo?' to '+hi:''}%${a.every(p=>p.avgKind==='minimum')?' minimum':''}`:r?.admit?`Admits ${r.admit}%`:ps[0].open?'Open admission':'Not published',h:a.length?m:r?.admit?100-r.admit:0,none:!a.length&&!r?.admit&&!ps[0].open,fee:Math.min(...ps.map(p=>p.td||1e9)),fame:known(r||ps[0])*(w&&U[k].name.toLowerCase().startsWith(w)?9:1)}});
    const F={known:(a,b)=>b.fame-a.fame||b.h-a.h,hard:(a,b)=>a.none-b.none||b.h-a.h,easy:(a,b)=>a.none-b.none||a.h-b.h,cost:(a,b)=>a.fee-b.fee,az:(a,b)=>a.u.name<b.u.name?-1:1};S.sort(F[q0.by]);
    $('#sl').innerHTML=S.length?`<div class="sr hd2" aria-hidden="true"><span class="nm">${S.length.toLocaleString('en-CA')} school${S.length>1?'s':''}</span><span>Who gets in</span><span>Tuition a year</span><span>${ready()?'You':''}</span></div>${S.slice(0,q0.n).map(o=>{const x=ready()?pick(o.k):null,e=x&&est(x).e;return`<a class="sr" href="${o.u.bulk?`#/p/${o.p.id}`:`#/s/${o.k}`}"><span class="nm"><b>${esc(o.u.name)}</b><small>${place(o.u)}</small></span><span class="st">${o.takes}</span><span>${o.fee<1e9?(o.u.country==='Canada'?'':'US')+money(o.fee):''}</span><span class="pc">${e&&!e.none?txt(e).replace('Under ','<'):''}</span></a>`}).join('')}${S.length>q0.n?`<p class="after"><button class="lk" id="more">Show more</button></p>`:''}<p class="note">Tuition is the lowest listed, in-state in the US and for Canadians in Canada.${ready()?` Your number is for ${field()?FIELDS[field()]:'a typical program'} there.`:''}</p>`:`<p class="lead">No school matches that. Try a shorter name or a city.</p>`;
    const m=$('#more');if(m)m.onclick=()=>{q0.n+=60;draw()}};
  $('#sq').oninput=e=>{q0.q=e.target.value;q0.n=40;draw()};$('#sat').onchange=e=>{q0.at=e.target.value;q0.n=40;draw()};$('#sby').onchange=e=>{q0.by=e.target.value;draw()};draw();if(innerWidth>800)$('#sq').focus();
}
// One university with several programs: pick one to see the chance, or open its page.
function schoolPage(k){
  const u=U[k];if(!u){location.hash='#/schools';return}const l=P.filter(p=>p.u===k).map(p=>est(p)).sort((a,b)=>topical(b.p)-topical(a.p)||covers(b.p,field())-covers(a.p,field())||hard(b)-hard(a));
  $('#main').innerHTML=`<section class="ans"><a class="lk" href="#/schools">All schools</a><h1 style="margin-top:20px">${esc(u.name)}</h1><p class="lead">${place(u)}${u.country==='Canada'?', '+(PROV[u.prov]||esc(u.prov)):''}</p><p class="acts2"><a class="go" href="${window.BASE||''}${k}/">Open the full page</a></p><h2 class="grp">${ready()?'Your chances by program':'Programs'}</h2>${l.map(o=>ready()?row(o).replace(/<small>.*?<\/small>/,'').replace(/<b>.*?<\/b>/,`<b>${esc(label(o.p))}</b>`):`<a class="row" href="#/p/${o.p.id}"><span class="nm"><b>${esc(label(o.p))}</b></span><span class="usual">${usual(o.p)||'No average published'}</span></a>`).join('')}${ready()?'':'<p class="note"><a class="lk" href="#/">Add your marks</a> to see your own chances here.</p>'}</section>`;
}
const PROV={ON:'Ontario',BC:'British Columbia',QC:'Quebec',AB:'Alberta',NS:'Nova Scotia',MB:'Manitoba',SK:'Saskatchewan',NB:'New Brunswick',PE:'Prince Edward Island',NL:'Newfoundland and Labrador'};let BYU={};
const byU=()=>{BYU={};for(const p of P)(BYU[p.u]??=[]).push(p)};
const NAV=[['#/chances','Chances'],['#/schools','Schools'],['#/list','My list']],SUB=[['#/list','Overview'],['#/six','Average'],['#/compare','Compare'],['#/essays','Essays'],['#/dates','Dates']];
function nav(h){const l=SUB.some(x=>x[0]===h),on=k=>k===h||(k==='#/list'&&l)||(k==='#/schools'&&/^#\/s\//.test(h));$('#nav').innerHTML=NAV.map(([k,t])=>`<a href="${k==='#/chances'&&!ready()&&!peek()?'#/':k}"${on(k)?' aria-current="page"':''}>${t}</a>`).join('');$('#sub').innerHTML=l?SUB.map(([k,t])=>`<a href="${k}"${h===k?' aria-current="page"':''}>${t}</a>`).join(''):'';$('#sub [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'})}
function route(){const h=location.hash||(window.PRESET?'#/chances':'#/');nav(h);const m=h.match(/^#\/p\/(.+)/),k=h.match(/^#\/s\/(.+)/);m?program(m[1]):k?schoolPage(k[1]):h==='#/schools'?schoolsPage():h==='#/six'?sixPage():h==='#/dates'?datesPage():h==='#/essays'?essaysPage():h==='#/list'?listPage():h==='#/compare'?comparePage():h==='#/chances'?results():ask();scrollTo(0,0)}
let BULK=Promise.resolve();
(async()=>{try{D=window.CORE||await fetch('data/core.json').then(r=>r.json())}catch{$('#main').textContent='The program data did not load. Refresh to try again.';return}
U=D.unis;P=D.programs.map(p=>({...p,supp:p.su,avgKind:p.k,prereq:p.pr||[],seats:p.se,apps:p.ap,admit:p.admit||(p.ain&&p.aout?(p.ain+p.aout)/2:undefined),country:U[p.u].country,prov:U[p.u].prov}));
for(const p of P)if(p.country==='United States'){const g=P.find(q=>q.u===p.u&&/-general$/.test(q.id));if(g&&!p.ain&&g.ain&&g.aout)Object.assign(p,{hin:g.ain,hout:g.aout,hall:g.admit});if(g&&!p.sat&&g.sat)p.sat=g.sat}
byU();if(window.USCOLLEGES){addBulk(window.USCOLLEGES);byU()}else BULK=fetch('data/us.json').then(r=>r.json()).then(B=>{addBulk(B);byU();const h=location.hash;if(me.text||Object.keys(me.fix.set).length){read(me.text);if(h==='#/chances')route();else if((!h||h==='#/')&&$('#got'))got()}else if(h==='#/chances')route();if(h==='#/schools')route()}).catch(()=>{});
addEventListener('hashchange',route);if(window.PRESET&&(!me.text||window.PRESET.was?.includes(me.text)))read(window.PRESET.text);
try{await document.fonts.load('600 40px Host')}catch{}route();addEventListener('resize',()=>$$('.say select').forEach(size))})();
