// The estimate, in one place. Everything here is explained in plain words on the "How it works" view.
// Works in the browser (window.Chance) and in Node (tests).
(function(g){
const logistic=x=>1/(1+Math.exp(-x)), logit=p=>Math.log(p/(1-p)), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const isTop=c=>/^[A-Z]{3}4[UM]/.test(c);
// Best six 4U/4M marks for one program: required courses first, then the highest marks left.
function topSix(courses,prereq){
  const have=courses.filter(c=>isTop(c.code)&&c.mark>0).map(c=>({...c,used:false})).sort((a,b)=>b.mark-a.mark);
  const picked=[],missing=[],low=[];
  // Groups with fewer choices claim their course first, so ENG4U is never lost to an "any of" row.
  [...(prereq||[])].sort((a,b)=>a.any.length-b.any.length).forEach(r=>{
    const c=have.find(h=>!h.used&&r.any.includes(h.code));
    if(!c){missing.push(r.any);return}
    c.used=true;c.need=true;picked.push(c);if(r.min&&c.mark<r.min)low.push({code:c.code,min:r.min,mark:c.mark});
  });
  for(const c of have){if(picked.length>=6)break;if(!c.used){c.used=true;picked.push(c)}}
  const avg=picked.length?picked.reduce((s,c)=>s+c.mark,0)/picked.length:null;
  return{avg,picked,missing,low,count:picked.length};
}
// Programs that read a form, video or portfolio turn away strong marks and take weaker ones, so their range is lower and wider.
// Nobody publishes how much an activity is worth, so activities never move the number. The page says so.
// Grade inflation in Ontario. A published average describes a class that already got in, so it is moved forward to the reader's year.
// DRIFT is points a year, 2016 to 2025, from TMU's average by faculty (Progress Indicators, Jan 2026) and U of T Engineering's (93.1 to 95.7).
// Math and computing have no published mean, so they borrow engineering's pace. OWN beats DRIFT: Queen's was 90.6 in 2021 and 90.5 in 2025.
const DRIFT={engineering:.3,architecture:.3,'computer-science':.3,'physical-science-math':.3,'life-science':.35,health:.3,nursing:.3,kinesiology:.3,education:.15,business:.15,'social-science':.1,'law-policy':.1,'environment-agriculture':.1,'arts-humanities':.05,'fine-arts-design':.05},OWN={queens:0};
// How far that straight line missed TMU's real average one, two and three years out, leaving out the 2020 to 2022 spike.
const MISS=[0,.55,.75,.9];
// New Ontario rule from September 2026: Grade 11 and 12 marks are 65 term, 25 final, 10 attendance, not 70 and 30.
// A 92 student who shows up gains about half a point to one point. No class admitted under it exists yet, so this part is a guess.
const RULE={up:.5,miss:.4};
function trend(p,entry){
  if(!p.avg||!p.by||!entry)return null;
  if(p.cm&&(p.avgKind==='minimum'||p.c1))p={...p,by:2024,ud:0};
  else if(p.rm)p={...p,by:2025,ud:0};
  const n=Math.max(0,entry-p.by),rate=OWN[p.u]??DRIFT[p.f]??.2,rule=entry>=2027&&p.by<2027;
  const up=n*rate+(rule?RULE.up:0),miss=Math.hypot(MISS[Math.min(n,3)]+Math.max(0,n-3)*.2,rule?RULE.miss:0,p.ud?.6:0);
  return{n,rate,rule,up,miss,from:p.by,undated:!!p.ud,own:p.u in OWN};
}
// Low, best guess, high: how much a form, video or portfolio takes off the chance that marks alone would give. Engineering is measured, at
// Waterloo, which reads a form for everyone. Nobody publishes it for business, health or arts, so those stay a cautious guess.
const SUPP={required:[.5,.75,.92],engineering:[.7,.9,1],optional:[.88,.96,1],none:[.95,.99,1]};
// Where the bar is already near the top of the scale, marks can't separate applicants and the form decides more. Waterloo Engineering shows it:
// at 95 and up, 93% got into its easier programs, 65% into the middle ones and 30% into Software and Biomedical.
const TOPBAR=[.4,.6,.85],supp=(p,mid)=>{if(p.supp!=='required')return SUPP[p.supp||'none'];const f=SUPP[p.f==='engineering'?'engineering':'required'],w=clamp((mid-92.5)/3,0,1);return f.map((x,i)=>x+(TOPBAR[i]-x)*w)};
// How much one point of average matters: the odds in seven Waterloo Engineering curves rise by a factor of e every 2.3 to 2.9 points.
const STEP=2.6;
// Waterloo Engineering publishes the share of applicants who got an offer, by average. These are the averages of the 2022 and 2023 tables, for
// 85 to 89, 90 to 94 and 95 and up. Fall 2019 and 2021 sit up to 4 points of average easier, so the range stays wide.
const TIER={a:[[87.5,.02],[92.5,.09],[97,.30]],b:[[87.5,.02],[92.5,.215],[97,.645]],c:[[87.5,.305],[92.5,.695],[97,.925]]};
const OWNTABLE={'software-eng':'a','biomedical-eng':'a','computer-eng':'b','electrical-eng':'b','mechanical-eng':'b','mechatronics-eng':'b','systems-design-eng':'b','architectural-eng':'c','chemical-eng':'c','civil-eng':'c','environmental-eng':'c','geological-eng':'c','management-eng':'c','nanotechnology-eng':'c'};
const tierOf=p=>p.id&&p.id.startsWith('waterloo-')?TIER[OWNTABLE[p.id.slice(9)]]:null;
// Under the lowest published band the odds fall at the usual pace.
function ownTable(t,avg){if(avg<t[0][0])return logistic(logit(t[0][1])-(t[0][0]-avg)/STEP);const y=t.map(([x,v])=>[x,logit(v)]),i=avg<y[1][0]?0:1,[x0,a]=y[i],[x1,b]=y[i+1];return logistic(a+(b-a)*(avg-x0)/(x1-x0))}
// Where the even-odds mark sits, from the official average of the class that enrolled (cm) and its spread (cs), fall 2024, Ontario high schools.
// With marks alone it is about one spread below the class average. Where files are read it is closer: 2.4 points at Waterloo Engineering, 2019 to 2023.
const officialMark=(cm,cs,need)=>cm-(need==='required'?.75:1)*cs;
function byAverage(p,avg,entry,short){
  const own=tierOf(p);
  if(own){
    const T=trend({...p,avg:p.avg||[0],by:2023,ud:0},entry)||{up:0,miss:0},x=avg-T.up,u=Math.hypot(1.8,T.miss,short?short*1.2/Math.sqrt(short)/2:0);
    return{lo:ownTable(own,x-u),best:ownTable(own,x),hi:ownTable(own,x+u),why:short>=3?'marks':'bar',own:true};
  }
  if(!p.avg)return null;
  const T=trend(p,entry)||{up:0,miss:0};
  const[lo,hi]=p.avg;let mid,u;
  // Averages students posted with their offers say more than a published guide that sits well under the real class.
  // Posters run about a point high, and the middle offer sits about a point above the even-odds mark.
  if(p.rm&&!p.c1){mid=p.rm-2;u=p.rn>=200?1.3:1.8}
  else if(p.avgKind==='minimum'){mid=lo+7;u=6}
  else if(p.avgKind==='actual'){mid=(hi?(lo+hi)/2:lo)-2;u=2}
  else if(p.avgKind==='competitive'){mid=(hi??lo+3)+.5;u=2.5}
  else{mid=(lo+(hi??lo+3))/2;u=1.5+((hi??lo+3)-lo)/4}
  // The official class average, where we have it. A posted minimum says little, so there the official
  // number takes over, unless the minimum is so high that this program is clearly harder than its field. For ranges, "fx" moves
  // every program in a field together (see formula/official.py), so Software Engineering stays harder than Civil.
  if(p.cm&&(p.avgKind==='minimum'||p.c1)){mid=Math.max(officialMark(p.cm,p.cs,p.supp),p.avgKind==='minimum'?lo+(p.supp==='required'?4:2):0);u=p.c1?2:4}
  else if(p.fx&&!p.rm)mid+=p.fx;
  // Move the bar by the trend, and widen the range by how unsure that trend is and by any top six marks not typed yet.
  mid+=T.up;const gap=short?short*1.2/Math.sqrt(short)/2:0;u=Math.hypot(u,T.miss,gap);
  if(avg<lo+T.up-(p.avgKind==='minimum'?0:6)&&p.avgKind!=='actual'&&!p.c1)return{lo:0,best:.02,hi:.05,below:true};
  const f=supp(p,mid-T.up),at=(m,k)=>logistic((avg-m)/STEP)*k,best=at(mid,f[1]);
  // The bar and the readers are separate unknowns, so their effects combine as a likely range, not worst case on worst case.
  const d=[best-at(mid+u,f[1]),best-at(mid,f[0]),at(mid-u,f[1])-best,at(mid,f[2])-best];
  let a=best-Math.hypot(d[0],d[1]),b=Math.min(1,best+Math.hypot(d[2],d[3])),c=best;
  // Where applications and places are published, nobody's estimate may run far past the real offer rate.
  if(p.seats&&p.apps&&!p.rm){const cap=clamp(2*p.seats/p.apps*1.8,.03,.95);if(b>cap){b=cap;c=Math.min(c,cap*.65);a=Math.min(a,cap*.4)}}
  return{lo:a,best:c,hi:b,why:short>=3?'marks':p.avgKind==='minimum'&&!p.rm&&!p.cm?'min':Math.max(d[1],d[3])>=Math.max(d[0],d[2])*.8?'supp':'bar'};
}
// United States. A school's admit rate is an average over everyone who applied, so the estimate is built to average back to it.
// Applicants are a bell curve in academics. Odds climb along it, and more slowly above the middle, where schools choose among strong students on
// other things. How steeply depends on the admit rate. SLOPE is fitted to real results at twelve schools: Harvard and UNC (court records) and the
// nine University of California campuses (fall 2025), from 6% to 95% admitted. See formula/README.md for how it does on schools it has not seen.
const SLOPE=[1.856,2.288,.433,.467],HARV={b:1.89,k:.33};
const X=Array.from({length:49},(_,i)=>-3.6+i*.15),W=X.map(x=>Math.exp(-x*x/2)),SUM=W.reduce((a,b)=>a+b),memo={};
const bend=(x,k)=>x<0?x:k*x;
function bar(r,priv){
  const key=Math.round(r*1000)+(priv?'p':'');if(memo[key])return memo[key];
  let b=SLOPE[0]+SLOPE[1]*Math.min(r,.5),k=Math.min(1,SLOPE[2]+SLOPE[3]*r);
  // Harvard is the only private school with a full table. Very selective private schools follow it, fading out by a 35% admit rate.
  const w=priv?clamp((.35-r)/.27,0,1):0;b=b*(1-w)+HARV.b*w;k=k*(1-w)+HARV.k*w;
  let lo=-25,hi=25;for(let i=0;i<46;i++){const a=(lo+hi)/2;X.reduce((t,x,n)=>t+W[n]*logistic(a+b*bend(x,k)),0)/SUM<r?lo=a:hi=a}
  const a=(lo+hi)/2;let t=0,m=0,v=0;X.forEach((x,n)=>{const p=W[n]*logistic(a+b*bend(x,k));t+=p;m+=p*x;v+=p*x*x});m/=t;
  return memo[key]={a,b,k,m,s:Math.sqrt(v/t-m*m),at:x=>logistic(a+b*bend(x,k))};
}
// The class's middle SAT and GPA where a school doesn't publish them: lines through 849, 382 and 295 American colleges.
const rl=p=>logit(clamp((p.admit||60)/100,.02,.985));
const midSat=p=>p.sat?(p.sat[0]+p.sat[1])/2:clamp(1238-58.3*rl(p),1000,1530);
// gm is our stand-in for three California campuses that only publish a weighted GPA: the figure San Diego publishes.
const midGpa=p=>p.gm&&!p.gpa?p.gm:p.gpa?(p.gpa.length>1?(p.gpa[0]+p.gpa[1])/2:+p.gpa):clamp(p.sat?3.515+(midSat(p)-1100)*.000913:3.674-.0812*rl(p),2.9,3.93);
// How spread out grades are in one class, from 191 colleges that publish the breakdown.
const sdGpa=m=>.156+.537*(4-m);
const NODES=[-1.8,-1.2,-.6,0,.6,1.2,1.8],NW=NODES.map(x=>Math.exp(-x*x/2)),NS=NW.reduce((a,b)=>a+b);
// Percent marks on the 4.0 scale, for students outside the US. Readers judge marks in the context of the school, so this is rough.
const PG=[[50,1],[60,2],[70,2.8],[80,3.4],[85,3.65],[90,3.85],[95,3.97],[100,4]];
const pctToGpa=x=>{for(let i=1;i<PG.length;i++)if(x<=PG[i][0]){const[a,b]=PG[i-1],[c,d]=PG[i];return b+(d-b)*Math.max(0,x-a)/(c-a)}return 4};
function byAdmitRate(p,me,intl){
  const st=!intl&&me.st&&p.prov,home=st&&p.prov===me.st,r=(intl&&p.admitIntl)||p.admit;if(!r)return null;
  // Public universities admit their own state at a different rate. Where only the whole school publishes it, its programs shift by the same amount.
  const L=x=>logit(clamp(x/100,.005,.985)),I=p.ain||p.hin,O=p.aout||p.hout,all=p.ain?p.admit:p.hall;let two=0,shift=0;
  if(!intl&&I&&O){if(st)shift=L(home?I:O)-L(all||p.admit);else two=[L(Math.min(I,O))-L(all||p.admit),L(Math.max(I,O))-L(all||p.admit)]}
  // The class a student is placed against is the whole school's, and the bar is the one for where they apply from.
  const priv=p.pub==='private'||PRIV.has(p.u),whole=bar(clamp(p.admit/100,.01,.985),priv),mine=x=>bar(clamp(logistic(L(r)+x),.01,.985),priv);
  const gpa=me.gpa||(me.avg?pctToGpa(me.avg):null),mg=midGpa(p),zg=gpa?clamp((gpa-mg)/sdGpa(mg),-5,1.2):null,blind=p.tests==='not used'||BLIND.has(p.u);
  const zs=p.sat&&me.sat&&!blind?clamp((me.sat-midSat(p))/Math.max(35,(p.sat[1]-p.sat[0])/1.35),-5,1.5):null;
  if(zg==null&&zs==null)return null;
  // Grades and scores tell much of the same story, so together they count .7 and .55, not two full bonuses. In California's 2018 results grades
  // moved the odds about three times as much as the SAT did. Other schools lean on scores more, so this sits between.
  // The odds are averaged over what we can't see (HIDE): how hard the courses were, and the other half of the picture when only one number was given.
  const one=zg==null||zs==null,z=one?.8*(zs??zg):.7*zg+.55*zs,HIDE=one?(blind?.5:.8):.5,odds=B=>NODES.reduce((t,n,i)=>t+NW[i]*B.at(whole.m+whole.s*(z+HIDE*n)),0)/NS;
  const S=B=>logit(clamp(odds(B),.002,.995)),B=mine(shift),s0=S(B);
  // A program with no rate of its own starts from its university's. Where we have both, the program sits lower: by about 0.7 on this scale for
  // business, computing and engineering (Illinois, Michigan, Purdue, Berkeley, UCLA, Cornell), and far lower for nursing at UCLA.
  const wide=p.wide?(p.f==='nursing'?1.4:.7):0,s=s0-wide-(priv&&r<25?.12:0);
  // Two unknowns: everything a file holds besides marks, and how this school reads a GPA. The second matters more where marks decide more.
  const spread=Math.hypot(.5,.3*B.b*whole.s)+(one&&!blind?.25:0);
  return{best:logistic(s),why:p.wide?'wide':two?'state':'us',lo:logistic(s-spread-wide*.6+(two?S(mine(two[0]))-s0:0)),hi:logistic(s+spread+wide*.6+(two?S(mine(two[1]))-s0:0)),home:st&&I&&O?(home?'in':'out'):null};
}
// Private universities among the hand-made pages, and schools that do not read scores at all. The bulk US list carries both facts itself.
const PRIV=new Set('boston-university columbia cornell harvard mit northeastern nyu princeton stanford upenn usc yale'.split(' ')),BLIND=new Set(['berkeley','ucla']);
// One rate for a whole Canadian university, used only where no average is published.
function canadaRate(p,avg){
  if(!p.admit)return null;const s=logit(clamp(p.admit/100,.01,.95))+.4*clamp((avg-94)/3,-3,1)-(avg<85?(85-avg)*.25:0)-(p.wide?.25:0);
  return{best:logistic(s),lo:logistic(s-1-(p.wide?.25:0)),hi:logistic(s+1),why:'us'};
}
// Schools that say everyone with the average and the courses is normally admitted. Close to the line is less safe, because final marks can slip.
function auto(p,avg){
  const lo=p.avg?p.avg[0]:60,d=avg-lo;
  return d<0?{lo:0,best:.02,hi:.05,below:true,why:'auto'}:d<3?{lo:.65,best:.8,hi:.92,why:'auto'}:{lo:.8,best:.9,hi:.95,why:'auto'};
}
function estimate(p,me){
  let six=null,avg=me.avg;
  if(me.mode==='courses'&&p.sys==='on'){six=topSix(me.courses,p.prereq);avg=six.avg}
  else if(me.mode==='courses')avg=topSix(me.courses,[]).avg;
  // A published average for this program says more than a whole-school admit rate.
  let e=p.au&&avg?auto(p,avg):p.admit&&!p.avg&&!tierOf(p)?(p.country==='Canada'?(avg?canadaRate(p,avg):null):byAdmitRate(p,{...me,avg},me.res!=='us')):avg?byAverage(p,avg,me.entry,six?6-six.count:0):null;
  if(!e)return{none:true,six,avg};
  const r5=x=>x<.1?Math.round(x*100):Math.round(x*20)*5;
  let lo=clamp(r5(e.lo),1,80),hi=clamp(r5(e.hi),2,95);if(hi<=lo)hi=lo+(lo<10?2:5);
  const best=clamp(r5(e.best),lo,Math.min(hi,90));
  const mid=best,at=clamp(e.best*100,1.5,96);
  return{lo,hi,best,why:e.why,home:e.home,mid,at,zone:zone(mid),avg,six,below:e.below,weak:(p.avgKind==='minimum'&&!p.admit&&!p.cm&&!p.au)||!!p.wide,own:!!e.own};
}
const zone=m=>m<12?0:m<35?1:m<65?2:3;
const ZONES=['Long shot','Reach','Target','Likely'];
// 4.0 scale to percent. There is no official table, so this is a straight line between common equivalents.
const gpaToPct=g=>g>=3?83+(g-3)*12:g>=2?73+(g-2)*10:Math.max(50,60+(g-1)*13);
g.Chance={bar,byAdmitRate,byAverage,officialMark,midSat,sdGpa,pctToGpa,midGpa,trend,topSix,estimate,zone,ZONES,gpaToPct,isTop};
if(typeof module!=='undefined')module.exports=g.Chance;
})(typeof window!=='undefined'?window:globalThis);
