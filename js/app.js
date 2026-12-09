// ============================================================
// app.js: screens, logic and button handlers
// plan.js = the program (data) · storage.js = saving/loading
// ============================================================
import {EQ,EQ_DEF,MUS,X,DAYS,RUN,DN} from './plan.js';
import {loadState,saveState,migrate,normalize,downloadBackup,hasFiles,writeDocFile,autoFileBackup,SCHEMA} from './storage.js';
import {markChanged,syncNow,fetchBackup,status as syncStatus,onStatusChange,autoRetry,isNative} from './sync.js';
const APP_VERSION='1.1.1';

/* ---------- utils & state ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const monOf=s=>{const d=pd(s);return addD(s,-((d.getDay()+6)%7))};
const fdate=s=>pd(s).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
const mmss=sec=>{sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+pad(sec%60)};
const TODAY=()=>ymd(new Date());
const DEF_SET={name:'Sreenath',height:175,weight:81,start:'2026-12-07',eq:{...EQ_DEF},sound:true,style:'pyramid',anchor:{d:'2026-12-08',w:1},goal:75,rate:0.5,wstart:'2026-12-09',sheetUrl:'',sheetSecret:''};
let S=loadState(DEF_SET,EQ_DEF);
// Every change: save on the phone, back up to a file (Android app), and queue a sync to the Google Sheet.
function save(){saveState(S);autoFileBackup(S);markChanged(S)}

/* ---------- weight goal ---------- */
function trendW(){const ws=Object.entries(S.weights).sort();if(!ws.length)return +S.settings.weight;const lastD=ws[ws.length-1][0],rec=ws.filter(([d])=>d>addD(lastD,-7)).map(x=>+x[1]);return rec.reduce((a,b)=>a+b,0)/rec.length}
function goalInfo(){const g=+S.settings.goal,st=+S.settings.weight,rate=+S.settings.rate||.5,tw=trendW(),left=Math.max(0,tw-g),wks=left/rate;
  const eta=addD(TODAY(),Math.ceil(wks*7)),weeksIn=(pd(TODAY())-pd(S.settings.wstart||TODAY()))/(7*864e5),expect=Math.max(g,st-rate*Math.max(0,weeksIn));
  return{g,st,rate,tw,left,eta,expect,pct:st>g?Math.min(100,Math.max(0,(st-tw)/(st-g)*100)):100}}
/* ---------- training logic ---------- */
const weekNo=d=>Math.max(1,Math.floor((pd(d)-pd(S.settings.start))/(7*864e5))+1);
const isDeload=d=>weekNo(d)%6===0;
const has=id=>X[id][1].every(e=>S.settings.eq[e]);
const pick=sl=>sl[0].find(has)||sl[0].find(i=>!X[i][1].length)||sl[0][0];
const nSets=(sl,d)=>isDeload(d)?Math.max(2,Math.ceil(sl[1]*.6)):sl[1];
const estMin=day=>Math.round(DAYS[day].sl.reduce((a,s)=>a+nSets(s,TODAY())*(s[4]+45)/60,0)+15);
const unitTxt=sl=>sl[5]==='s'?' s':sl[5]==='side'?' s/side':sl[5]==='leg'?' /leg':'';
const e1=(kg,r)=>kg>0&&r>0?kg*(1+Math.min(r,12)/30):0;
function hist(id,before){const out=[];for(const d of Object.keys(S.sessions).sort().reverse()){if(before&&d>=before)continue;const e=(S.sessions[d].ex||[]).find(x=>x.id===id);if(e){const ds=e.sets.map((s,j)=>({...s,j})).filter(s=>s.d);if(ds.length)out.push({d,sets:ds})}}return out}
function bestE1(id,before){let b=0;for(const h of hist(id,before))for(const s of h.sets)b=Math.max(b,e1(+s.kg,+s.r));return b}
const isSec=sl=>sl[5]==='s'||sl[5]==='side';
const pyr=sl=>S.settings.style==='pyramid'&&!isSec(sl);
const tgt=(sl,j)=>(sl[3]>=15?[15,12,10,8,8]:[12,10,8,6,6])[Math.min(j,4)];
const nextOf=w=>w%5+1;
function lastW(before){for(const d of Object.keys(S.sessions).sort().reverse()){if(d<before&&doneSets(S.sessions[d]))return{d,w:S.sessions[d].day}}const a=S.settings.anchor;return a&&a.d<before?a:null}
function defaultW(t){const s=S.sessions[t];if(s&&doneSets(s))return s.day;const l=lastW(t);return l?nextOf(l.w):1}
function suggest(id,sl,d){
  if(pyr(sl)){const h=hist(id,d)[0],inc=X[id][3],dl=isDeload(d),n=sl[1];
    if(!h)return{kgs:[],msg:'Pyramid: set 1 is a weight you can do '+tgt(sl,0)+' times with 2–3 left (a real set, not a warm-up). Add weight each set so reps drop '+[0,1,2,3].slice(0,n).map(j=>tgt(sl,j)).join(' → ')+'. The last set should be a fight.'};
    const L='Last ('+fdate(h.d)+'): '+h.sets.map(s=>(s.kg?s.kg+'×':'')+s.r).join(', ')+'. ';
    const kgs=[];let ups=0,prev='';for(let j=0;j<Math.max(n,6);j++){const ls=h.sets.find(s=>s.j===j);if(!ls){kgs.push(prev);continue}let k=+ls.kg||0;if(!dl&&inc&&+ls.r>=tgt(sl,j)){k=+(k+inc).toFixed(2);ups++}kgs.push(k||'');prev=k||''}
    const lastSet=h.sets[h.sets.length-1];
    let m=dl?'Deload week: same weights, fewer sets, stop 3 reps short.':ups?ups+' set'+(ups>1?'s':'')+' hit the target, so '+(ups>1?'they go':'it goes')+' up '+inc+' kg (already filled in).':'Same weights; chase the target reps on each set.';
    if(!dl&&lastSet&&+lastSet.r<5)m+=' Last set fell under 5 reps, so take 2.5 kg off it.';
    return{kgs,msg:L+m}}

  const h=hist(id,d)[0],inc=X[id][3],lo=sl[2],hi=sl[3],dl=isDeload(d);
  if(!h)return{kg:'',msg:sl[5]==='s'||sl[5]==='side'?'Hold with good form; aim for '+lo+'–'+hi+' s.':'First time: pick a weight you can lift for '+hi+' clean reps with 2 left in the tank.'};
  const top=Math.max(...h.sets.map(s=>+s.kg||0)),last=h.sets.map(s=>(s.kg?s.kg+'×':'')+s.r).join(', ');
  const L='Last ('+fdate(h.d)+'): '+last+'. ';
  if(dl)return{kg:top||'',msg:L+'Deload week: same weight, fewer sets, stop 3 reps short.'};
  const atTop=h.sets.filter(s=>+s.r>=hi).length>=Math.min(h.sets.length,sl[1])&&h.sets.length>=sl[1];
  if(atTop)return inc?{kg:+(top+inc).toFixed(2),msg:L+'You hit '+hi+' on every set, so go up to '+(+(top+inc).toFixed(2))+' kg.'}:{kg:top||'',msg:L+'Top of the range on every set: add load (backpack/plate) or slow the lowering to 3 s.'};
  if(h.sets.some(s=>+s.r<lo))return{kg:top||'',msg:L+'Stay at '+(top||'body')+(top?' kg':'weight')+' until every set reaches '+lo+'.'};
  return{kg:top||'',msg:L+'Same weight, beat last time by 1 rep on at least one set.'};
}

function draft(day,d){return{day,ex:DAYS[day].sl.map(sl=>({id:pick(sl),note:'',sets:Array.from({length:nSets(sl,d)},()=>({kg:'',r:'',d:0}))}))}}
const doneSets=s=>(s.ex||[]).reduce((a,e)=>a+e.sets.filter(x=>x.d).length,0);
function weekVolume(mon){const v={};for(const m in MUS)v[m]=0;for(let i=0;i<7;i++){const s=S.sessions[addD(mon,i)];if(!s)continue;for(const e of s.ex){const n=e.sets.filter(x=>x.d).length;for(const [m,w] of Object.entries(X[e.id][2]))v[m]+=n*w}}return v}

/* ---------- rest timer ---------- */
let rest=null,ac=null;
function startRest(sec){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume()}catch(e){}rest={end:Date.now()+sec*1000,total:sec,beeped:false};$('#rest').classList.add('on')}
function beep(){if(!S.settings.sound)return;try{for(const t of [0,.25,.5]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t+.2);o.connect(g).connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.2)}}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
setInterval(()=>{
  if(rest){const left=(rest.end-Date.now())/1000;$('#rt').textContent=left>0?mmss(left):'Go!';$('#rbar').style.width=Math.max(0,100*left/rest.total)+'%';if(left<=0&&!rest.beeped){rest.beeped=true;beep()}if(left<-4){rest=null;$('#rest').classList.remove('on')}}
  const c=$('#clock'),s=S.sessions[TODAY()];if(c&&s&&s.start&&!s.end)c.textContent=mmss((Date.now()-s.start)/1000);
},250);

/* ---------- views ---------- */
let view='today',sel=null,liftSel=null,delArm=null;
function header(){
  const t=TODAY(),mon=monOf(t),wk=weekNo(t),tdw=new Date().getDay();
  $('#hname').textContent=S.settings.name||'Hero';
  $('#hweek').textContent='Week '+wk+(isDeload(t)?' · deload':' · '+(((wk-1)%6)+1)+'/6');
  {const gi=goalInfo();$('#hsub').textContent=fdate(t)+' · '+(gi.left>0?gi.left.toFixed(1)+' kg to '+gi.g:'goal '+gi.g+' kg reached')}
  const todayW=sel&&sel.kind==='gym'?sel.w:defaultW(t);let cur=(tdw===0||tdw===6)?(lastW(t)||{w:5}).w:null;
  $('#week').innerHTML=[1,2,3,4,5,6,0].map((dw,i)=>{const d=addD(mon,i),run=dw===6||dw===0;let lab,w='',done;
    if(run){lab='Run';done=!!S.runs[d]}
    else if(S.skips[d]&&!(S.sessions[d]&&doneSets(S.sessions[d]))){lab='Paused';done=false;if(d===t)cur=(lastW(t)||{w:5}).w}
    else if(d<t){const s=S.sessions[d];done=!!(s&&doneSets(s));const an=S.settings.anchor;lab=done?DAYS[s.day].t:an&&an.d===d?DAYS[an.w].t:'Rest';if(an&&an.d===d)done=true}
    else if(d===t){w=todayW;cur=w;lab=DAYS[w].t;done=!!(S.sessions[d]&&doneSets(S.sessions[d]))}
    else{cur=cur?nextOf(cur):1;w=cur;lab=DAYS[w].t;done=false}
    const isSel=view==='today'&&((d===t&&(!sel||sel.kind==='gym'||(sel.kind==='run'&&run)))||(sel&&sel.kind==='preview'&&sel.d===d)||(sel&&sel.kind==='run'&&run&&sel.d===d));
    return `<button class="plate${run?' run':''}${done?' done':''}${d===t?' today':''}${d<t?' past':''}${isSel?' sel':''}" data-act="day" data-d="${d}" data-w="${w}" data-run="${run?1:''}" aria-label="${DN[dw]} ${esc(lab)}"><b>${DN[dw]}</b><small>${esc(lab)}</small></button>`}).join('');
}
function todayV(){
  const t=TODAY(),tdw=new Date().getDay(),wkend=tdw===0||tdw===6;
  if(sel&&sel.kind==='preview')return `<div class="banner">Coming up on ${fdate(sel.d)}. Tap today's circle to get back.</div>`+planCard(sel.w);
  if((sel&&sel.kind==='run')||(!sel&&wkend))return runV(wkend?tdw:6);
  if(S.skips[t]&&!(S.sessions[t]&&doneSets(S.sessions[t]))&&!(sel&&sel.kind==='gym')){const nx=defaultW(t);let nd=addD(t,1);while([0,6].includes(pd(nd).getDay()))nd=addD(nd,1);
    return `<div class="card"><h2>Paused today</h2><p>${S.skips[t].r?esc(S.skips[t].r)+'. ':''}No problem: nothing is skipped. <b>${esc(DAYS[nx].t)}</b> moves to ${fdate(nd)} and the rest of the week shifts along with it.</p><p class="mute small">If you can, take a 20–30 min walk today. It helps the weight goal and costs no recovery.</p><button class="btn" data-act="unskip">Undo, I can train today</button></div>`+planCard(nx)}
  const dw=sel&&sel.kind==='gym'?sel.w:defaultW(t);
  let s=S.sessions[t];
  if(s&&s.day!==dw&&doneSets(s))return `<div class="banner">Today's log is <b>${esc(DAYS[s.day].t)}</b>. Here's ${esc(DAYS[dw].t)} as a preview.</div>`+planCard(dw);
  if(!s||s.day!==dw)s=draft(dw,t);
  const D=DAYS[dw],st=s.start?(s.end?'Finished in '+mmss((s.end-s.start)/1000).replace(/:\d+$/,' min'):''):'';
  const finish=s.start&&!s.end?new Date(s.start+estMin(dw)*60000).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):'';
  let h=`<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>${esc(D.t)}</h2><div class="mute">${esc(D.f)}</div></div>
  <div style="text-align:right"><span class="num" id="clock" style="font-size:34px">${s.start&&!s.end?'0:00':'≈'+estMin(dw)+' min'}</span><div class="mute small">${s.end?esc(st):finish?'est. finish '+finish:'warm-up and cooldown included'}</div></div></div>
  <div class="row" style="margin-top:12px">${!s.start?'<button class="btn pri" data-act="start">Start workout</button>':!s.end?'<button class="btn pri" data-act="finish">Finish workout</button>':'<button class="btn" data-act="reopen">Reopen</button>'}<span class="mute small">${doneSets(s)} / ${s.ex.reduce((a,e)=>a+e.sets.length,0)} sets done</span></div>${doneSets(s)?'':chips(dw)+`<div class="chips"><input id="skipr" placeholder="Reason (optional)" style="flex:1;min-height:36px;font-size:15px"><button class="swap" data-act="skip">Can't train today</button></div>`}</div>`;
  if(isDeload(t))h+=`<div class="banner"><b>Deload week.</b> Fewer sets, same weights, stop 3 reps short of failure. This is where the last 5 weeks of work turns into muscle.</div>`;
  if(s.end)h+=summary(s,t);
  h+=`<div class="card"><details class="warm"><summary>Warm-up · 10 min</summary><ol><li>5 min skipping, cycling or a brisk jog</li><li>Arm circles, band pull-aparts or light face pulls × 15, hip swings and bodyweight squats × 10</li><li>Ramp up the first exercise: empty bar × 10, 50% × 6, 70% × 3, 85% × 1, then working sets</li></ol></details></div>`;
  h+=s.ex.map((e,i)=>exCard(e,i,D.sl[i],t)).join('');
  h+=`<div class="card"><b>Cooldown · 5 min</b><div class="mute small">Walk 2 min, then stretch what you trained: 30 s each for chest/doorway, lats, hip flexors, hamstrings, calves.</div></div>`;
  return h;
}
function chips(w){return `<div class="chips"><span class="mute small" style="width:100%">Next in your rotation is ${esc(DAYS[defaultW(TODAY())].t)}. Doing something else today?</span>${[1,2,3,4,5].map(n=>`<button class="swap${n===w?' on':''}" data-act="pickw" data-w="${n}">${DAYS[n].t}</button>`).join('')}<button class="swap" data-act="pickrun">Run</button></div>`}
function exCard(e,i,sl,t){
  const x=X[e.id],sg=suggest(e.id,sl,t),best=bestE1(e.id,t),secs=sl[5]==='s'||sl[5]==='side';
  const alts=`<div class="row" style="gap:6px;flex-wrap:nowrap"><a class="swap vid" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x[0]+' proper form')}&sp=EgIYAQ%253D%253D" target="_blank" rel="noopener" aria-label="Watch short form videos for ${esc(x[0])}">▶ Form</a>${sl[0].length>1?`<button class="swap" data-act="swap" data-e="${i}">Swap</button>`:''}</div>`;
  const P=pyr(sl);
  const miss=!has(e.id)&&x[1].length?' <span class="pill">needs '+x[1].map(k=>EQ[k]).join(', ')+'</span>':'';
  return `<div class="card ex"><div class="hd"><span class="n">${i+1}</span><h3>${esc(x[0])}${miss}</h3>${alts}</div>
  <div class="meta">${P?e.sets.length+' sets · '+e.sets.map((_,j)=>tgt(sl,j)).join(' → ')+' reps'+unitTxt(sl)+', heavier each set':e.sets.length+' × '+sl[2]+'–'+sl[3]+unitTxt(sl)} · rest ${mmss(sl[4])}</div><div class="cue">${esc(x[4])}</div><div class="sug">${esc(sg.msg)}</div>
  <div class="lbl"><span>Set</span><span>${secs?'kg (opt.)':'kg'}</span><span>${secs?'sec':'reps'}</span><span></span></div>
  <div class="sets">${e.sets.map((s,j)=>{const pr=s.d&&best&&e1(+s.kg,+s.r)>best;return `<div class="set${s.d?' d':''}${pr?' pr':''}"><span class="i">${j+1}</span>
  <input inputmode="decimal" id="k${i}_${j}" data-f="kg" data-e="${i}" data-s="${j}" value="${esc(s.kg!==''?s.kg:sg.kgs?(sg.kgs[j]??''):sg.kg)}" aria-label="Set ${j+1} weight">
  <input inputmode="numeric" id="r${i}_${j}" data-f="r" data-e="${i}" data-s="${j}" value="${esc(s.r)}" placeholder="${P?tgt(sl,j):sl[3]}" aria-label="Set ${j+1} ${secs?'seconds':'reps'}">
  <button class="tick" data-act="tick" data-e="${i}" data-s="${j}" aria-label="Mark set ${j+1} done">${pr?'★':'✓'}</button></div>`}).join('')}</div>
  <div class="exfoot"><button class="swap" data-act="addset" data-e="${i}">+ Set</button><input data-f="note" data-e="${i}" value="${esc(e.note)}" placeholder="Note (seat height, grip, how it felt)"></div></div>`;
}
function summary(s,t){let vol=0,prs=0;for(const e of s.ex){const b=bestE1(e.id,t);for(const x of e.sets)if(x.d){vol+=(+x.kg||0)*(+x.r||0);if(b&&e1(+x.kg,+x.r)>b)prs++}}
  return `<div class="card"><b>Session done.</b><div class="stats" style="margin-top:8px"><div><span class="num">${mmss((s.end-s.start)/1000).replace(/:\d+$/,'')}</span>minutes</div><div><span class="num">${doneSets(s)}</span>sets</div><div><span class="num">${Math.round(vol).toLocaleString('en-IN')}</span>kg lifted</div><div><span class="num">${prs}</span>new bests</div></div></div>`}
function runV(dw){
  const t=TODAY(),wk=weekNo(t),p=RUN[Math.min(wk,9)-1],r=S.runs[t]||{};
  return `<div class="card"><h2>${dw===0?'Sunday':'Saturday run'}</h2><div class="mute">Week ${wk} running plan</div>
  <p style="font-size:20px;margin:10px 0"><b>${esc(dw===0?p[1]:p[0])}</b></p>
  <div class="mute small">Easy means you could talk in full sentences. Keep Sunday light; Monday's lifting needs fresh legs. If anything hurts in the shins or knees, swap the run for a 40 min brisk walk.</div></div>
  <div class="card"><h3>Log today's run</h3><div class="grid2" style="margin-top:10px">
  <label class="f">Type<select id="rtype">${['Easy','Run / walk','Long','Intervals','Walk'].map(o=>`<option${r.type===o?' selected':''}>${o}</option>`).join('')}</select></label>
  <label class="f">Distance (km)<input id="rkm" inputmode="decimal" value="${esc(r.km??'')}"></label>
  <label class="f">Time (min)<input id="rmin" inputmode="decimal" value="${esc(r.min??'')}"></label>
  <label class="f">Effort 1–10<input id="rfeel" inputmode="numeric" value="${esc(r.rpe??'')}"></label></div>
  <div class="row" style="margin-top:10px"><button class="btn blue" data-act="saverun">${S.runs[t]?'Update run':'Save run'}</button><span class="mute small">${r.km&&r.min?'Pace '+mmss(r.min*60/r.km)+' /km':''}</span></div>${S.runs[t]?'':`<div class="chips"><span class="mute small" style="width:100%">Lifting instead?</span>${[1,2,3,4,5].map(n=>`<button class="swap" data-act="pickw" data-w="${n}">${DAYS[n].t}</button>`).join('')}</div>`}</div>`;
}
function planCard(dw){const D=DAYS[dw];return `<div class="card"><h3>Day ${dw} · ${esc(D.t)}</h3><div class="mute small">${esc(D.f)} · ≈${estMin(dw)} min</div><ol>${D.sl.map(sl=>{const id=pick(sl);return `<li>${esc(X[id][0])} <span class="mute">${pyr(sl)?sl[1]+' sets, '+[0,1,2,3].slice(0,sl[1]).map(j=>tgt(sl,j)).join('/'):sl[1]+' × '+sl[2]+'–'+sl[3]+unitTxt(sl)}</span></li>`}).join('')}</ol></div>`}
function planV(){
  const wk=weekNo(TODAY()),p=RUN[Math.min(wk,9)-1];
  return `<div class="card"><h2>Your week</h2><p class="mute" style="margin:6px 0 0">Your old split hit each muscle about once a week and left gaps: hamstrings, glutes, rear delts, calves and core got little direct work. This plan keeps the push / pull / legs days you know, then adds an Upper day and a second Legs day so every muscle is trained twice a week with 10–16 hard sets. Leg press is replaced by Bulgarian split squats and goblet squats, which need only dumbbells and a bench.</p><p class="mute" style="margin:8px 0 0"><b>The days run in order, not by weekday:</b> Push → Pull → Legs A → Upper → Legs B → back to Push. Miss a day and the next workout simply waits for you, so nothing gets skipped. Weekends are for running.</p></div>
  <div class="plan">${[1,2,3,4,5].map(planCard).join('')}<div class="card"><h3>Saturday · Run</h3><div class="mute small">This week</div><p>${esc(p[0])}</p><h3>Sunday · Easy or rest</h3><p>${esc(p[1])}</p></div></div>
  <div class="card"><h3>Rules that make it work</h3><ol>
  <li><b>Pyramid sets (your style).</b> Reps drop 12 → 10 → 8 → 6 while the weight climbs. Set 1 has to be a real set: 12 reps with only 2–3 left. If it feels like a warm-up, start heavier. Any set that hits its target goes up next time, and the app fills in the new weight. Switch to straight sets in Setup if you want.</li>
  <li><b>Straight sets.</b> Same weight on every set; once every set reaches the top of the rep range, add the smallest jump (2.5 kg upper, 5 kg lower).</li>
  <li><b>Form first.</b> Tap ▶ Form on any exercise for short demo videos before you load it up.</li>
  <li><b>Effort.</b> Finish each set with 1–2 reps left in the tank. Last set of isolation moves can go to failure.</li>
  <li><b>Rest.</b> Big lifts 2½–3 min, everything else 1–1½ min. The timer starts when you tick a set.</li>
  <li><b>Deload every 6th week.</b> Fewer sets, same weight. Sets are cut automatically.</li>
  <li><b>Emergency day?</b> Tap "Can't train today". The workout moves to the next weekday and the rest of the week shifts with it. Getting 4 sessions in beats a perfect plan you skip.</li>
  <li><b>Exercise doesn't fit your gym?</b> Tap Swap, or untick the equipment in Setup and the plan picks alternatives.</li></ol></div>`;
}
function logV(){
  const t=TODAY(),mon=monOf(t),v=weekVolume(mon);let g=0,r=0;for(let i=0;i<7;i++){const d=addD(mon,i);if(S.sessions[d]&&doneSets(S.sessions[d]))g++;if(S.runs[d])r++}
  const max=Math.max(...Object.values(MUS).map(m=>m[2]))*1.25;
  let h=`<div class="card"><h2>This week</h2><div class="stats" style="margin-top:10px"><div><span class="num">${g}/5</span>gym days</div><div><span class="num">${r}</span>runs</div><div><span class="num">${streak()}</span>weeks in a row with 4+ gym days (paused days don't break it)</div></div></div>
  <div class="card"><h3>Sets per muscle this week</h3><div class="mute small" style="margin-bottom:10px">Red = sets done. Green band = the target range. Anything short of green by Friday is what you're under-training.</div>
  <div class="vol">${Object.entries(MUS).map(([k,m])=>`<div class="vrow"><span>${m[0]}</span><div class="vtrack"><span class="tg" style="left:${m[1]/max*100}%;width:${(m[2]-m[1])/max*100}%"></span><span class="v" style="width:${Math.min(100,v[k]/max*100)}%"></span></div><span class="c">${+v[k].toFixed(1)} / ${m[1]}</span></div>`).join('')}</div></div>`;
  const start=addD(mon,-77);h+=`<div class="card"><h3>Last 12 weeks</h3><div class="mute small" style="margin-bottom:8px">Red = gym, blue = run.</div><div class="cal">`;
  for(let dw=0;dw<7;dw++){h+=`<span>${DN[(dw+1)%7][0]}</span>`;for(let w=0;w<12;w++){const d=addD(start,w*7+dw),c=S.sessions[d]&&doneSets(S.sessions[d])?'g':S.runs[d]?'r':'';h+=`<i class="${c}${d===t?' f':''}" title="${d}"></i>`}}
  h+='</div></div><div class="card slist"><h3>History</h3>';
  const items=[...Object.keys(S.sessions).filter(d=>doneSets(S.sessions[d])).map(d=>[d,'s']),...Object.keys(S.runs).map(d=>[d,'r'])].sort((a,b)=>a[0]<b[0]?1:-1).slice(0,40);
  if(!items.length)h+='<p class="mute">Nothing logged yet. Tick your first set on the Today tab and it shows up here.</p>';
  for(const [d,k] of items){const key=k+'-'+d,del=`<button class="swap" data-act="del" data-k="${key}">${delArm===key?'Tap again to delete':'Delete'}</button>`;
    if(k==='r'){const r=S.runs[d];h+=`<details><summary><span><b>${fdate(d)}</b> · ${esc(r.type)} run</span><span class="mute">${esc(r.km||'?')} km · ${esc(r.min||'?')} min</span></summary><div class="row" style="margin-top:8px">${r.km&&r.min?'<span>Pace '+mmss(r.min*60/r.km)+' /km</span>':''}${del}</div></details>`}
    else{const s=S.sessions[d],dur=s.start&&s.end?Math.round((s.end-s.start)/60000)+' min · ':'';h+=`<details><summary><span><b>${fdate(d)}</b> · ${esc(DAYS[s.day].t)}</span><span class="mute">${dur}${doneSets(s)} sets</span></summary><ul>${s.ex.filter(e=>e.sets.some(x=>x.d)).map(e=>`<li>${esc(X[e.id][0])}: ${e.sets.filter(x=>x.d).map(x=>esc((x.kg?x.kg+'×':'')+x.r)).join(', ')}${e.note?' <span class="mute">('+esc(e.note)+')</span>':''}</li>`).join('')}</ul>${del}</details>`}}
  return h+'</div>';
}
function streak(){let n=0,mon=monOf(TODAY());const cnt=m=>{let c=0;for(let i=0;i<5;i++){const d=addD(m,i),s=S.sessions[d];if((s&&doneSets(s))||S.skips[d])c++}return c};if(cnt(mon)<4)mon=addD(mon,-7);while(cnt(mon)>=4){n++;mon=addD(mon,-7)}return n}
const charts={};
function progressV(){
  const t=TODAY(),ws=Object.entries(S.weights).sort();const pts=ws.map(([d,v])=>({x:pd(d).getTime(),y:+v}));
  const latest=ws.length?+ws[ws.length-1][1]:+S.settings.weight;
  const gi=goalInfo();charts.bw={pts,unit:'kg',color:'var(--red)',goal:gi.g};
  const ids=[...new Set(Object.values(S.sessions).flatMap(s=>s.ex.filter(e=>e.sets.some(x=>x.d&&+x.kg)).map(e=>e.id)))];
  if(!ids.includes(liftSel))liftSel=ids[0]||null;
  if(liftSel)charts.lift={pts:hist(liftSel).map(h=>({x:pd(h.d).getTime(),y:Math.max(...h.sets.map(s=>e1(+s.kg,+s.r)))})).filter(p=>p.y).reverse(),unit:'kg',color:'var(--ink)'};
  const mon=monOf(t),wkm=[];for(let w=7;w>=0;w--){let km=0;for(let i=0;i<7;i++){const r=S.runs[addD(mon,i-w*7)];if(r)km+=+r.km||0}wkm.push([addD(mon,-w*7),km])}
  const mk=Math.max(5,...wkm.map(x=>x[1]));
  const prs=ids.map(id=>[id,bestE1(id)]).sort((a,b)=>b[1]-a[1]);
  const pace=gi.left<=0?'Goal reached. Time to set the next one.':gi.tw<=gi.expect+.3?'On pace or ahead.':'Behind pace by '+(gi.tw-gi.expect).toFixed(1)+' kg. Tighten food first; extra training burns less than you would think.';
  return `<div class="card"><h2>${esc(gi.st)} → ${esc(gi.g)} kg</h2><div class="stats" style="margin-top:10px"><div><span class="num">${gi.tw.toFixed(1)}</span>kg now (7-day average)</div><div><span class="num">${gi.left.toFixed(1)}</span>kg to go</div><div><span class="num">${gi.left>0?fdate(gi.eta).replace(/^\w+, /,''):'Done'}</span>at ${gi.rate} kg a week</div></div>
  <div class="vtrack" style="height:18px;margin:14px 0 6px"><span class="v" style="width:${gi.pct}%;top:0;bottom:0"></span></div><div class="mute small">${esc(pace)} A steady ${gi.rate} kg a week keeps your strength and muscle while the fat comes off.</div></div>
  <div class="card"><h2>Bodyweight</h2><div class="row" style="margin:10px 0"><span class="num" style="font-size:40px">${latest} kg</span><span class="mute">start ${esc(S.settings.weight)} kg · height ${esc(S.settings.height)} cm</span></div>
  <div class="row"><input id="bw" inputmode="decimal" placeholder="Today's weight, kg" style="max-width:220px"><button class="btn pri" data-act="savebw">Save</button></div>
  <div class="mute small" style="margin-top:6px">Weigh in the morning, after the toilet, before food, 2–3 times a week.</div>
  ${pts.length>1?'<div class="fig" style="margin-top:10px"><svg data-chart="bw"></svg></div>':'<p class="mute small">Log two weigh-ins to see the trend line.</p>'}</div>
  <div class="card"><h3>Strength trend</h3><div class="mute small">Estimated 1-rep max from your best set each session.</div>
  ${liftSel?`<select id="liftsel" style="margin:10px 0">${ids.map(id=>`<option value="${id}"${id===liftSel?' selected':''}>${esc(X[id][0])}</option>`).join('')}</select>${charts.lift.pts.length>1?'<div class="fig"><svg data-chart="lift"></svg></div>':'<p class="mute small">Needs two sessions of this lift.</p>'}`:'<p class="mute">Log a few weighted sets and your lifts appear here.</p>'}</div>
  ${prs.length?`<div class="card"><h3>Best estimated 1RM</h3><table style="width:100%;border-collapse:collapse">${prs.map(([id,b])=>`<tr style="border-top:1px solid var(--line)"><td style="padding:8px 0">${esc(X[id][0])}</td><td style="text-align:right;white-space:nowrap" class="num">${b.toFixed(1)} kg</td></tr>`).join('')}</table></div>`:''}
  <div class="card"><h3>Running km per week</h3><div class="vol" style="margin-top:10px">${wkm.map(([d,km])=>`<div class="vrow"><span>${fdate(d).replace(/^\w+, /,'')}</span><div class="vtrack"><span class="v" style="background:var(--blue);width:${km/mk*100}%"></span></div><span class="c">${+km.toFixed(1)}</span></div>`).join('')}</div></div>`;
}
function setupV(){const s=S.settings;
  return `<div class="card"><h2>About you</h2><div class="grid2" style="margin-top:10px">
  <label class="f">Name<input data-set="name" value="${esc(s.name)}"></label><label class="f">Height (cm)<input data-set="height" inputmode="decimal" value="${esc(s.height)}"></label>
  <label class="f">Starting weight (kg)<input data-set="weight" inputmode="decimal" value="${esc(s.weight)}"></label><label class="f">Goal weight (kg)<input data-set="goal" inputmode="decimal" value="${esc(s.goal)}"></label><label class="f">Weekly loss rate<select data-set="rate">${[.25,.5,.75].map(r=>`<option value="${r}"${+s.rate===r?' selected':''}>${r} kg / week${r===.5?' (recommended)':r===.75?' (aggressive)':''}</option>`).join('')}</select></label><label class="f">Plan start (week 1)<input type="date" data-set="start" value="${esc(s.start)}"></label></div>
  <label class="f" style="margin-top:10px">Rep style<select data-set="style"><option value="pyramid"${s.style==='pyramid'?' selected':''}>Pyramid: weight up, reps 12 → 10 → 8 → 6</option><option value="straight"${s.style!=='pyramid'?' selected':''}>Straight sets: same weight, rep range</option></select></label>
  <label class="chk"><input type="checkbox" data-set="sound"${s.sound?' checked':''}> Beep and vibrate when rest ends</label></div>
  <div class="card"><h3>Equipment in your gym</h3><div class="mute small">Untick anything your gym doesn't have; exercises switch to an alternative.</div>
  ${Object.entries(EQ).map(([k,n])=>`<label class="chk"><input type="checkbox" data-eq="${k}"${s.eq[k]?' checked':''}> ${n}</label>`).join('')}</div>
  <div class="card"><h3>Google Sheet (your permanent history)</h3>
  <p class="mute small">Every workout, run and weigh-in is copied to your own Google Sheet, so your progress is safe even if you lose the phone. Setup steps: <b>google-sheet/SETUP.md</b> in the project.</p>
  <label class="f">Web app link (from Apps Script → Deploy)<input data-set="sheetUrl" value="${esc(s.sheetUrl)}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"></label>
  <label class="f" style="margin-top:8px">Secret (same as SECRET in Code.gs)<input data-set="sheetSecret" value="${esc(s.sheetSecret)}" autocomplete="off" spellcheck="false"></label>
  <p class="small" id="sstat" style="margin:10px 0">${esc(syncStatus(S).text)}</p>
  <div class="row"><button class="btn pri" data-act="syncnow">Sync now</button><button class="btn" data-act="sheetrestore">Restore from Google Sheet</button></div></div>
  <div class="card"><h3>Backup files</h3><p class="mute small">${hasFiles()?'The app also keeps a copy in your phone\'s <b>Documents/HeroTraining</b> folder, updated after every change.':'Download a backup file now and then as an extra copy.'}</p><div class="row"><button class="btn" data-act="download">${hasFiles()?'Save backup file now':'Download backup'}</button><label class="btn" style="display:inline-flex;align-items:center">Restore from file<input type="file" id="impfile" accept="application/json,.json" hidden></label><span class="mute small" id="cmsg"></span></div>
  <textarea id="imp" placeholder="Or paste a backup here (for example from the old Claude version: Setup → Copy backup)" style="margin-top:10px"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-act="import">Restore pasted backup</button></div>
  <p class="mute small">App version ${APP_VERSION}</p></div>`;
}
function drawCharts(){for(const svg of document.querySelectorAll('svg[data-chart]')){const c=charts[svg.dataset.chart];if(!c)continue;const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight,p=c.pts;if(!W||p.length<2)return;
  const x0=p[0].x,x1=p[p.length-1].x||x0+1,ys=p.map(q=>q.y).concat(c.goal?[c.goal]:[]),lo=Math.min(...ys),hi=Math.max(...ys),pad0=(hi-lo)*.15||1,y0=lo-pad0,y1=hi+pad0,L=44,R=12,T=12,B=26;
  const X_=v=>L+(W-L-R)*((v-x0)/((x1-x0)||1)),Y_=v=>T+(H-T-B)*(1-(v-y0)/(y1-y0));
  const ticks=[y0+pad0,(y0+y1)/2,y1-pad0];const fd=ms=>new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  svg.innerHTML=ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y_(v)}" y2="${Y_(v)}" stroke="var(--line)"/><text x="${L-6}" y="${Y_(v)+4}" text-anchor="end" font-size="12" fill="var(--mute)">${v.toFixed(1)}</text>`).join('')
  +(c.goal?`<line x1="${L}" x2="${W-R}" y1="${Y_(c.goal)}" y2="${Y_(c.goal)}" stroke="var(--grn)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W-R}" y="${Y_(c.goal)-6}" text-anchor="end" font-size="12" fill="var(--grn)">goal ${c.goal}</text>`:'')+`<polyline fill="none" stroke="${c.color}" stroke-width="2.5" points="${p.map(q=>X_(q.x)+','+Y_(q.y)).join(' ')}"/>`+p.map(q=>`<circle cx="${X_(q.x)}" cy="${Y_(q.y)}" r="3.5" fill="${c.color}"/>`).join('')
  +`<text x="${L}" y="${H-6}" font-size="12" fill="var(--mute)">${fd(x0)}</text><text x="${W-R}" y="${H-6}" font-size="12" text-anchor="end" fill="var(--mute)">${fd(x1)}</text>`};
  draw();new ResizeObserver(draw).observe(svg)}}
function render(){
  view=(location.hash||'#today').slice(1);if(!['today','plan','log','progress','setup'].includes(view))view='today';
  for(const a of document.querySelectorAll('nav.tabs a'))a.classList.toggle('on',a.dataset.v===view);
  header();$('#main').innerHTML=({today:todayV,plan:planV,log:logV,progress:progressV,setup:setupV})[view]();drawCharts();
}

/* ---------- actions ---------- */
function sessForEdit(){const t=TODAY(),dw=sel&&sel.kind==='gym'?sel.w:defaultW(t);let s=S.sessions[t];if(!s||(s.day!==dw&&!doneSets(s))){s=draft(dw,t);S.sessions[t]=s}return s}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,t=TODAY();
  if(a==='day'){const d=b.dataset.d;sel=d===t?null:b.dataset.run?{kind:'run',d}:d>t?{kind:'preview',w:+b.dataset.w,d}:null;if(location.hash!=='#today'&&location.hash!==''){location.hash='today';return}render();return}
  if(a==='skip'){S.skips[t]={r:($('#skipr').value||'').trim()};sel=null;save('k-'+t);render();scrollTo(0,0);return}
  if(a==='unskip'){delete S.skips[t];save('k-'+t);render();return}
  if(a==='pickw'){sel={kind:'gym',w:+b.dataset.w};render();return}
  if(a==='pickrun'){sel={kind:'run',d:t};render();return}
  if(a==='rplus'&&rest){rest.end+=15000;rest.total+=15;return}
  if(a==='rskip'){rest=null;$('#rest').classList.remove('on');return}
  if(a==='start'){keepAwake(true);const s=sessForEdit();s.start=Date.now();save('s-'+t);render();return}
  if(a==='finish'){keepAwake(false);const s=sessForEdit();s.end=Date.now();rest=null;$('#rest').classList.remove('on');save('s-'+t);render();scrollTo(0,0);return}
  if(a==='reopen'){const s=sessForEdit();delete s.end;save('s-'+t);render();return}
  if(a==='tick'){const s=sessForEdit(),i=+b.dataset.e,j=+b.dataset.s,st=s.ex[i].sets[j],sl=DAYS[s.day].sl[i];
    st.kg=$('#k'+i+'_'+j).value.trim();const r=$('#r'+i+'_'+j);if(!r.value.trim())r.value=r.placeholder;st.r=r.value.trim();
    st.d=st.d?0:1;if(!s.start)s.start=Date.now();if(st.d)startRest(sl[4]);save('s-'+t);const y=scrollY;render();scrollTo(0,y);return}
  if(a==='swap'){const s=sessForEdit(),i=+b.dataset.e,sl=DAYS[s.day].sl[i],alts=sl[0];s.ex[i].id=alts[(alts.indexOf(s.ex[i].id)+1)%alts.length];s.ex[i].sets.forEach(x=>{x.kg=''});save('s-'+t);const y=scrollY;render();scrollTo(0,y);return}
  if(a==='addset'){const s=sessForEdit(),i=+b.dataset.e;s.ex[i].sets.push({kg:'',r:'',d:0});save('s-'+t);const y=scrollY;render();scrollTo(0,y);return}
  if(a==='saverun'){const km=parseFloat($('#rkm').value),min=parseFloat($('#rmin').value);S.runs[t]={type:$('#rtype').value,km:isNaN(km)?'':km,min:isNaN(min)?'':min,rpe:$('#rfeel').value.trim()};save('r-'+t);render();return}
  if(a==='savebw'){const v=parseFloat($('#bw').value);if(v>30&&v<250){S.weights[t]=v;save('w-'+t);render()}return}
  if(a==='del'){const k=b.dataset.k;if(delArm!==k){delArm=k;render();return}delArm=null;if(k[0]==='s')delete S.sessions[k.slice(2)];else delete S.runs[k.slice(2)];save(k);render();return}
  if(a==='download'){if(hasFiles()){const d=new Date(),p=n=>String(n).padStart(2,'0');writeDocFile(`hero-training-backup-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`,JSON.stringify({...S,schema:SCHEMA},null,1)).then(f=>{$('#cmsg').textContent='Saved to '+f},e=>{$('#cmsg').textContent='Could not save: '+e.message})}else{downloadBackup(S);$('#cmsg').textContent='Saved to your Downloads.'}return}
  if(a==='syncnow'){$('#sstat').textContent='Syncing…';syncNow(S,APP_VERSION).then(o=>{$('#sstat').textContent='Synced: '+Object.entries(o.rows||{}).map(([k,v])=>v+' '+k.toLowerCase()).join(', ')+'.'},e=>{$('#sstat').textContent='Sync failed: '+e.message});return}
  if(a==='sheetrestore'){if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Tap again: replaces this phone\'s data';return}$('#sstat').textContent='Downloading from your Sheet…';fetchBackup(S).then(d=>{const keep={sheetUrl:S.settings.sheetUrl,sheetSecret:S.settings.sheetSecret};applyBackup(d);Object.assign(S.settings,keep);saveState(S);render()},e=>{$('#sstat').textContent='Restore failed: '+e.message});return}
  if(a==='import'){try{applyBackup(JSON.parse($('#imp').value))}catch(e){$('#imp').value='';$('#imp').placeholder='That doesn\'t look like a backup from this app.'}return}
});
document.addEventListener('change',ev=>{
  const el=ev.target,t=TODAY();
  if(el.dataset.f){const s=sessForEdit(),i=+el.dataset.e;if(el.dataset.f==='note')s.ex[i].note=el.value;else s.ex[i].sets[+el.dataset.s][el.dataset.f]=el.value.trim();save('s-'+t);return}
  if(el.dataset.set){const k=el.dataset.set;S.settings[k]=el.type==='checkbox'?el.checked:el.value;save('settings');header();if(k==='style'||k==='goal'||k==='rate')render();return}
  if(el.dataset.eq){S.settings.eq[el.dataset.eq]=el.checked;save('settings');return}
  if(el.id==='liftsel'){liftSel=el.value;render()}
});
document.addEventListener('change',async ev=>{if(ev.target.id!=='impfile'||!ev.target.files[0])return;try{applyBackup(JSON.parse(await ev.target.files[0].text()))}catch(e){$('#cmsg').textContent='That file isn\'t a backup from this app.'}});
function applyBackup(d){if(!d||!d.sessions)throw 0;S=normalize(migrate(d),DEF_SET,EQ_DEF);save();render();if($('#cmsg'))$('#cmsg').textContent='Backup restored.'}
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
render();

/* ---------- keep the screen on during a workout ---------- */
let lock=null;
async function keepAwake(on){const KA=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.KeepAwake;if(isNative()&&KA){try{on?await KA.keepAwake():await KA.allowSleep()}catch(e){}return}try{if(on&&'wakeLock' in navigator)lock=await navigator.wakeLock.request('screen');else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{const s=S.sessions[TODAY()];if(document.visibilityState==='visible'&&s&&s.start&&!s.end)keepAwake(true)});

/* ---------- offline support + updates ---------- */
onStatusChange(()=>{const el=$('#sstat');if(el)el.textContent=syncStatus(S).text});
autoRetry(()=>S);

/* ---------- offline support + updates (website only; the Android app ships its files inside) ---------- */
if('serviceWorker' in navigator&&!isNative()){
  navigator.serviceWorker.register('./sw.js').then(reg=>{
    const show=w=>{$('#toast').classList.add('on');$('#toastbtn').onclick=()=>w.postMessage('skip')};
    if(reg.waiting&&navigator.serviceWorker.controller)show(reg.waiting);
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)show(w)})});
    setInterval(()=>reg.update(),30*60*1000);
  }).catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!reloaded){reloaded=true;location.reload()}});
}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
