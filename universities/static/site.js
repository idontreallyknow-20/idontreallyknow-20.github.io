// Local time on campus, and the current section in the page menu.
const clocks=[...document.querySelectorAll('time[data-tz]')];
const tick=()=>clocks.forEach(c=>{c.textContent=new Intl.DateTimeFormat('en-CA',{timeZone:c.dataset.tz,weekday:'long',hour:'numeric',minute:'2-digit'}).format(new Date())+' on campus'});
tick();setInterval(tick,15000);
const links=[...document.querySelectorAll('.tabs a')],secs=links.map(a=>document.querySelector(a.getAttribute('href')));
let cur;
const mark=()=>{let k=-1;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<140)k=i});if(innerHeight+scrollY>=document.body.scrollHeight-4)k=secs.length-1;
if(k===cur)return;cur=k;links.forEach((a,i)=>i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
if(k>=0)links[k].parentNode.scrollTo({left:links[k].offsetLeft-20})};
if(links.length){addEventListener('scroll',mark,{passive:true});mark()}

// A link to one program opens it.
const openIt=()=>{const d=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(d&&d.tagName==='DETAILS'){d.open=true;d.scrollIntoView()}};openIt();addEventListener('hashchange',openIt);
