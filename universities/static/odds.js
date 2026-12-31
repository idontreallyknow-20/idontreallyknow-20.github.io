// Works out a chance on a school's own page, with the numbers typed here or already typed in the tool. Nothing is sent anywhere.
(()=>{const C=window.Chance,$=i=>document.getElementById(i);if(!C||!$('od'))return;
const P=JSON.parse($('od').textContent),KEY='topsix:v3',us=P[0].c==='United States';let me={};try{me=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const top=(me.courses||[]).filter(c=>C.isTop(c.code)),a=$('oa'),s=$('os'),h=$('oh'),o=$('op');
a.value=me.from==='us'?me.gpa??'':top.length>=6?Math.round(C.topSix(me.courses,[]).avg*10)/10:me.avg??'';if(s)s.value=me.sat??'';if(h)h.checked=me.st===P[0].pv;
const at=P.findIndex(p=>'#'+p.id===location.hash),f=(me.fields||[])[0];if(o)o.value=at>=0?at:Math.max(0,P.findIndex(p=>f&&(p.f===f||p.fs?.includes(f))));
function draw(){
  const p=P[o?+o.value:0],v=parseFloat(a.value.replace(',','.')),gpa=v>=1&&v<=4.0,ok=gpa||v>=40&&v<=100,b=$('on');
  if(!ok){b.innerHTML=`<p>${v>4&&v<=5?'That looks weighted. Use your unweighted GPA, out of 4.':`Type your ${us?'GPA or average':'average'} to see your chances here.`}</p>`;return}
  const st=h?(h.checked?p.pv:'another state'):null,x={...p,supp:p.su,avgKind:p.k,prereq:p.pr||[],seats:p.se,apps:p.ap,admit:p.admit||(p.ain&&p.aout?(p.ain+p.aout)/2:undefined),au:p.au||p.open,country:p.c,prov:p.pv,sys:'on'};
  const e=C.estimate(x,{mode:'quick',avg:gpa?C.gpaToPct(v):v,gpa:gpa&&us?v:null,sat:s&&+s.value>=400&&+s.value<=1600?+s.value:null,st:gpa?st:null,res:us&&gpa?'us':'intl',entry:+me.entry||2027,courses:[]});
  b.innerHTML=e.none?'<p>This one does not publish enough for an honest estimate.</p>':`<div class="n"><b>${e.below?'Under 5%':e.best+'%'}</b><span>${e.below?'':`best guess, likely ${e.lo} to ${e.hi}%`}</span></div><span class="lane" style="--a:${e.below?0:e.lo};--b:${e.below?5:e.hi};--m:${e.best}"><i></i>${e.below?'':'<u></u>'}</span><p class="small">An estimate from published numbers, not a decision.${p.wide||/-general$/.test(p.id)?' It is for the whole school. Popular majors are often harder.':''}</p>`;
}
[a,s,h,o].forEach(x=>x&&x.addEventListener('input',draw));draw()})();
