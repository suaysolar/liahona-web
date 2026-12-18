/* PROJECT LIAHONA — offline scripture study companion (vanilla JS, hash routes) */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=window.CANON, L=window.LIB, SRC=window.SOURCES;
const BK={};C.books.forEach((b,i)=>{b.i=i;BK[b.id]=b});
const WK={};C.works.forEach(w=>WK[w.id]=w);
const BOOK={},CITES={};
window.__loadBook=(id,d)=>{BOOK[id]=d};const TALKS={},LESSONS={};window.__loadTalks=(d,m)=>{TALKS[d]=m};window.__loadLessons=(i,m)=>{LESSONS[i]=m};window.__loadCites=(id,d)=>{CITES[id]=d};
const loaded={};
function load(src){return loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(new Error('Could not load '+src))};document.head.appendChild(s)}))}
const getBook=id=>BOOK[id]?Promise.resolve(BOOK[id]):load('data/text/'+id+'.js').then(()=>BOOK[id]);
const EXPL={};window.__loadExplain=(id,d)=>{EXPL[id]=d};const getExplain=id=>EXPL[id]?Promise.resolve(EXPL[id]):(window.LIB.explained||[]).includes(id)?load('data/explain/'+id+'.js').then(()=>EXPL[id]):Promise.resolve(null);
const getCites=id=>CITES[id]?Promise.resolve(CITES[id]):load('data/cites/'+id+'.js').then(()=>CITES[id]);

/* ---------- state ---------- */
const KEY='liahona.v1';
const DEF={instDone:{},semDone:{},whl:{},phl:{},pn:{},sfx:true,openStreak:true,lock:{on:false,min:5,apps:[]},lockAgreed:false,lockPending:'',fnOn:true,dictOn:true,theme:'system',fs:18,gam:true,streakOn:true,goal:10,hl:{},notes:{},bm:[],read:{},recent:[],last:null,days:{},xp:[],xpKeys:{},journal:[],quiz:{rounds:0,correct:0,total:0},journey:{},opened:{talk:{},lesson:{},conn:0},ai:{},lessonsDone:{},timer:null,seenHello:'',name:'',chexOpen:false,grace:1,graceDays:{},graceEarned:{},graceNote:'',graceChecked:'',quick:{n:0,day:'',today:0},remind:{on:false,h:20,m:0},remindAsked:false,rankTier:-1};
let S;try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
S.study=Object.assign({mode:'deep',kc:{},chal:{},gen:{}},S.study||{});
if(!S.read5From){const _d=new Date();S.read5From=_d.getFullYear()+'-'+String(_d.getMonth()+1).padStart(2,'0')+'-'+String(_d.getDate()).padStart(2,'0')}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const pad=n=>String(n).padStart(2,'0');
const dkey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dkey();
const day=(k=today())=>S.days[k]||(S.days[k]={sec:0,acts:[]});
function act(kind){const d=day();if(!d.acts.includes(kind))d.acts.push(kind);save();if(typeof checkMilestone==='function')setTimeout(checkMilestone,0)}
function xp(key,amt,label){if(!S.gam)return false;if(S.xpKeys[key])return false;const lv0=level().n;S.xpKeys[key]=1;S.xp.push({t:Date.now(),k:label,a:amt});save();const lv1=level();if(lv1.n>lv0){sfx('levelup');toast(`Level up! You are now ${lv1.name}`)}else toast(`+${amt} XP · ${label}`);return true}
const totalXP=()=>S.xp.reduce((a,x)=>a+x.a,0);
const LEVELS=[[0,'Seeker'],[100,'Explorer'],[350,'Reader'],[800,'Student'],[1500,'Disciple'],[2500,'Scholar'],[4000,'Scripture Guide'],[6500,'Lifelong Learner']];
function level(x=totalXP()){let i=0;while(i+1<LEVELS.length&&x>=LEVELS[i+1][0])i++;const nx=LEVELS[i+1];return{n:i+1,name:LEVELS[i][1],from:LEVELS[i][0],to:nx?nx[0]:null}}
const READ_STREAK=300;
const studied=k=>{const d=S.days[k];return d&&(d.acts.length>0||d.sec>=(S.read5From&&k>=S.read5From?READ_STREAK:60))};
const covered=k=>studied(k)||!!(S.graceDays&&S.graceDays[k]);
function streak(){let n=0,d=new Date();if(!covered(dkey(d)))d.setDate(d.getDate()-1);while(covered(dkey(d))){if(studied(dkey(d)))n++;d.setDate(d.getDate()-1)}return n}
function applyGrace(){if(!S.gam||!S.streakOn)return;const t=today();if(S.graceChecked===t)return;S.graceChecked=t;const gaps=[];const d=new Date();d.setDate(d.getDate()-1);
  while(!covered(dkey(d))&&gaps.length<=S.grace&&gaps.length<4){gaps.push(dkey(d));d.setDate(d.getDate()-1)}
  if(gaps.length&&gaps.length<=S.grace&&covered(dkey(d))){gaps.forEach(k=>S.graceDays[k]=1);S.grace-=gaps.length;S.graceNote=t}save()}
function earnGrace(){const st=streak();if(st>0&&st%7===0&&!S.graceEarned[today()]&&S.grace<2){S.grace++;S.graceEarned[today()]=1;save();toast('You earned a grace day. It protects your streak if you miss a day.')}}
function graceInfo(){toast(`Grace days: ${S.grace} of 2. If you miss a day, one is used so your streak stays safe. Earn one every 7 days in a row.`)}
function longest(){const ks=[...new Set([...Object.keys(S.days).filter(studied),...Object.keys(S.graceDays||{})])].sort();let best=0,run=0,prev=null;for(const k of ks){const d=new Date(k+'T12:00');if(!(prev&&(d-prev)/864e5<1.5))run=0;if(studied(k))run++;best=Math.max(best,run);prev=d}return best}
const chaptersRead=()=>Object.keys(S.read).length;

/* ---------- icons, mark, mascot ---------- */
const P={star:'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z',flag:'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',book:'M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z',study:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM15.5 8.5l-2 5-5 2 2-5z',game:'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.6-2h6l1.6 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z',journal:'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 8h6M8 12h6M20 8v12',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',back:'M15 18l-6-6 6-6',next:'M9 18l6-6-6-6',bm:'M6 3h12v18l-6-4-6 4z',gear:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10.3 3V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 17 4.6l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',flame:'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z',x:'M6 6l12 12M18 6 6 18',link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',ext:'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',play:'M7 4l13 8-13 8z',pause:'M7 4h3v16H7zM14 4h3v16h-3z',spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',mic:'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',cal:'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',plus:'M12 5v14M5 12h14',layers:'M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5',bars:'M6 20v-6M12 20V10M18 20V4',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',copy:'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',share:'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',pen:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',check:'M20 6 9 17l-5-5',checkc:'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3',trophy:'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0z',target:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',down:'M6 9l6 6 6-6',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',moon:'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',type:'M4 7V4h16v3M9 20h6M12 4v16',db:'M12 2C7 2 3 3.3 3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5c0-1.7-4-3-9-3zM3 5c0 1.7 4 3 9 3s9-1.3 9-3M3 12c0 1.7 4 3 9 3s9-1.3 9-3',download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',upload:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',trash:'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01',audit:'M9 2h6v4H9zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 14l2 2 4-4',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',more:'M5 12h.01M12 12h.01M19 12h.01',temple:'M3 22h18M5 18v-7M9.5 18v-7M14.5 18v-7M19 18v-7M12 2l9 6H3z',cross:'M12 3v18M7 8h10',bomb:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5M8 7h8M8 11h5',scroll:'M15 12h-5M15 8h-5M19 17V5a2 2 0 0 0-2-2H4M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3',gem:'M6 3h12l4 6-10 13L2 9zM11 3 8 9l4 13 4-13-3-6M2 9h20',refresh:'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',grid:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',quote:'M3 21c3 0 7-1 7-8V5H3v7h4c0 4-2 6-4 6zM14 21c3 0 7-1 7-8V5h-7v7h4c0 4-2 6-4 6z',info:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 16v-4M12 8h.01',xc:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM15 9l-6 6M9 9l6 6'};
const ic=(n,l)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${l?`role="img" aria-label="${esc(l)}"`:'aria-hidden="true"'}><path d="${P[n]}"/></svg>`;
const rose=()=>`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".35"/><path d="M32 14 35.5 28.5 50 32 35.5 35.5 32 50 28.5 35.5 14 32 28.5 28.5z" transform="rotate(45 32 32)" fill="currentColor" opacity=".35"/><path d="M32 7 36.2 27.8 57 32 36.2 36.2 32 57 27.8 36.2 7 32 27.8 27.8z" fill="currentColor"/><circle cx="32" cy="32" r="4" style="fill:var(--surface)" stroke="currentColor" stroke-width="2"/></svg>`;
const sceneSvg=(v=0)=>`<svg class="scene" viewBox="0 0 360 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g${v?' transform="translate(360 0) scale(-1 1)"':''}><circle cx="282" cy="40" r="18" style="fill:var(--sc-sun)" opacity=".9"/><path d="M0 140V86l52-34 40 24 58-48 56 40 38-22 58 38 58-30V140z" style="fill:var(--sc-1)"/><path d="M150 28l-14 12 8-2 6 5 6-5 8 2zM52 52l-10 7h5l5 3 5-3h5z" style="fill:var(--sc-sun)" opacity=".85"/><path d="M0 140V104l60-30 44 26 50-34 62 42 44-22 50 28 50-20V140z" style="fill:var(--sc-2)"/><path d="M0 140v-22l70-22 60 24 70-28 80 30 80-18v36z" style="fill:var(--sc-3)"/><path d="M0 140v-10c90-12 270-12 360 0v10z" style="fill:var(--sc-4)"/></g></svg>`;
const WSTYLE={ot:['temple','#1E4E8C'],nt:['cross','#2F6FB5'],bofm:['bomb','#15366B'],'dc-testament':['scroll','#3E679F'],pgp:['gem','#4F5FA0']};
const spSlug=n=>String(n||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/^(President|Elder|Sister|Bishop|Brother)\s+/,'').toLowerCase().replace(', jr.','-jr').replace(/\./g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const face=n=>{const k=spSlug(n);return(window.FACES||{})[k]?`<img src="${window.FACES[k]}" alt="" decoding="async">`:esc(initials(n))};
const initials=n=>{const w=String(n||'').replace(/^(President|Elder|Sister|Bishop|Brother)\s+/,'').replace(/[^A-Za-zÀ-ž .'-]/g,'').split(/\s+/).filter(x=>x&&!/^[A-Z]\.?$/.test(x));return(((w[0]||'')[0]||'')+((w.length>1?w[w.length-1]:'')[0]||'')).toUpperCase()};
const ring=(pct,size,label,inner,id='')=>{const r=size/2-7,c=2*Math.PI*r;return`<svg class="ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}"><circle class="trk" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="8"/><circle class="val" ${id?`id="${id}"`:''} cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(Math.max(0,Math.min(1,pct))*c).toFixed(1)} ${c.toFixed(1)}" data-c="${c.toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})"/>${inner}</svg>`};
function mascot(expr='happy',label='Liahona, the compass guide'){return `<img class="mascot" src="img/mascot-${expr}.webp" alt="${esc(label)}" draggable="false">`}
const NATIVE=!!(window.LiahonaNative&&typeof window.LiahonaNative.setReminder==='function');
function remindVerses(){const out=[];const d=new Date();for(let i=0;i<21;i++){const v=LIBX.verses.length?LIBX.verses[(dayN()+i)%LIBX.verses.length]:null;out.push({d:dkey(d),q:v?v.q.slice(0,180):'',r:v?v.ref:''});d.setDate(d.getDate()+1)}return out}
function syncReminder(){if(!NATIVE)return;try{const r=S.remind;window.LiahonaNative.setReminder(!!r.on,r.h|0,r.m|0,JSON.stringify(remindVerses()));if(window.LiahonaNative.setStudied)window.LiahonaNative.setStudied(studied(today())?today():'')}catch(e){}}
function syncWidget(){if(!NATIVE||!window.LiahonaNative.setWidget)return;try{const ks=Object.keys(S.days).filter(studied).sort();const recent=ks.slice(-14);
  window.LiahonaNative.setWidget(JSON.stringify({on:!!(S.gam&&S.streakOn),streak:streak(),last:ks[ks.length-1]||'',days:recent,grace:Object.keys(S.graceDays||{}).sort().slice(-7),graceLeft:S.grace|0,verses:remindVerses().slice(0,7)}))}catch(e){}}
function setRemind(on,h,m){S.remind={on,h,m};S.remindAsked=true;save();if(on&&NATIVE&&window.LiahonaNative.askPermission)try{window.LiahonaNative.askPermission()}catch(e){}syncReminder();if(on)toast(`Reminder set for ${fmtTime(h,m)} every day`)}
const fmtTime=(h,m)=>new Date(2000,0,1,h,m).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const tval=r=>`${pad(r.h)}:${pad(r.m)}`;
function remindCard(){if(!NATIVE||S.remindAsked||S.remind.on||!Object.keys(S.days).some(studied))return'';return`<div class="card remindc"><span class="tile">${ic('clock')}</span><div class="grow"><b>Never miss a day</b><p class="small muted" style="margin:2px 0 8px">Pick a time and Liahona will send you the verse of the day.</p><div class="row" style="gap:8px;flex-wrap:wrap"><input type="time" id="rmt" value="${tval(S.remind)}" aria-label="Reminder time"><button class="btn sm" id="rmset">${ic('check')} Remind me</button><button class="btn sm ghost" id="rmno">Not now</button></div></div></div>`}
const MOOD={reminder:'hello',grace:'shield',quickStart:'run',quickDone:'done-check',rankUp:'growth'};
function tipRow(expr,txt){return `<div class="row tiprow">${mascot(expr,'')}<div class="bubble grow">${txt}</div></div>`}

const heroArt=()=>`<img class="scene art-l" src="img/hero-light.webp" alt=""><img class="scene art-d" src="img/hero-dark.webp" alt="">`;
const cornerArt=n=>`<img class="corner" src="img/${n}-art.webp" alt="">`;
const lessonArt=()=>`<img class="scene art-l" src="img/lesson-light.webp" alt=""><img class="scene art-d" src="img/lesson-dark.webp" alt="">`;
const logo=()=>`<img class="logo" src="img/logo.webp" alt="">`;

/* ---------- content library ---------- */
const LIBX=window.VCL||{verses:[],quotes:[],facts:[],trivia:[],history:[]};
const dayN=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)};
const pickDay=(a,o=0)=>a.length?a[(dayN()+o)%a.length]:null;
const MONTHS_=['January','February','March','April','May','June','July','August','September','October','November','December'];

const libLink=q=>q.b?`<a href="#read-${q.b}-${q.c}${q.v?'-'+q.v:''}">${ic('book')} ${esc(q.ref)}</a>`:q.u?`<a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.ref)} ${ic('ext')}</a>`:`<span>${esc(q.ref)}</span>`;
function votdCard(){const v=pickDay(LIBX.verses);if(!v)return'';return`<a class="votd" href="#read-${v.b}-${v.c}-${v.v}"><span class="k">${ic('book')} Verse of the day</span><span class="q">“${esc(v.q)}”</span><span class="r">${esc(v.ref)}</span>${v.x?`<span class="x">${esc(v.x)}</span>`:''}</a>`}
function qotdCard(){const q=pickDay(LIBX.quotes,3);if(!q)return'';const t=q.si!=null?SRC[q.si]:null;const href=t?`#talk-${q.si}`:`#read-${q.b}-${q.c}-${q.v}`;
  return`<a class="qotd" href="${href}"><span class="k">${ic('mic')} Quote of the day</span><span class="q">${q.sum?esc(q.q):'“'+esc(q.q)+'”'}</span>${q.sum?'<span class="lbl">Teaching summary</span>':''}<span class="who"><span class="avatar" aria-hidden="true">${t?face(q.sp):ic('book')}</span><span class="grow"><b>${esc(q.sp)}</b><span>${t?esc(t.ti)+' · '+esc(confName(t.d)):esc(q.ref)}</span></span></span></a>`}
function factCard(f,k='Did you know?'){return f?`<div class="dyk"><span class="k">${ic('star')} ${esc(k)}</span><b>${esc(f.h)}</b><p>${esc(f.t)}</p><span class="src">${libLink(f)}</span></div>`:''}
function pickLib(kind){
  if(kind==='trivia'){const all=LIBX.trivia;const ans=[...new Set(all.map(x=>x.a))];const typ=a=>/^(\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|forty|seventy)\b/i.test(a)?'n':/^[A-Z][a-z’']+$/.test(a)?'p':a.split(' ').length<=3?'s':'l';
    return shuffle(all.slice()).slice(0,5).map(x=>{const same=shuffle(ans.filter(a=>a!==x.a&&typ(a)===typ(x.a)));const pool=same.length>=3?same:shuffle(ans.filter(a=>a!==x.a));return{...x,mk:{prompt:esc(x.q),opts:shuffle([x.a,...pool.slice(0,3)]),ans:x.a,sub:'Scripture trivia'}}})}
  const hs=LIBX.history.filter(h=>/\b1[89]\d\d\b/.test(h.h));
  return shuffle(hs.slice()).slice(0,5).map(x=>{const tru=Math.random()<.5;let st=x.h;if(!tru){const y=+st.match(/\b1[89]\d\d\b/)[0];st=st.replace(String(y),String(y+[2,3,4,5,6,7][rnd(6)]*(Math.random()<.5?-1:1)))}return{...x,mk:{prompt:esc(st)+'.',opts:['True','False'],ans:tru?'True':'False',sub:'True or false?'}}})}
const historyView=async()=>({title:'Church History',back:true,html:`${tipRow('surprised','Did you know all this happened? Tap any fact to read the full account.')}<p class="lede" style="margin:0 0 12px">Short facts about the Restoration and the growth of the Church. Each one links to its source, so read the full account for context.</p>
  <a class="fcard gcard" href="#game-tf" style="margin-bottom:14px"><span class="tile">${ic('target')}</span><span class="grow"><span class="t">Church History: True or False</span><span class="s">Test yourself on dates and events</span></span>${ic('next')}</a>
  <div class="stack">${LIBX.history.map((h,i)=>`<div class="hfact"><span class="n">${i+1}</span><div class="grow"><b>${esc(h.h)}</b><p>${esc(h.t)}</p><span class="src">${libLink(h)}</span></div></div>`).join('')}</div>`});

/* ---------- references ---------- */
const NAMES=[];C.books.forEach(b=>[b.name,...b.al].forEach(n=>NAMES.push([n.toLowerCase(),b.id])));
NAMES.push(['doctrine & covenants','dc'],['dc','dc'],['d and c','dc'],['song of songs','song']);
NAMES.sort((a,b)=>b[0].length-a[0].length);
function parseRef(q){q=q.trim().replace(/\s+/g,' ').replace(/[–—]/g,'-');const ql=q.toLowerCase();
  let m=ql.match(/^(.+?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/);let name,c,v1,v2;
  if(m){name=m[1].trim();c=+m[2];v1=m[3]?+m[3]:0;v2=m[4]?+m[4]:v1}else{name=ql;c=0}
  let id=(NAMES.find(n=>n[0]===name)||[])[1];
  if(!id&&name.length>=2){const hit=NAMES.find(n=>n[0].startsWith(name)||n[0].replace(/[^a-z0-9 ]/g,'').startsWith(name.replace(/[^a-z0-9 ]/g,'')));if(hit)id=hit[1]}
  if(!id)return null;const b=BK[id];
  if(!c&&b.ch.length===1)c=1;
  if(c&&(c<1||c>b.ch.length))return null;
  if(v1&&v1>b.ch[c-1])return null;
  return{b:id,c,v1,v2:Math.min(v2||v1,c?b.ch[c-1]:0)}}
const chLabel=b=>b.id==='dc'?'Section':(b.id==='ps'?'Psalm':'Chapter');
function refStr(b,c,v1,v2){const B=BK[b];const n=B.id==='dc'?'D&C':B.name;if(!v1)return`${n} ${c}`;return`${n} ${c}:${v1}${v2&&v2!==v1?'–'+v2:''}`}
const fullCh=(b,c,v1,v2)=>v1<=1&&v2>=BK[b].ch[c-1];
const confName=d=>{const[y,m]=d.split('-');return`${m==='04'?'April':'October'} ${y}`};
const manName=f=>{const m=f.match(/^(\d{4})-(old-testament|new-testament|book-of-mormon|doctrine-and-covenants|youth-doctrinal-topics)-?(.*)$/)||[];const W={'old-testament':'Old Testament','new-testament':'New Testament','book-of-mormon':'Book of Mormon','doctrine-and-covenants':'Doctrine and Covenants','youth-doctrinal-topics':'Youth: Doctrinal Topics'};const A={'individuals-and-families':'Individuals and Families','primary':'Primary','sunday-school':'Sunday School','home-and-church':'Home and Church','':''};return{work:W[m[2]]||f,aud:A[m[3]]??m[3],year:+m[1]}};
function srcLine(si){const s=SRC[si];if(s.t==='gc')return{tag:'<span class="tag gc">Conference</span>',t:s.ti,sub:`${s.sp} · ${confName(s.d)}`,href:'#talk-'+si};const mn=manName(L.cfm[s.m].f);return{tag:'<span class="tag cfm">Come, Follow Me</span>',t:s.ti,sub:`${mn.work} ${mn.year}${mn.aud?' · '+mn.aud:''}${s.dt?' · '+s.dt:''}`,href:'#lesson-'+si}}
const srcLi=(si,extra='')=>{const x=srcLine(si);return`<li><a class="li" href="${x.href}"><span class="grow"><span class="row" style="gap:6px;flex-wrap:wrap">${x.tag}<span class="t">${esc(x.t)}</span></span><span class="s">${esc(x.sub)}${extra}</span></span>${ic('next')}</a></li>`};
const splitT=t=>{const m=t.match(/^(.*?’)[:.]\s*(.+)$/);return m?[m[1],m[2]]:[t,'']};
const srcDate=si=>{const s=SRC[si];return s.d};

/* ---------- ui helpers ---------- */
let toastT;function toast(t){let el=$('.toast');if(!el){el=document.createElement('div');el.className='toast pop';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>el.remove(),2600)}
function sheet(html,onMount){closeSheet();const s=document.createElement('div');s.className='scrim';s.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;s.addEventListener('click',e=>{if(e.target===s)closeSheet()});document.body.appendChild(s);document.body.style.overflow='hidden';onMount&&onMount(s.firstChild);s.querySelector('button,a,[tabindex]')?.focus({preventScroll:true})}
function closeSheet(){document.querySelector('.scrim')?.remove();document.body.style.overflow=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function applyTheme(){const t=S.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):S.theme;document.documentElement.dataset.theme=t;const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=t==='dark'?'#0A1628':'#F5F5F5';try{window.LiahonaNative&&window.LiahonaNative.setDark(t==='dark')}catch(e){}document.documentElement.style.setProperty('--fs',S.fs+'px')}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);

/* ---------- Come, Follow Me week ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function lessonRange(si){const s=SRC[si];const m=(s.dt||'').match(/^(\w+) (\d+)\s*[–-]\s*(?:(\w+) )?(\d+)$/);if(!m)return null;const y=+s.d;const m1=MONTHS.indexOf(m[1]),m2=m[3]?MONTHS.indexOf(m[3]):m1;if(m1<0||m2<0)return null;const y1=(m1===11&&m2===0)?y-1:y;return[new Date(y1,m1,+m[2]),new Date(y,m2,+m[4],23,59)]}
function thisWeek(){const now=new Date();for(const man of L.cfm.filter(x=>/home-and-church/.test(x.f))){for(const si of man.l){const r=lessonRange(si);if(r&&now>=r[0]&&now<=r[1])return si}}return null}

/* ---------- router ---------- */
let depth=0;
const top=(title,{back=false,actions=''}={})=>`<header class="top">${back?`<button class="ib" data-back aria-label="Back">${ic('back')}</button><h1>${esc(title)}</h1>`:title?`<h1 class="big">${esc(title)}</h1>`:`<a class="brand" href="#home">${logo()}<span>Project Liahona</span></a><span class="sp"></span>`}${actions}</header>`;
const topActs=()=>`<a class="ib" href="#search" aria-label="Search">${ic('search')}</a><a class="ib" href="#progress" aria-label="Progress">${ic('chart')}</a><a class="ib" href="#settings" aria-label="Settings">${ic('gear')}</a>`;
const NAV=[['home','Home','home'],['library','Scriptures','book'],['study','Study','study'],['games','Games','game'],['journal','Journal','journal']];
const SECTION={home:'home',library:'library',work:'library',book:'library',read:'library',cs:'library',study:'study',cfm:'study',manual:'study',lesson:'study',conf:'study',confs:'study',talk:'study',index:'study',search:'study',speakers:'study',games:'games',game:'games',journal:'journal',entry:'journal'};

/* ---------- streak widget and milestones ---------- */
const MILES=[3,7,14,30,50,100,150,200,365,500,730,1000];
if(!S.celebrated){S.celebrated={};const st0=streak();MILES.forEach(m=>{if(st0>=m)S.celebrated[m]=1});save()}
function streakCard(){if(!S.gam||!S.streakOn)return'';const st=streak(),done=studied(today()),h=new Date().getHours();
  const next=MILES.find(m=>m>st)||st+1,prev=[...MILES].reverse().find(m=>m<=st)||0;
  const lost=st===0&&Object.keys(S.days).some(k=>studied(k));const graced=S.graceNote===today()&&!done;const [pose,line]=graced?[MOOD.grace,'A grace day kept your streak safe. Study today to keep it going.']:done?[['champion','hooray','fist-pump','jump-big'][dayN()%4],st>1?'Streak safe for today. See you tomorrow!':'Day one done. See you tomorrow!']:lost?['missed','Your streak ended. Start a new one today!']:st===0?['hello','Start a new streak today.']:h>=21?['sleepy','Late-night study? Keep your streak going.']:h>=17?['please','Your streak needs you today. A few minutes is enough.']:h<12?['sunny','Good morning! Let’s keep it going.']:['wonder','Let’s study today to keep your streak.'];
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d});
  return`<section class="streak${done?' done':''}" aria-label="Study streak"><div class="st-top"><div class="grow"><div class="st-n">${ic('flame')}<b>${st}</b></div><p class="st-l">${esc(line)}</p><button class="st-grace" onclick="graceInfo()" aria-label="Grace days: ${S.grace}">${ic('shield')} ${S.grace} grace day${S.grace===1?'':'s'}</button></div>${mascot(pose,'Liahona')}</div>
  <div class="st-week">${days.map(d=>{const k=dkey(d),on=studied(k),isT=k===today();const g=!on&&S.graceDays[k];return`<span class="${on?'on':g?'g':''}${isT?' t':''}"><i>${on?ic('check'):g?ic('shield'):''}</i><small>${'SMTWTFS'[d.getDay()]}</small></span>`}).join('')}</div>
  <div class="st-goal"><span>${st>=next?'':`${next-st} more day${next-st===1?'':'s'} to a ${next}-day streak`}</span><span class="bar"><i style="width:${Math.round((st-prev)/(next-prev)*100)}%"></i></span></div>${rankLine()}</section>`}
const RANKS=[[0,'Spark'],[60,'Ember'],[180,'Candle'],[360,'Lamp'],[600,'Lantern'],[900,'Beacon'],[1250,'Lighthouse'],[1600,'Morning Star']];
function rankStats(){let days=0,mins=0,pts=0;const d=new Date();for(let i=0;i<30;i++){const k=dkey(d);const m=Math.floor(((S.days[k]||{}).sec||0)/60);if(studied(k)){days++;pts+=15}mins+=m;pts+=Math.min(m,45);d.setDate(d.getDate()-1)}
  let i=0;while(i+1<RANKS.length&&pts>=RANKS[i+1][0])i++;return{days,mins,pts,i,name:RANKS[i][1],next:RANKS[i+1]||null,from:RANKS[i][0]}}
function rankBadge(i,sz=40){return`<img class="emb rk${i}" src="img/rank-${i+1}.webp" width="${sz}" height="${sz}" alt="" aria-hidden="true" decoding="async">`}
function levelBadge(n,sz=40){return`<img class="emb" src="img/level-${n}.webp" width="${sz}" height="${sz}" alt="" aria-hidden="true" decoding="async">`}
function rankLine(){if(!S.gam)return'';const r=rankStats();return`<a class="st-rank" href="#progress">${rankBadge(r.i,28)}<span class="grow"><b>${esc(r.name)}</b> rank · ${r.pts} pts</span>${r.next?`<span class="small">${r.next[0]-r.pts} to ${esc(r.next[1])}</span>`:''}${ic('next')}</a>`}
function rankCard(){if(!S.gam)return'';const r=rankStats();const pct=r.next?(r.pts-r.from)/(r.next[0]-r.from):1;
  return`<div class="card rankc"><div class="row" style="align-items:center;gap:14px">${rankBadge(r.i,64)}<div class="grow"><p class="kicker" style="margin:0">Study rank · last 30 days</p><b style="font-size:22px;letter-spacing:-.02em">${esc(r.name)}</b><div class="bar" style="margin:8px 0 6px"><i style="width:${Math.round(pct*100)}%"></i></div><p class="tiny muted" style="margin:0">${r.pts} points${r.next?` · ${r.next[0]-r.pts} to ${esc(r.next[1])}`:' · Highest rank'}</p></div></div>
  <div class="rk-split"><div><b>${r.days}<small>/30</small></b><span>days studied</span><em>15 pts each</em></div><div><b>${r.mins}</b><span>minutes studied</span><em>1 pt per minute, up to 45 a day</em></div></div>
  <div class="rk-ladder">${RANKS.map(([p,n],j)=>`<button type="button" data-rk="${j}" class="${j<=r.i?'on':''}${j===r.i?' cur':''}" aria-label="${esc(n)} rank: how to earn it">${rankBadge(j,36)}<small>${esc(n)}</small></button>`).join('')}</div>
  <p class="tiny muted" style="margin:10px 0 0">A little every day ranks higher than one long session. Reading time counts on its own while a chapter, talk or lesson is open.</p></div>`}
function checkRank(){{const _r=rankStats();if(_r.i>(S.rankBest||0))S.rankBest=_r.i}if(!S.gam)return;const r=rankStats();if(S.rankTier<0){S.rankTier=r.i;save();return}if(r.i>S.rankTier){S.rankTier=r.i;save();setTimeout(()=>rankUp(r),400)}else if(r.i<S.rankTier){S.rankTier=r.i;save()}}
function rankUp(r){if(document.querySelector('.cele'))return setTimeout(()=>rankUp(r),800);sfx('levelup');const o=document.createElement('div');o.className='cele';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','New rank '+r.name);
  o.innerHTML=`<div class="cele-in">${rankBadge(r.i,120)}<h2>New rank: ${esc(r.name)}</h2><p>You studied ${r.days} of the last 30 days, for ${r.mins} minutes. Keep showing up.</p><button class="btn block" id="cok">Continue</button></div>`;
  document.body.appendChild(o);document.body.style.overflow='hidden';const close=()=>{o.remove();document.body.style.overflow=''};o.querySelector('#cok').onclick=close;o.querySelector('#cok').focus();o.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}
const MSG={3:'Three days in a row. A habit is starting!',7:'A full week with the scriptures.',14:'Two weeks strong. Keep going!',30:'A whole month of daily study!',365:'A whole year of daily scripture study!'};
function celebrate(n){sfx('streak');document.querySelector('.cele')?.remove();const o=document.createElement('div');o.className='cele';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',n+'-day streak');
  const conf=[...Array(26)].map((_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%9)*.18}s;background:${['#E8EFF8','#93AEDA','#F7C948','#F4A6B6','#FFFFFF'][i%5]}"></i>`).join('');
  o.innerHTML=`<div class="confetti" aria-hidden="true">${conf}</div><div class="cele-in"><div class="burst"><span class="num">${n}</span></div>${mascot(n>=365?'birthday':n>=30?'balloons':'party','Liahona celebrating')}<h2>${n}-day streak!</h2><p>${esc(MSG[n]||n+' days in a row. Your consistency is inspiring.')}</p><button class="btn block" id="cok">Continue</button><button class="btn ghost block" id="csh">${ic('share')} Share</button></div>`;
  document.body.appendChild(o);document.body.style.overflow='hidden';const close=()=>{o.remove();document.body.style.overflow=''};
  o.querySelector('#cok').onclick=close;o.querySelector('#cok').focus();
  o.querySelector('#csh').onclick=()=>{const t=`I’ve studied the scriptures ${n} days in a row with Project Liahona!`;const cp=()=>navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast('Copied, ready to share'),()=>toast('Sharing is not available here')):toast('Sharing is not available here');if(navigator.share)navigator.share({text:t}).catch(e=>{if(!e||e.name!=='AbortError')cp()});else cp()};
  o.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}
function checkMilestone(){checkRank();applyGrace();syncWidget();if(!S.gam||!S.streakOn||!studied(today()))return;earnGrace();if(NATIVE&&window.LiahonaNative.setStudied)try{window.LiahonaNative.setStudied(today())}catch(e){}const st=streak();const hit=MILES.filter(m=>st>=m&&!S.celebrated[m]);if(!hit.length)return;hit.forEach(m=>S.celebrated[m]=1);save();setTimeout(()=>celebrate(hit[hit.length-1]),350)}

async function render(){
  closeSheet();applyTheme();
  const h=decodeURIComponent(location.hash.slice(1))||'home';
  const [r,...a]=h.split('-');const arg=a.join('-');
  const app=$('#app');
  const V=VIEWS[r]||VIEWS.home;
  if(!['read','talk','lesson','seml','instl','instr'].includes(r)&&document.body.classList.contains('zen'))setZen(false);
  let out;try{out=await V(arg)}catch(e){console.error(e);out={title:'Something went wrong',back:true,html:`<div class="empty">${mascot('rain','')}<p>${esc(e.message)}</p><a class="btn" href="#home">Go home</a></div>`}}
  const sec=SECTION[r]||'';
  app.innerHTML=top(out.title||'',{back:out.back,actions:out.back?(out.actions||''):topActs()})+`<main id="main" tabindex="-1">${out.html}</main>`+
    `<nav class="nav" aria-label="Primary">${NAV.map(([k,l,i])=>`<a href="#${k}" ${sec===k?'aria-current="page"':''}><i>${ic(i)}</i><span>${l}</span></a>`).join('')}</nav>`;
  if(!out.keepScroll)window.scrollTo(0,0);
  out.after&&out.after();
  checkMilestone();
}
window.addEventListener('hashchange',()=>{depth++;render()});
window.addEventListener('scroll',()=>{const t=document.querySelector('.top');if(t)t.classList.toggle('scrolled',window.scrollY>4)},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('[data-back]')){if(depth>0){depth-=2;history.back()}else location.hash='home'}});


/* ---------- reading talks and lessons ---------- */
const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const LINK_RE=new RegExp('(^|[^\\w])('+[...new Set(C.books.flatMap(b=>[b.name,...b.al]))].map(esc).sort((a,b)=>b.length-a.length).map(reEsc).join('|')+')\\s(\\d+)(?::(\\d+)((?:[–-]\\d+)?(?:,\\s?\\d+(?:[–-]\\d+)?)*))?','g');
function linkify(h){return h.replace(LINK_RE,(m,pre,name,c,v,rest)=>{const r=parseRef(name.replace(/&amp;/g,'&')+' '+c+(v?':'+v:''));if(!r)return m;return`${pre}<a class="sref" href="#read-${r.b}-${r.c}${r.v1?'-'+r.v1:''}">${name} ${c}${v?':'+v+(rest||''):''}</a>`})}
function markup(t){let h=esc(t);let had=false;h=h.replace(/⟦([\w-]+)\.(\d+)\.(\d+)\.(\d+)\|(.*?)⟧/g,(m,b,c,v1,v2,tx)=>{had=true;if(!BK[b]||+c>BK[b].ch.length)return tx;return`<a class="sref" href="#read-${b}-${c}${+v1?'-'+v1:''}">${tx}</a>`});h=had?h:linkify(h);return h.indexOf('⟬')<0?h:h.replace(/⟬(\d+)⟭/g,'<sup class="fnr"><a href="#" data-n="$1" role="button" aria-label="Note $1">$1</a></sup>')}
function prose(paras,pk){return paras.map(([k,t],i)=>{const key=pk?pk+'.'+i:'';const at=pk&&k!=='h'?` data-p="${i}" class="pp${k==='l'?' pl':''}${S.phl[key]?' hl-'+S.phl[key]:''}"`:(k==='l'?' class="pl"':'');const ni=key&&S.pn[key]?`<span class="note-ic" aria-label="has note">${ic('pen')}</span>`:'';return k==='h'?(/, by |^Image|^Illustration|^Photo|\(video\)$/.test(t)?`<p class="cap">${esc(t)}</p>`:`<h3 class="ph">${markup(t)}</h3>`):k==='q'?`<blockquote${at}>${markup(t)}${ni}</blockquote>`:`<p${at}>${markup(t)}${ni}</p>`}).join('')}

/* ---------- views ---------- */
const VIEWS={};
VIEWS.home=async()=>{
  const lv=level(),x=totalXP(),st=streak(),d=day();const goalSec=S.goal*60;const pct=Math.min(1,d.sec/goalSec);
  const wk=thisWeek();const w=wk!=null?SRC[wk]:null;const first=w&&w.rd[0];
  const hour=new Date().getHours();const greet=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  const J=S.journey[today()]||{};const steps=[['read','Read',first?`Read ${refStr(first[0],first[1],0)}`:'Read a chapter'],['understand','Understand','Open the chapter summary and a verse study panel'],['discover','Discover','Explore a talk or lesson that cites the passage'],['practice','Practice','Finish a short scripture game'],['reflect','Reflect','Write a journal reflection']];
  const curI=steps.findIndex(s=>!J[s[0]]);const done=steps.filter(s=>J[s[0]]).length;
  const missed=Object.keys(S.days).length>0&&!studied(today())&&!studied(dkey(new Date(Date.now()-864e5)));
  const lunch=!missed&&curI!==-1&&hour>=11&&hour<13;const msg=lunch?'Lunch time! Feast upon the words of Christ.':missed?'Welcome back. Every new day is a fresh chance to learn.':curI===-1?'You finished today’s journey. Well done!':st>0&&!(S.gam&&S.streakOn)?`${st}-day streak. One day at a time.`:'Let’s find direction in the scriptures today.';
  const nm=(S.name||'').trim();const [wt,wr]=w?splitT(w.ti):['',''];
  return{html:`
  <div class="greet"><div><h2>${nm?`Hi, ${esc(nm)}!`:esc(greet)}</h2><p>${S.gam&&S.streakOn?(nm?esc(greet)+'. ':'')+esc(msg):(nm?esc(greet)+'. ':'')+'Let’s study today.'}</p></div></div>
  ${S.gam&&S.streakOn?'':`<section class="hero" aria-label="Liahona">${heroArt()}${mascot(lunch?'hungry':missed?'welcome-back':curI===-1?(hour>=21?'calm-night':'waving-goodbye'):hour>=21?'calm-night':'happy')}<div class="say">${esc(msg)}</div></section>`}
  ${streakCard()}
  ${remindCard()}
  <a class="quickbtn" href="#quick"><span class="tile">${ic('clock')}</span><span class="grow"><b>${S.quick.day===today()?'Another 5-minute study':'5-minute study'}</b><span>A verse, a question and a thought</span></span><span class="go" aria-hidden="true">${ic('play')}</span></a>
  <div class="home-grid"><div>
  ${votdCard()}
  ${w?`<a class="wk-card" href="#lesson-${wk}"><span class="tile">${ic('cal')}</span><span class="grow"><span class="k">This week’s Come, Follow Me</span><span class="t">${esc(wt)}</span>${wr?`<span class="s">${esc(wr)}</span>`:''}<span class="s">${esc(w.dt)}</span></span>${ic('next')}</a>`:''}
  ${S.gam?`<div class="stats"><div class="stat"><div class="si">${ic('flame')}<b>${S.streakOn?st:'–'}</b></div><span>${S.streakOn?'Day streak':'Streak off'}</span></div><div class="stat"><div class="si">${ic('layers')}<b>${x}</b></div><span>XP</span></div><div class="stat"><div class="si">${levelBadge(lv.n,24)}<b>Lv. ${lv.n}</b></div><span>${esc(lv.name)}</span></div></div>`:''}
  <div style="margin-top:14px">${first?`<a class="btn block" href="#read-${first[0]}-${first[1]}">${ic('play')} Start studying</a>`:`<a class="btn block" href="#library">${ic('book')} Open scriptures</a>`}</div>
  ${S.last?`<a class="cont" href="#read-${S.last.b}-${S.last.c}" style="margin-top:12px"><span class="tile">${ic('book')}</span><span class="grow"><span class="k">Continue reading</span><span class="t">${esc(refStr(S.last.b,S.last.c))}</span><span class="s">${esc(WK[BK[S.last.b].work].name)}</span></span><span class="go" aria-hidden="true">${ic('play')}</span></a>`:''}
  <div class="card goal" style="margin-top:12px">${ring(pct,88,Math.round(pct*100)+' percent of daily goal',`<text x="44" y="49" text-anchor="middle" font-size="16" font-weight="750" fill="currentColor" id="tmin">${Math.floor(d.sec/60)}m</text>`,'tring')}
   <div class="grow"><b>Daily goal · ${S.goal} min</b><div class="small muted" id="tstate">${S.timer?'Study timer running. It pauses when you leave the app.':'Start the timer when you sit down to study.'}</div>
   <div class="row" style="margin-top:10px"><button class="btn sm${S.timer?' soft':''}" id="tbtn">${S.timer?ic('pause')+' Pause':ic('play')+' Start timer'}</button></div></div></div>
  </div><div>
  ${qotdCard()}
  <div class="sh"><h2 class="h2">Today’s learning journey</h2><span class="n">${done}/5</span></div>
  <div class="card"><ol class="journey">${steps.map(([k,t,s],i)=>`<li class="${J[k]?'done':i===curI?'cur':''}"><span class="dot">${J[k]?ic('check'):i+1}</span><span><b>${t}</b><br><span class="small muted">${esc(s)}</span></span><span>${J[k]?'<span class="tiny muted">Done</span>':''}</span></li>`).join('')}</ol>
  <p class="tiny muted" style="margin:8px 0 0">Steps tick off as you do them. You are free to study in any order.</p></div>
  <h2 class="h2">Explore</h2>
  <div class="stack">
   <a class="fcard" href="#confs"><span class="tile">${ic('mic')}</span><span class="grow"><span class="t">General Conference</span><span class="s">${L.stats.talks.toLocaleString()} talks by session and speaker</span></span>${ic('next')}</a>
   <a class="fcard" href="#cfm"><span class="tile">${ic('cal')}</span><span class="grow"><span class="t">Come, Follow Me</span><span class="s">${L.cfm.length} manuals, 2019–2027</span></span>${ic('next')}</a>
   <a class="fcard" href="#index"><span class="tile">${ic('layers')}</span><span class="grow"><span class="t">Scripture Citation Index</span><span class="s">Which talks and lessons cite each verse</span></span>${ic('next')}</a>
  </div></div></div>`,after(){
    $('#tbtn').onclick=()=>{S.timer=S.timer?null:Date.now();save();render()};
    if($('#rmset')){$('#rmset').onclick=()=>{const [h,m]=($('#rmt').value||'20:00').split(':').map(Number);setRemind(true,h,m);render()};$('#rmno').onclick=()=>{S.remindAsked=true;save();render()}}
  }}};
function journey(k){const t=today();const J=S.journey[t]||(S.journey[t]={});if(!J[k]){J[k]=1;save();if(['read','understand','discover','practice','reflect'].every(s=>J[s]))xp('journey:'+t,20,'Daily study session')}}

const workProg=w=>{const bs=C.books.filter(b=>b.work===w.id);let tot=0,rd=0;bs.forEach(b=>{tot+=b.ch.length;b.ch.forEach((_,i)=>{if(S.read[b.id+'.'+(i+1)])rd++})});return{bs,tot,rd}};
const bkProg=b=>b.ch.filter((_,i)=>S.read[b.id+'.'+(i+1)]).length;
VIEWS.library=async()=>({title:'Scriptures',html:`${tipRow('reading',S.last?'Welcome back. Pick up where you left off, or open any book.':'Choose a book to begin. Your place is saved as you read.')}
  <div class="works">${C.works.map((w,i)=>{const p=workProg(w);const[icn,col]=WSTYLE[w.id]||['book','#103B7D'];const one=p.bs.length===1;return`<a class="cover${C.works.length%2&&i===C.works.length-1?' wide':''}" href="#work-${w.id}" style="--wc:${col}"><span class="vb" aria-hidden="true"><img class="art-l" src="img/vol-${w.id}-light.webp" alt=""><img class="art-d" src="img/vol-${w.id}-dark.webp" alt=""></span><div><b>${esc(w.name)}</b><span>${one?`${p.tot} ${chLabel(p.bs[0]).toLowerCase()}s`:`${p.bs.length} books`}</span><span class="pct">${p.rd?`${Math.max(1,Math.round(p.rd/p.tot*100))}% read`:'Not started'}</span>${p.rd?`<span class="vbar" aria-hidden="true"><i style="width:${Math.max(2,p.rd/p.tot*100).toFixed(1)}%"></i></span>`:''}</div></a>`}).join('')}</div>
  ${S.last?`<a class="cont" href="#read-${S.last.b}-${S.last.c}" style="margin-top:16px"><span class="tile">${ic('book')}</span><span class="grow"><span class="k">Continue reading</span><span class="t">${esc(refStr(S.last.b,S.last.c))}</span><span class="s">${esc(WK[BK[S.last.b].work].name)}</span></span><span class="go" aria-hidden="true">${ic('play')}</span></a>`:''}
  ${S.recent.length>1?`<h3 class="h3">Recently opened</h3><div class="recents">${S.recent.slice(0,10).map(r=>`<a href="#read-${r.b}-${r.c}"><b>${esc(refStr(r.b,r.c))}</b><span>${esc(WK[BK[r.b].work].name)}</span></a>`).join('')}</div>`:''}
  <div class="sh"><h3 class="h3">Bookmarks</h3>${S.bm.length?`<span class="n">${S.bm.length}</span>`:''}</div>${S.bm.length?`<ul class="list">${S.bm.map(k=>{const[b,c,v]=k.split('.');return`<li><a class="li" href="#read-${b}-${c}${v?'-'+v:''}"><span class="tile">${ic('bm')}</span><span class="grow"><span class="t">${esc(refStr(b,+c,+v||0))}</span><span class="s" style="display:block">${esc(WK[BK[b].work].name)}</span></span>${ic('next')}</a></li>`}).join('')}</ul>`:`<div class="card empty slim"><span class="tile" style="margin:0 auto 6px">${ic('bm')}</span><p class="small">Tap any verse, then the bookmark button, to save it here.</p></div>`}
  <h3 class="h3">Library check</h3><a class="fcard" href="#audit"><span class="tile">${ic('audit')}</span><span class="grow"><span class="t">Coverage audit</span><span class="s">Every book, chapter and verse counted against the expected totals</span></span>${ic('next')}</a>`});
VIEWS.work=async id=>{const w=WK[id];const bs=C.books.filter(b=>b.work===id);const p=workProg(w);const[icn,col]=WSTYLE[id]||['book','#103B7D'];return{title:w.name,back:true,html:`
  <div class="bookhead" style="--wc:${col}"><span class="tile lg">${ic(icn)}</span><div><h2 class="h1" style="margin:0">${esc(w.name)}</h2><p class="lede">${bs.length} ${bs.length===1?'book':'books'} · ${p.tot.toLocaleString()} ${bs.length===1?chLabel(bs[0]).toLowerCase()+'s':'chapters'}${p.rd?` · ${p.rd} read`:''}</p></div></div>
  <ul class="list" style="margin-top:14px">${bs.map(b=>{const n=bkProg(b);return`<li><a class="li" href="${b.ch.length===1?'#read-'+b.id+'-1':'#book-'+b.id}"><span class="grow"><span class="t">${esc(b.name)}</span><span class="s" style="display:block">${b.ch.length} ${chLabel(b).toLowerCase()}${b.ch.length===1?'':'s'}${n?` · ${n} read`:''}</span>${n?`<span class="bar" style="display:block;height:4px;margin-top:7px;max-width:220px"><i style="width:${Math.max(3,n/b.ch.length*100).toFixed(1)}%"></i></span>`:''}</span>${n===b.ch.length?`<svg class="chk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Finished"><path d="${P.checkc}"/></svg>`:ic('next')}</a></li>`}).join('')}</ul>`}};
VIEWS.book=async id=>{const b=BK[id];const n=bkProg(b);const lastC=S.last&&S.last.b===id?S.last.c:0;return{title:b.name,back:true,html:`
  <p class="kicker">${esc(WK[b.work].name)}</p><h2 class="h1">${esc(b.name)}</h2>
  <div class="prog" style="margin:8px 0 18px"><span class="small muted">${n} of ${b.ch.length} ${chLabel(b).toLowerCase()}s read</span><div class="bar"><i style="width:${(n/b.ch.length*100).toFixed(1)}%"></i></div></div>
  ${bookSum(id)}
  <div class="sh" style="margin-top:0"><h3 class="h3">${chLabel(b)}s</h3>${lastC?`<a href="#read-${id}-${lastC}">Continue ${lastC}</a>`:''}</div>
  <div class="chgrid">${b.ch.map((_,i)=>`<a href="#read-${id}-${i+1}" class="${lastC===i+1?'last':S.read[id+'.'+(i+1)]?'read':''}" aria-label="${chLabel(b)} ${i+1}${S.read[id+'.'+(i+1)]?', read':''}">${i+1}</a>`).join('')}</div>
  <a class="fcard" href="#cs-${id}" style="margin-top:20px"><span class="tile">${ic('layers')}</span><span class="grow"><span class="t">Study ${esc(b.name)}</span><span class="s">Chapter-by-chapter overviews, studies and knowledge checks</span></span>${ic('next')}</a>
  <a class="fcard" href="#index-${id}" style="margin-top:10px"><span class="tile">${ic('bars')}</span><span class="grow"><span class="t">${esc(b.name)} in the Citation Index</span><span class="s">How often each ${chLabel(b).toLowerCase()} is cited</span></span>${ic('next')}</a>
  <details class="card bcx" id="bcx" ${S.bcxOpen?'open':''}><summary><b>${chLabel(b)} by ${chLabel(b).toLowerCase()}</b></summary><ol class="bcl" id="bcl"><li class="small muted">Loading…</li></ol></details>`,after(){
  const d=$('#bcx');if(d)d.addEventListener('toggle',()=>{S.bcxOpen=d.open;save()});
  getBook(id).then(bk=>{const el=$('#bsi');if(el&&bk.intro){el.textContent=bk.intro;el.hidden=false;el.onclick=()=>el.classList.toggle('open')}}).catch(()=>{});
  Promise.all([getExplain(id).catch(()=>null),getStudy(id).catch(()=>null)]).then(()=>getBook(id)).then(bk=>{const ol=$('#bcl');if(!ol)return;const ex=EXPL[id]||{};
   ol.innerHTML=b.ch.map((_,i)=>{const c=i+1;const m=((STUDY[id]||{})[c]||{}).chapter_overview||(S.ai['chapter:'+id+'.'+c+'.0']||ex[c]||{}).meaning||(bk.h&&bk.h[c])||'';const rd=S.read[id+'.'+c];
    return`<li><a href="#read-${id}-${c}"><span class="bcn${rd?' rd':''}">${c}</span><span class="bct">${esc(m.length>170?m.slice(0,170)+'…':m)}</span></a></li>`}).join('')}).catch(()=>{const ol=$('#bcl');if(ol)ol.innerHTML='<li class="small muted">Could not load the chapter list.</li>'})}}};

function verseCites(id,cites,c,v){const out=[];for(const[v1,v2,si,k]of(cites[c]||[]))if(v>=v1&&v<=v2&&!fullCh(id,c,v1,v2))out.push([si,k]);return out}
VIEWS.read=async arg=>{
  const m=arg.match(/^(.+?)-(\d+)(?:-(\d+))?$/);if(!m)throw new Error('Unknown passage');const id=m[1],c=+m[2],vsel=m[3]?+m[3]:0;const b=BK[id];if(!b||c<1||c>b.ch.length)throw new Error('That chapter is not in this library.');
  const [bk,ct,nt]=await Promise.all([getBook(id),getCites(id),S.fnOn?getNotes(id):{},S.dictOn?getDict():null]);const ns=(nt||{})[c]||{};
  S.last={b:id,c};S.recent=[{b:id,c},...S.recent.filter(r=>!(r.b===id&&r.c===c))].slice(0,12);save();journey('read');
  const vs=bk.v[c-1];const head=bk.h[c];const chCites=(ct[c]||[]).filter(([v1,v2])=>fullCh(id,c,v1,v2));
  const counts=vs.map((_,i)=>verseCites(id,ct,c,i+1).filter(x=>x[1]==='c').length);
  const isRead=S.read[id+'.'+c];await Promise.all([getExplain(id).catch(()=>null),getStudy(id).catch(()=>null)]);const ex=chapterStudy(id,c);
  const html=`<div class="reader classic"><p class="kicker rbook">${esc(WK[b.work].name)}${WK[b.work].name===b.name?'':' · '+esc(b.name)}</p><h2 class="chead">${b.ch.length>1||id==='dc'?`${id==='dc'?'Section':'Chapter'} ${c}`:esc(b.name)}</h2>
   ${c===1&&bk.intro?`<p class="summary intro">${esc(bk.intro)}</p>`:''}
   ${head?`<p class="summary chsum">${esc(head).replace(/\b(b\.c\.|a\.d\.)/gi,m=>`<span class="sc">${m.toLowerCase()}</span>`)}</p>`:''}
   ${ex?`<details class="chex" id="chex" ${S.chexOpen?'open':''}><summary>${ic('spark')} Chapter explanation</summary>${SE.render(ex.st,{books:SEB,mode:'quick',ic})}<a class="btn sm soft chexgo" href="#cs-${id}-${c}">${ic('layers')} Open the full study</a></details>`:''}
   <div class="rtools"><button class="chip pri" id="chstudy">${ic('spark')} ${ex&&ex.src==='full'?'Full chapter study':'Chapter study'}</button>${chCites.length?`<button class="chip" id="chcites">${ic('mic')} ${chCites.length} lessons & talks</button>`:''}<a class="chip" href="#index-${id}-${c}">${ic('bars')} Citation index</a>${semFor(id,c).length?`<button class="chip" id="chsem">${ic('book')} ${semFor(id,c).length} Seminary lesson${semFor(id,c).length>1?'s':''}</button>`:''}</div>
   <div class="verses" id="verses">${vs.map((t,i)=>{const k=`${id}.${c}.${i+1}`;return`<span class="v ${S.hl[k]?'hl-'+S.hl[k]:''}" data-v="${i+1}" id="v${i+1}" tabindex="0" role="button" aria-label="Verse ${i+1}"><span class="vn">${i+1}</span><span class="vx">${markVerse(t,ns[i+1])}${S.notes[k]?`<span class="note-ic" aria-label="has note">${ic('pen')}</span>`:''}</span>${counts[i]?`<span class="cc" aria-label="${counts[i]} citations">${counts[i]}</span>`:''}</span>`}).join('')}</div>
   ${LIBX.facts.filter(f=>f.b===id&&c>=f.c&&c<=(f.c2||f.c)).map(f=>factCard(f)).join('')}
   <p class="rnote">Tap a verse to highlight, bookmark, copy or add a note. Tap a blue word for its footnote, or an underlined word for its meaning. Numbers on the right count the conference talks and lessons that cite it.</p>
   <div style="margin-top:18px"><button class="btn block${isRead?' soft':''}" id="mark">${ic('check')} ${isRead?'Read today':'Mark chapter as read'}</button></div>
   <div class="pager">${prevNext(id,c)}</div></div>`;
  return{title:`${refStr(id,c)}`,back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html,after(){
    const el=$('#verses');
    const open=v=>verseSheet(id,c,v,vs[v-1],ct);
    el.addEventListener('click',e=>{const f=e.target.closest('.fn'),d=e.target.closest('.dw'),s=e.target.closest('.v');if(f&&s){e.preventDefault();const n=(ns[+s.dataset.v]||[]).find(x=>x[0]===f.dataset.fn);if(n){fnSheet(id,c,+s.dataset.v,n);return}}if(d){wordSheet(d.dataset.w);return}const wm=e.target.closest('mark.wh');if(wm&&s){clearTimeout(window.__vt);whlSheet(id,c,+s.dataset.v,+wm.dataset.i,el);return}if(s){if(String(getSelection()).trim())return;clearTimeout(window.__vt);window.__vt=setTimeout(()=>{if(String(getSelection()).trim())return;open(+s.dataset.v)},280)}});
    $('#chsem')&&($('#chsem').onclick=()=>sheet(`<h3 class="h2" style="margin-top:0">Seminary lessons</h3><p class="small muted">${esc(SEMI.sem.t)} lessons for ${esc(refStr(id,c))}.</p><ul class="list">${semFor(id,c).map(n=>semLi(n)).join('')}</ul>`));
    zenTaps($('.reader'));whlInit(el,id,c);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(e.target.closest('.fn,.dw')){e.preventDefault();e.target.click();return}const s=e.target.closest('.v');if(s){e.preventDefault();open(+s.dataset.v)}}});
    $('#mark').onclick=()=>{if(S.read[id+'.'+c]===today())return;S.read[id+'.'+c]=today();sfx('pop');act('read');xp(`read:${id}.${c}:${today()}`,15,'Scripture reading');save();render()};
    $('#fsup').onclick=()=>{S.fs=Math.min(28,S.fs+1);save();applyTheme()};$('#fsdown').onclick=()=>{S.fs=Math.max(14,S.fs-1);save();applyTheme()};
    $('#chstudy').onclick=()=>{location.hash=`cs-${id}-${c}`};
    $('#chcites')&&($('#chcites').onclick=()=>sheet(`<h3 class="h2" style="margin-top:0">Whole-chapter references</h3><p class="small muted">Lessons and talks that assign or cite all of ${esc(refStr(id,c))}.</p><ul class="list">${sortSrc(chCites.map(x=>x[2])).map(si=>srcLi(si)).join('')}</ul>`));
    const cx=$('#chex');if(cx)cx.addEventListener('toggle',()=>{S.chexOpen=cx.open;save()});
    if(vsel){const t=$('#v'+vsel);if(t){t.classList.add('sel');t.scrollIntoView({block:'center'})}}
  }};
};
function paraSheet(pk,i,el,label,href){const key=pk+'.'+i;const cl=el.cloneNode(true);cl.querySelectorAll('.fnr,.note-ic').forEach(x=>x.remove());const text=cl.textContent.trim();
  sheet(`<div class="shh"><b>${esc(label)}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
   <div class="vt pvt">${esc(text.length>420?text.slice(0,420)+'…':text)}</div>
   <div class="hlrow"><div class="hls" role="group" aria-label="Highlight">${[['y','var(--hl-y)','Yellow'],['g','var(--hl-g)','Green'],['b','var(--hl-b)','Blue'],['r','var(--hl-r)','Rose']].map(([h,col,n])=>`<button class="sw" style="background:${col}" data-hl="${h}" aria-pressed="${S.phl[key]===h}" aria-label="Highlight ${n}"></button>`).join('')}<button class="chip" data-hl="">Clear</button></div><span class="sp"></span><button class="ib" id="pcp" aria-label="Copy">${ic('copy')}</button></div>
   <label class="small muted" for="pnt" style="display:block;margin-top:14px">My note, saved on this device only</label><textarea id="pnt" style="margin-top:8px;min-height:120px" placeholder="What stands out to you here?">${esc((S.pn[key]||{}).t||'')}</textarea>
   <div class="row" style="margin-top:10px"><button class="btn sm" id="pns">${ic('check')} Save note</button></div>`,sh=>{
    const keep=()=>{const has=S.phl[key]||S.pn[key];if(has){S.pmeta=S.pmeta||{};S.pmeta[key]={x:text.slice(0,200),l:label,h:href,at:Date.now()}}else if(S.pmeta)delete S.pmeta[key]};
    sh.querySelectorAll('[data-hl]').forEach(b=>b.onclick=()=>{const h=b.dataset.hl;if(h)S.phl[key]=h;else delete S.phl[key];keep();save();el.classList.remove('hl-y','hl-g','hl-b','hl-r');if(h)el.classList.add('hl-'+h);sh.querySelectorAll('.sw').forEach(x=>x.setAttribute('aria-pressed',x.dataset.hl===h));if(h)sfx('pop')});
    sh.querySelector('#pcp').onclick=()=>{navigator.clipboard?.writeText(`${text}\n— ${label}`).then(()=>toast('Copied'),()=>toast('Copy is not available here'))};
    sh.querySelector('#pns').onclick=()=>{const t=sh.querySelector('#pnt').value.trim();if(t)S.pn[key]={t,at:Date.now()};else delete S.pn[key];keep();save();
      const ni=el.querySelector('.note-ic');if(t&&!ni)el.insertAdjacentHTML('beforeend',`<span class="note-ic" aria-label="has note">${ic('pen')}</span>`);if(!t&&ni)ni.remove();closeSheet();toast(t?'Note saved':'Note removed')};
  })}
function paraTaps(root,pk,label,href){if(!root)return;root.addEventListener('click',e=>{if(e.target.closest('a,button,summary,details'))return;const pe=e.target.closest('[data-p]');if(!pe)return;
  clearTimeout(window.__vt);window.__vt=setTimeout(()=>paraSheet(pk,+pe.dataset.p,pe,label,href),280)});zenTaps(root)}
function fsBind(){const u=$('#fsup'),d=$('#fsdown');if(u)u.onclick=()=>{S.fs=Math.min(28,S.fs+1);save();applyTheme()};if(d)d.onclick=()=>{S.fs=Math.max(14,S.fs-1);save();applyTheme()}}
function refSheet(b,c,v1,v2,segs,title){if(!BK[b])return;segs=segs&&segs.length?segs:(v1?[[v1,v2||v1]]:null);sheet(`<div class="shh"><b>${esc(title||refStr(b,c,v1,v2))}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div><div class="rfs"><p class="small muted">Loading…</p></div><div class="row" style="margin-top:12px"><a class="btn sm" href="#read-${b}-${c}${v1?'-'+v1:''}" data-close>${ic('book')} Open chapter</a></div>`,async sh=>{
  const box=sh.querySelector('.rfs');try{const bk=await getBook(b);const vs=bk.v[c-1]||[];let h='',left=80;
   const sg=segs||[[1,Math.min(vs.length,3)]];sg.forEach(([a,z],k)=>{z=Math.min(Math.max(z,a),vs.length,a+left-1);if(a>vs.length||left<=0)return;if(k)h+='<p class="rfgap" aria-hidden="true">· · ·</p>';h+=vs.slice(a-1,z).map((t,j)=>`<p class="rfv"><sup>${a+j}</sup>${esc(t)}</p>`).join('');left-=z-a+1});
   box.innerHTML=(h+(!segs&&vs.length>3?`<p class="tiny muted">First verses of the chapter.</p>`:''))||'<p class="small muted">Verse not found.</p>'}catch(e){box.innerHTML='<p class="small muted">Could not open this verse.</p>'}})}
function noteSheet(n){const T=window.__tnotes;const x=T&&T.n[n-1];if(!x)return;sheet(`<div class="shh"><b>Note ${n}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div><div class="rfs nts">${markup(x[1])}</div>${/class="sref"/.test(markup(x[1]))?'<p class="tiny muted">Tap a scripture to read it.</p>':''}`)}
function refFromLink(a){const m=(a.getAttribute('href')||'').match(/^#read-([\w-]+?)-(\d+)(?:-(\d+))?$/);if(!m)return null;const v1=+(m[3]||0);const tx=a.textContent;const segs=[];const after=tx.split(':')[1];
  if(v1&&after)after.split(/[,;]/).forEach(p=>{const r=p.match(/^\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*$/);if(r)segs.push([+r[1],+(r[2]||r[1])])});
  const ok=segs.length&&segs[0][0]===v1;return[m[1],+m[2],v1,ok?segs[0][1]:v1,ok?segs:null,ok&&segs.length>1?tx.trim():null]}
document.addEventListener('click',e=>{const a=e.target.closest('a.sref,sup.fnr a');if(!a)return;const inTalk=a.closest('#tx')&&/^#(talk|lesson|seml|instl|instr)-/.test(location.hash);const inNote=a.closest('.nts')||a.closest('details.notes');if(!inTalk&&!inNote)return;
  e.preventDefault();e.stopPropagation();if(a.dataset.n){noteSheet(+a.dataset.n);return}const r=refFromLink(a);if(r)refSheet(...r)},true);
/* ---- word highlights ---- */
const WHC=[['y','var(--hl-y)','Yellow'],['g','var(--hl-g)','Green'],['b','var(--hl-b)','Blue'],['r','var(--hl-r)','Rose']];
function whlNodes(vx){const out=[];const w=document.createTreeWalker(vx,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('sup,.note-ic,.cc,.vn')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let n,pos=0;while((n=w.nextNode())){out.push([n,pos]);pos+=n.data.length}return out}
function whlOff(vx,node,off){if(node.nodeType!==3){const kids=node.childNodes;if(off<kids.length){node=kids[off];off=0;while(node&&node.nodeType!==3)node=node.firstChild||node.nextSibling}else{const t=whlNodes(vx).filter(([n])=>node.contains(n));if(t.length){const[n,p]=t[t.length-1];return p+n.data.length}return 0}if(!node)return whlNodes(vx).reduce((a,[n])=>a+n.data.length,0)}
  const f=whlNodes(vx).find(([n])=>n===node);return f?f[1]+off:0}
function whlPaint(vx,ranges){vx.querySelectorAll('mark.wh').forEach(m=>{m.replaceWith(...m.childNodes)});vx.normalize();
  if(!ranges||!ranges.length)return;ranges.forEach(([a,b,col],ri)=>{for(const[n,p]of whlNodes(vx)){const e=p+n.data.length;if(e<=a||p>=b)continue;let t=n;const s1=Math.max(a-p,0),e1=Math.min(b-p,n.data.length);if(e1<t.data.length)t.splitText(e1);if(s1>0)t=t.splitText(s1);const m=document.createElement('mark');m.className='wh hl-'+col;m.dataset.i=ri;t.replaceWith(m);m.appendChild(t)}})}
function whlAdd(list,a,b,col){const out=[];for(const[x,y,c]of list||[]){if(y<=a||x>=b){out.push([x,y,c]);continue}if(x<a)out.push([x,a,c]);if(y>b)out.push([b,y,c])}if(col)out.push([a,b,col]);return out.filter(([x,y])=>y>x).sort((p,q)=>p[0]-q[0])}
function whlInit(el,id,c){el.querySelectorAll('.v').forEach(v=>{const k=`${id}.${c}.${v.dataset.v}`;const r=S.whl&&S.whl[k];if(r)whlPaint(v.querySelector('.vx'),r)});
  let bar=null;const hide=()=>{bar&&bar.remove();bar=null};
  const sel=()=>{const g=getSelection();if(!g.rangeCount||g.isCollapsed||!String(g).trim())return null;const r=g.getRangeAt(0);if(!el.contains(r.commonAncestorContainer))return null;
    const out=[];el.querySelectorAll('.v').forEach(v=>{if(!r.intersectsNode(v))return;const vx=v.querySelector('.vx');const all=whlNodes(vx).reduce((a,[n])=>a+n.data.length,0);
      let a=vx.contains(r.startContainer)?whlOff(vx,r.startContainer,r.startOffset):0,b=vx.contains(r.endContainer)?whlOff(vx,r.endContainer,r.endOffset):all;
      const txt=whlNodes(vx).map(([n])=>n.data).join('');while(a<b&&/\s/.test(txt[a]))a++;while(b>a&&/\s/.test(txt[b-1]))b--;if(b>a)out.push([v,+v.dataset.v,a,b])});return out.length?out:null};
  const show=()=>{const s1=sel();if(!s1){hide();return}if(!bar){bar=document.createElement('div');bar.className='whbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Highlight selected words');
      bar.innerHTML=`<span class="whl">Highlight words</span>${WHC.map(([h,col,n])=>`<button class="sw" style="background:${col}" data-h="${h}" aria-label="${n}"></button>`).join('')}<button class="chip" data-h="">Clear</button>`;document.body.appendChild(bar);
      bar.addEventListener('pointerdown',e=>e.preventDefault());bar.addEventListener('mousedown',e=>e.preventDefault());
      bar.onclick=e=>{const b=e.target.closest('[data-h]');if(!b)return;const cur=sel();if(!cur)return hide();const col=b.dataset.h;S.whl=S.whl||{};
        cur.forEach(([v,n,a,z])=>{const k=`${id}.${c}.${n}`;const nl=whlAdd(S.whl[k],a,z,col);if(nl.length)S.whl[k]=nl;else delete S.whl[k];whlPaint(v.querySelector('.vx'),nl)});
        save();if(col)sfx('pop');getSelection().removeAllRanges();hide()}}};
  let t=null;const onSel=()=>{clearTimeout(t);t=setTimeout(show,120)};document.addEventListener('selectionchange',onSel);
  const stop=()=>{document.removeEventListener('selectionchange',onSel);hide();window.removeEventListener('hashchange',stop)};window.addEventListener('hashchange',stop)}
function whlSheet(id,c,v,i,el){const k=`${id}.${c}.${v}`;const r=(S.whl[k]||[])[i];if(!r)return;const vx=el.querySelector('#v'+v+' .vx');const txt=whlNodes(vx).map(([n])=>n.data).join('').slice(r[0],r[1]);
  sheet(`<div class="shh"><b>${esc(refStr(id,c,v))}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div><div class="vt"><mark class="wh hl-${r[2]}">${esc(txt)}</mark></div>
   <div class="hlrow"><div class="hls" role="group" aria-label="Change colour">${WHC.map(([h,col,n])=>`<button class="sw" style="background:${col}" data-h="${h}" aria-pressed="${r[2]===h}" aria-label="${n}"></button>`).join('')}<button class="chip" data-h="">Remove</button></div></div>
   <div class="row" style="margin-top:12px"><button class="btn sm ghost" id="whv">${ic('book')} Verse options</button></div>`,sh=>{
    sh.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{const col=b.dataset.h;const nl=whlAdd(S.whl[k],r[0],r[1],col);if(nl.length)S.whl[k]=nl;else delete S.whl[k];save();whlPaint(vx,nl);if(col)sfx('pop');closeSheet()});
    sh.querySelector('#whv').onclick=()=>{closeSheet();getBook(id).then(bk=>getCites(id).then(ct=>verseSheet(id,c,v,bk.v[c-1][v-1],ct)))}})}
function bookSum(id){const m=(window.BOOKSUM||{})[id];if(!m)return'';return`<section class="bsum"><p class="kicker" style="margin:0 0 6px">Book summary</p><p class="bso">${esc(m.o)}</p><p class="bsw">${ic('users')} ${esc(m.w)}</p><div class="chips bst">${m.t.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div><p class="bsi" id="bsi" hidden></p></section>`}
/* ---- Seminary and Institute ---- */
const semFor=(id,c)=>(window.SEMI&&SEMI.byChapter[id+'.'+c])||[];
const semAll=()=>{const o=[];SEMI.sem.units.forEach((u,ui)=>u.ls.forEach(l=>o.push({n:l[0],t:l[1],r:l[2],no:l[3],ui})));return o};
const semLi=n=>{const l=semAll().find(x=>x.n===n);if(!l)return'';const d=S.semDone[n];return`<li><a class="li" href="#seml-${n}" data-close><span class="grow"><span class="t">${l.no?`<span class="small muted" style="margin-right:6px">${l.no}</span>`:''}${esc(l.t.replace(/^Lesson \d+:\s*/,''))}</span></span>${d?`<svg class="chk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Studied"><path d="${P.checkc}"/></svg>`:ic('next')}</a></li>`};
const semRefs=rs=>{if(!rs||!rs.length)return'';const g=[];rs.filter(([b])=>BK[b]).forEach(([b,c])=>{const l=g[g.length-1];if(l&&l[0]===b&&c===l[2]+1)l[2]=c;else g.push([b,c,c])});
  return`<div class="chips">${g.map(([b,c1,c2])=>`<a class="chip" href="#read-${b}-${c1}">${ic('book')} ${esc(refStr(b,c1))}${c2>c1?'–'+c2:''}</a>`).join('')}</div>`};
const talkByUrl=u=>{const m=(u||'').match(/\/study\/general-conference\/(\d{4})\/(\d{2})\/([^?#/]+)/);if(!m)return -1;if(!window.__tku){window.__tku={};SRC.forEach((s,i)=>{if(s.t==='gc'&&s.u){const k=s.u.match(/\/study\/general-conference\/\d{4}\/\d{2}\/([^?#/]+)/);if(k)__tku[s.d+'/'+k[1]]=i}})}const k=m[1]+'-'+m[2]+'/'+m[3];return k in __tku?__tku[k]:-1};
const semWeeks=()=>{if(window.__semw)return __semw;const n=t=>t.replace(/[–—-]/g,'-').replace(/\s+/g,' ').trim().toLowerCase();const mp={};const m=L.cfm.find(x=>x.y===2026&&/old-testament/.test(x.f));if(m)m.l.forEach(i=>{const s=SRC[i];if(s.dt){const k=s.ti.split(': ').pop();mp[n(k)]=i}});const dated=m?m.l.filter(i=>SRC[i].dt):[];const inRd=(i,b,c)=>(SRC[i].rd||[]).some(r=>r[0]===b&&c>=r[1]&&c<=(r[3]&&r[2]===0?r[1]:r[1]));
  return window.__semw=SEMI.sem.units.map(u=>{let i=mp[n(u.t)];if(i!=null)return i;const rs=u.ls.flatMap(l=>l[2]||[]);for(const[b,c]of rs){const f=dated.find(j=>(SRC[j].rd||[]).some(r=>r[0]===b&&r[1]===c));if(f!=null)return f}if(/^Welcome to the Old Testament/.test(u.t)&&dated.length)return dated[0];return null})};
VIEWS.semi=async()=>{const all=semAll();const wkI=semWeeks();const cw=thisWeek();const cwU=wkI.indexOf(cw);const dn=all.filter(l=>S.semDone[l.n]).length;const nx=all.find(l=>l.no&&!S.semDone[l.n])||all[0];
  const tab=S.semTab||'sem';const U=SEMI.sem.units;
  const unitRow=(u,ui)=>{const d=u.ls.filter(l=>S.semDone[l[0]]).length;const full=d===u.ls.length;return`<details class="semu" ${S.semOpen===ui?'open':''} data-ui="${ui}"><summary><span class="sui${full?' full':''}">${full?ic('check'):ui+1}</span><span class="grow"><b>${esc(u.t)}</b><span class="s">${wkI[ui]!=null?esc(SRC[wkI[ui]].dt)+' · ':''}${u.ls.length} lesson${u.ls.length>1?'s':''}${d&&!full?` · ${d} done`:''}</span></span><span class="chev">${ic('next')}</span></summary><ul class="list">${u.ls.map(l=>semLi(l[0])).join('')}</ul></details>`};
  const groups=[];let firstDated=wkI.findIndex(x=>x!=null),lastDated=wkI.length-1-[...wkI].reverse().findIndex(x=>x!=null);
  U.forEach((u,ui)=>{let g;if(ui<firstDated)g='Getting started';else if(ui>lastDated)g='Extra topics';else{const d=wkI[ui]!=null?SRC[wkI[ui]].dt:'';g=(d.match(/^[A-Za-z]+/)||[groups.length?groups[groups.length-1][0]:'More'])[0]}const last=groups[groups.length-1];if(last&&last[0]===g)last[1].push(ui);else groups.push([g,[ui]])});
  const tw=cwU>=0?U[cwU]:null;
  const semPane=`<div class="prog" style="margin:4px 0 14px"><span class="small muted">${dn} of ${all.length} Seminary lessons studied</span><div class="bar"><i style="width:${(dn/all.length*100).toFixed(1)}%"></i></div></div>
   ${tw?`<div class="lhead tw">${lessonArt()}<p class="kicker">This week · ${esc(SRC[cw].dt)}</p><h2 class="h1" style="font-size:1.3rem">${esc(tw.t)}</h2><p class="small" style="margin:0;color:var(--ink-2)">${tw.ls.length} lessons for this week</p></div><ul class="list twl">${tw.ls.map(l=>semLi(l[0])).join('')}</ul>`:`<a class="lhead" href="#seml-${nx.n}" style="display:block;text-decoration:none;color:inherit">${lessonArt()}<p class="kicker">${dn?'Up next':'Start here'}</p><h2 class="h1" style="font-size:1.3rem">${esc(nx.t)}</h2><span class="row" style="margin-top:10px"><span class="btn sm">${ic('book')} Open lesson</span></span></a>`}
   ${tw&&nx&&nx.ui!==cwU?`<a class="fcard" href="#seml-${nx.n}" style="margin-top:10px"><span class="tile">${ic('book')}</span><span class="grow"><span class="t">${dn?'Continue where you left off':'Start from the beginning'}</span><span class="s">${esc(nx.t)}</span></span>${ic('next')}</a>`:''}
   ${groups.map(([g,uis])=>`<h3 class="h3 semg">${esc(g)}</h3><div class="semul">${uis.map(ui=>unitRow(U[ui],ui)).join('')}</div>`).join('')}
   <p class="tiny muted" style="margin-top:14px">${esc(SEMI.sem.t)} · <a href="${esc(SEMI.sem.u)}" style="color:var(--accent-ink)">Gospel Library</a>. Each week has 2 to 4 short lessons.</p>`;
  const dmPane=`<p class="small muted" style="margin:4px 0 12px">${esc(SEMI.dm.t)}</p><ul class="list">${SEMI.dm.pages.map(([k,t])=>`<li><a class="li" href="#seml-${k}"><span class="grow"><span class="t">${esc(t)}</span></span>${ic('next')}</a></li>`).join('')}</ul>`;
  const num=t=>(t.match(/\(Religion ([0-9A-Z]+)\)/)||[])[1]||'';const cat=t=>{const n=num(t);if(/^(121|122|211|212|301|302|324|325|327)$/.test(n))return 0;if(/^(200|225|250|275)$/.test(n))return 1;if(/R$/.test(n))return 3;return 2};
  const CN=['Scripture courses','Cornerstone courses','More courses','Electives (390R)'];
  const cRow=i=>{const c=SEMI.inst[i];const lx=instLs(i);const d=lx.filter(([n])=>S.instDone[i+':'+n]).length;const rd=c.ls.reduce((a,l)=>a+(l[3]||[]).filter(([u])=>instRead1(u)>=0||talkByUrl(u)>=0).length,0);
    return`<li><a class="li" href="#inst-${i}"><span class="grow"><span class="t">${esc(c.t.replace(/ \(Religion [^)]+\)/,''))}</span><span class="s" style="display:block">Religion ${esc(num(c.t))} · ${lx.length?`${lx.length} lessons${d?` · ${d} done`:''}`:rd?`${rd} readings`:'Reading list'}</span></span>${ic('next')}</a></li>`};
  const instPane=[0,1,2,3].map(k=>{const ids=SEMI.inst.map((c,i)=>i).filter(i=>cat(SEMI.inst[i].t)===k);return ids.length?`<h3 class="h3 semg">${CN[k]}</h3><ul class="list">${ids.map(cRow).join('')}</ul>`:''}).join('');
  const T=[['sem','Seminary'],['dm','Doctrinal Mastery'],['inst','Institute']];
  return{title:'Seminary and Institute',back:true,html:`<div class="segt" role="tablist">${T.map(([k,l])=>`<button role="tab" data-t="${k}" aria-selected="${tab===k}">${l}</button>`).join('')}</div>
   <div data-p="sem" ${tab!=='sem'?'hidden':''}>${semPane}</div><div data-p="dm" ${tab!=='dm'?'hidden':''}>${dmPane}</div><div data-p="inst" ${tab!=='inst'?'hidden':''}>${instPane}</div>
   <p class="tiny muted" style="margin-top:16px">© Intellectual Reserve, Inc. Saved from Gospel Library for personal study.</p>`,after(){
   document.querySelectorAll('.segt [data-t]').forEach(b=>b.onclick=()=>{S.semTab=b.dataset.t;save();document.querySelectorAll('.segt [data-t]').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('[data-p]').forEach(p=>{if(p.closest('#tx'))return;p.hidden=p.dataset.p!==b.dataset.t});scrollTo(0,0)});
   document.querySelectorAll('.semu').forEach(d=>d.addEventListener('toggle',()=>{if(d.open){S.semOpen=+d.dataset.ui;save();document.querySelectorAll('.semu').forEach(o=>{if(o!==d)o.open=false})}}))}}};
VIEWS.seml=async k=>{const dm=/^dm/.test(k);const all=semAll();const n=dm?null:+k;const l=dm?null:all.find(x=>x.n===n);const pg=dm?SEMI.dm.pages.find(x=>x[0]===k):null;if(!l&&!pg)throw new Error('Lesson not found');
  const idx=dm?-1:all.indexOf(l);const prev=dm?null:all[idx-1],next=dm?null:all[idx+1];const done=!dm&&S.semDone[n];const title=dm?pg[1]:l.t;const u=dm?null:SEMI.sem.units[l.ui];
  return{title:dm?'Doctrinal Mastery':'Seminary',back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html:`<div class="lhead">${lessonArt()}<p class="kicker">${dm?esc(SEMI.dm.t):`Seminary · ${esc(u.t)}`}</p><h2 class="h1">${esc(title)}</h2>${!dm&&l.no?`<p class="small" style="margin:0;color:var(--ink-2)">Lesson ${l.no}</p>`:''}${done?`<p style="margin:10px 0 0"><span class="done-pill">${ic('check')} Studied</span></p>`:''}</div>
  ${!dm&&l.r.length?`<h3 class="h3">Scripture reading</h3>${semRefs(l.r)}`:''}
  ${!dm?`<div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn${done?' soft':''}" id="sdone" style="flex:1 1 200px">${ic('check')} ${done?'Lesson studied':'Mark as complete'}</button></div>`:''}
  <article class="prose classic" id="tx" style="margin-top:18px"><p class="small muted">Loading the lesson…</p></article>
  ${!dm?`<div class="pager">${prev?`<a href="#seml-${prev.n}">${ic('back')}<span><small>Previous</small>${esc(prev.t.length>40?prev.t.slice(0,40)+'…':prev.t)}</span></a>`:'<span></span>'}${next?`<a href="#seml-${next.n}" style="text-align:right"><span><small>Next</small>${esc(next.t.length>40?next.t.slice(0,40)+'…':next.t)}</span>${ic('next')}</a>`:'<span></span>'}</div>`:''}`,after(){
  load('data/seminary.js').then(()=>{const el=$('#tx');if(!el)return;const ps=(window.SEMT||{})[k]||[];el.innerHTML=ps.length?prose(ps,'s.'+k)+'<p class="tiny muted">© Intellectual Reserve, Inc. From the manual saved for personal study.</p>':'<p class="small muted">This page has no text.</p>'},()=>{const el=$('#tx');if(el)el.innerHTML='<p class="small muted">Could not open the lesson text here.</p>'});
  fsBind();paraTaps($('#tx'),'s.'+k,title,'#seml-'+k);const b=$('#sdone');if(b)b.onclick=()=>{if(S.semDone[n])return;S.semDone[n]=today();act('lesson');xp('sem:'+n,20,'Seminary lesson');sfx('pop');save();render()}}}};
const instRIx=()=>window.__irx||(window.__irx=Object.fromEntries((window.INSTRX||[]).map(([p],i)=>[p,i])));
const instRead1=u=>{const m=(u||'').match(/^https?:\/\/www\.churchofjesuschrist\.org(\/study\/[^?#]+)/);return m&&m[1] in instRIx()?instRIx()[m[1]]:-1};
const instLinks=links=>(links||[]).map(([u,x])=>{const si=talkByUrl(u);if(si>=0)return`<a class="chip" href="#talk-${si}">${ic('mic')} Read talk</a>`;const r=instRead1(u);if(r>=0)return`<a class="chip pri" href="#instr-${r}">${ic('book')} Read</a>`;return`<a class="chip" href="${esc(u)}" target="_blank" rel="noopener">${ic('ext')} ${esc(x.length>34?x.slice(0,34)+'…':x)}</a>`}).join('');
const instLs=i=>((window.INSTX||{}).k||{})[i]||[];
const instRead=(i,n)=>{const has=instLs(i).find(x=>x[0]===n);if(!has)return'';const d=S.instDone[i+':'+n];return`<a class="chip pri" href="#instl-${i}-${n}">${d?ic('check')+' Studied':ic('book')+' Read lesson'}</a>`};
VIEWS.inst=async i=>{i=+i;const c=SEMI.inst[i];if(!c)throw new Error('Course not found');let open=false;const lsx=instLs(i);const hasLab=c.ls.some(l=>/^Lesson \d+/.test(l[0])||/^Lesson \d+/.test(l[1]));
  const rows=c.ls.map(([lab,t,rs,links])=>{if(lab){const tl=instLinks(links);const ln=+((lab.match(/^Lesson (\d+)/)||[])[1]||0);const rd=ln?instRead(i,ln):'';const body=`<li class="irr"><p><b>${esc(lab)}</b> · ${rs&&rs.length?esc(t):markup(t)}</p>${semRefs(rs)}${tl||rd?`<div class="chips">${rd}${tl}</div>`:''}</li>`;if(!open){open=true;return`<ul class="list irl">${body}`}return body}
    if(/^Lesson \d+/.test(t)){const ln=+t.match(/^Lesson (\d+)/)[1];const rd=instRead(i,ln);const h=(open?'</ul>':'')+`<h3 class="h3">${esc(t)}</h3>${rd?`<div class="chips" style="margin:-4px 0 6px">${rd}</div>`:''}<ul class="list irl">`;open=true;return h}
    const tl=instLinks(links);
    const body=`<li class="irr"><p>${rs&&rs.length?esc(t):markup(t)}</p>${semRefs(rs)}${tl?`<div class="chips">${tl}</div>`:''}</li>`;if(!open){open=true;return`<ul class="list irl">${body}`}return body});
  const dn=lsx.filter(([n])=>S.instDone[i+':'+n]).length;const lessonList=lsx.length&&!hasLab?`<h3 class="h3">Lessons</h3><ul class="list">${lsx.map(([n,t])=>`<li><a class="li" href="#instl-${i}-${n}"><span class="grow"><span class="t"><span class="small muted" style="margin-right:6px">${n}</span>${esc(t)}</span></span>${S.instDone[i+':'+n]?`<svg class="chk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Studied"><path d="${P.checkc}"/></svg>`:ic('next')}</a></li>`).join('')}</ul><h3 class="h3" style="margin-top:22px">Readings</h3>`:'';
  return{title:'Institute',back:true,html:`<p class="kicker">Institute</p><h2 class="h1">${esc(c.t)}</h2><p class="lede">${lsx.length?`${lsx.length} lessons with full text · `:(()=>{const n=c.ls.reduce((a,l)=>a+(l[3]||[]).filter(([u])=>instRead1(u)>=0||talkByUrl(u)>=0).length,0);return n?`Each lesson is a set of readings · ${n} open in the app · `:'Each lesson is a set of readings · '})()}<a href="${esc(c.u)}" style="color:var(--accent-ink);font-weight:600">Gospel Library</a></p>${lsx.length?`<div class="prog" style="margin:10px 0 16px"><span class="small muted">${dn} of ${lsx.length} lessons studied</span><div class="bar"><i style="width:${(dn/lsx.length*100).toFixed(1)}%"></i></div></div>`:''}${lessonList}${rows.join('')}${open?'</ul>':''}<p class="tiny muted" style="margin-top:16px">Institute courses list the readings for each lesson. Talks in this app open here; other readings open in Gospel Library. © Intellectual Reserve, Inc.</p>`}};
VIEWS.instl=async a=>{const[i,n]=a.split('-').map(Number);const c=SEMI.inst[i];const lsx=instLs(i);const me=lsx.find(x=>x[0]===n);if(!c||!me)throw new Error('Lesson not found');const k=i+':'+n;const done=S.instDone[k];
  const row=c.ls.find(l=>(l[0]||l[1]).match(new RegExp('^Lesson '+n+'\\b')));const ix=lsx.indexOf(me);const prev=lsx[ix-1],next=lsx[ix+1];
  return{title:'Institute',back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html:`<div class="lhead">${lessonArt()}<p class="kicker">Institute · ${esc(c.t)}</p><h2 class="h1">${esc(me[1])}</h2><p class="small" style="margin:0;color:var(--ink-2)">Lesson ${n}</p>${done?`<p style="margin:10px 0 0"><span class="done-pill">${ic('check')} Studied</span></p>`:''}</div>
  ${row&&row[2]&&row[2].length?`<h3 class="h3">Reading</h3>${semRefs(row[2])}`:''}
  <div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn${done?' soft':''}" id="idone" style="flex:1 1 200px">${ic('check')} ${done?'Lesson studied':'Mark as complete'}</button>${INSTX.m[i]?`<a class="btn ghost" href="${esc(INSTX.m[i])}" style="flex:1 1 160px">${ic('ext')} Gospel Library</a>`:''}</div>
  <article class="prose classic" id="tx" style="margin-top:18px"><p class="small muted">Loading the lesson…</p></article>
  <div class="pager">${prev?`<a href="#instl-${i}-${prev[0]}">${ic('back')}<span><small>Lesson ${prev[0]}</small>${esc(prev[1].length>36?prev[1].slice(0,36)+'…':prev[1])}</span></a>`:'<span></span>'}${next?`<a href="#instl-${i}-${next[0]}" style="text-align:right"><span><small>Lesson ${next[0]}</small>${esc(next[1].length>36?next[1].slice(0,36)+'…':next[1])}</span>${ic('next')}</a>`:'<span></span>'}</div>`,after(){
  load('data/institute.js').then(()=>{const el=$('#tx');if(!el)return;const key=i+':Lesson '+n;let ps=(INST_T[key]||INST_T[(window.INST_A||{})[key]]||[]).slice();if(ps.length&&ps[0][0]==='h'&&ps[0][1]===me[1])ps.shift();el.innerHTML=ps.length?prose(ps,'i.'+k)+'<p class="tiny muted">© Intellectual Reserve, Inc. From the manual saved for personal study.</p>':'<p class="small muted">This lesson has no text.</p>'},()=>{const el=$('#tx');if(el)el.innerHTML='<p class="small muted">Could not open the lesson text here.</p>'});
  fsBind();paraTaps($('#tx'),'i.'+k,me[1],'#instl-'+a);const b=$('#idone');if(b)b.onclick=()=>{if(S.instDone[k])return;S.instDone[k]=today();act('lesson');xp('inst:'+k,20,'Institute lesson');sfx('pop');save();render()}}}};
VIEWS.instr=async n=>{n=+n;const e=(window.INSTRX||[])[n];if(!e)throw new Error('Reading not found');const[path,title]=e;
  return{title:'Reading',back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html:`<p class="kicker">Institute reading</p><h2 class="h1">${esc(title)}</h2><p class="lede"><a href="https://www.churchofjesuschrist.org${esc(path)}?lang=eng" style="color:var(--accent-ink);font-weight:600">Open in Gospel Library</a></p>
  <article class="prose classic" id="tx" style="margin-top:12px"><p class="small muted">Loading…</p></article>`,after(){
  load('data/instreads.js').then(()=>{const el=$('#tx');if(!el)return;let ps=(INST_R[path]||[]).slice();if(ps.length&&ps[0][0]==='h'&&ps[0][1]===title)ps.shift();el.innerHTML=ps.length?prose(ps,'r.'+path)+'<p class="tiny muted">© Intellectual Reserve, Inc. Saved from Gospel Library for personal study.</p>':'<p class="small muted">This reading has no text.</p>'},()=>{const el=$('#tx');if(el)el.innerHTML='<p class="small muted">Could not open this reading here.</p>'});
  fsBind();paraTaps($('#tx'),'r.'+path,title,'#instr-'+n)}}};
function setZen(on){document.body.classList.toggle('zen',on);try{LN().setFullscreen&&LN().setFullscreen(on)}catch(e){}
  if(on&&!S.zenTip){S.zenTip=1;save();toast('Full screen. Double-tap again to exit.')}}
function zenTaps(rd){if(!rd)return;let last=0;
  rd.addEventListener('click',e=>{if(e.target.closest('a,button,summary,details,.fn,.dw,input,textarea'))return;
    const now=Date.now();if(now-last<300){last=0;clearTimeout(window.__vt);e.stopPropagation();e.preventDefault();setZen(!document.body.classList.contains('zen'));return}last=now},true)}
function prevNext(id,c){const b=BK[id];let p=null,n=null;if(c>1)p=[id,c-1];else if(b.i>0){const pb=C.books[b.i-1];p=[pb.id,pb.ch.length]}if(c<b.ch.length)n=[id,c+1];else if(b.i<C.books.length-1)n=[C.books[b.i+1].id,1];return`${p?`<a href="#read-${p[0]}-${p[1]}" aria-label="Previous: ${esc(refStr(p[0],p[1]))}"><span>${ic('back')} Previous</span><b>${esc(refStr(p[0],p[1]))}</b></a>`:''}${n?`<a class="nx" href="#read-${n[0]}-${n[1]}" aria-label="Next: ${esc(refStr(n[0],n[1]))}"><span>Next ${ic('next')}</span><b>${esc(refStr(n[0],n[1]))}</b></a>`:''}`}
const sortSrc=a=>[...new Set(a)].sort((x,y)=>srcDate(y).localeCompare(srcDate(x)));
function coCited(id,c,v,list){const agg={};for(const[si]of list){for(const r of SRC[si].r){const[b2,c2,a,z]=r;if(b2===id&&c2===c&&v>=a&&v<=z)continue;if(fullCh(b2,c2,a,z)||z-a>4)continue;const k=`${b2}.${c2}.${a}.${z}`;(agg[k]=agg[k]||new Set()).add(si)}}return Object.entries(agg).map(([k,s])=>[k,s.size]).filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]).slice(0,10)}
const NOTES={};window.__loadNotes=(w,d)=>{Object.assign(NOTES,d)};let DICT=null;window.__loadDict=d=>{DICT=d};
const getNotes=id=>NOTES[id]?Promise.resolve(NOTES[id]):load('data/notes/'+({ot:'bible',nt:'bible',bofm:'bofm','dc-testament':'dcpgp',pgp:'dcpgp'}[BK[id].work])+'.js').then(()=>NOTES[id]||{}).catch(()=>({}));
const getDict=()=>DICT?Promise.resolve(DICT):load('data/dict.js').then(()=>DICT||{}).catch(()=>({}));
function fnPlace(t,ns){const out=[];let from=0;for(const n of ns||[]){const ctx=n[1],off=n[2];if(!ctx)continue;const p=(off>=0&&t.substr(off,ctx.length)===ctx)?off:t.indexOf(ctx,from);if(p<0)continue;out.push([p,p+ctx.length,n]);from=p+ctx.length}return out}
function markVerse(t,ns){const marks=[];
  if(S.fnOn)fnPlace(t,ns).forEach(([a,b,n])=>marks.push([a,b,'fn',n[0]]));
  if(S.dictOn&&DICT){const re=/[A-Za-z]+/g;let m;while((m=re.exec(t))){const w=m[0].toLowerCase(),e=DICT[w];if(!e||!e.d)continue;const a=m.index,b=a+m[0].length;if(marks.some(x=>a<x[1]&&b>x[0]))continue;marks.push([a,b,'dw',w])}}
  marks.sort((x,y)=>x[0]-y[0]);let o='',i=0;
  for(const [a,b,k,x] of marks){if(a<i)continue;o+=esc(t.slice(i,a));o+=k==='fn'?`<a class="fn" data-fn="${x}" role="button" tabindex="0" aria-label="Footnote ${x}: ${esc(t.slice(a,b))}"><sup>${x}</sup>${esc(t.slice(a,b))}</a>`:`<span class="dw" data-w="${x}" role="button" tabindex="0">${esc(t.slice(a,b))}</span>`;i=b}
  return o+esc(t.slice(i))}
const FNCAT={'cross-ref':'See also',tg:'Topical Guide',trn:'Translation',or:'Or',ie:'That is',jst:'Joseph Smith Translation',bd:'Bible Dictionary',gs:'Guide to the Scriptures'};
function fnBody(g){return g.map(([cat,plain,refs])=>{let h=esc(plain.replace(/^(TG|BD|IE|OR|GS)\s+/,''));(refs||[]).forEach(([t,to])=>{const et=esc(t);h=h.replace(et,`<a href="#read-${to}" data-close>${et}</a>`)});return`<div class="fng"><span class="fnc">${esc(FNCAT[cat]||cat)}</span><p>${h}</p></div>`}).join('')}
function dictBody(e){if(e.g)return`<p class="dd">${esc(e.g)}</p>`;return(e.l?`<p class="tiny muted" style="margin:0 0 6px">From “${esc(e.l)}”</p>`:'')+e.d.map(([pos,ss])=>`<div class="fng">${pos?`<span class="fnc">${esc(pos)}</span>`:''}<ol class="dl">${ss.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`).join('')}
function fnSheet(id,c,v,n){S.opened.fn=(S.opened.fn||0)+1;save();sheet(`<div class="shh"><b>${esc(refStr(id,c,v))}<span class="fnl">${esc(n[0])}</span></b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div><p class="fnw">${esc(n[1])}</p>${fnBody(n[3])}${S.dictOn&&DICT&&DICT[n[1].toLowerCase()]?`<h4 class="h3">Meaning</h4>${dictBody(DICT[n[1].toLowerCase()])}`:''}<p class="tiny muted">Footnote from the official edition of the scriptures.</p>`)}
function wordSheet(w){const e=DICT&&DICT[w];if(!e)return;S.opened.dw=(S.opened.dw||0)+1;save();sheet(`<div class="shh"><b>${esc(w)}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>${dictBody(e)}<p class="tiny muted">From Webster’s 1828 dictionary, written in the language of the King James era.</p>`)}
function verseHelp(id,c,v,text){const ns=S.fnOn?fnPlace(text,((NOTES[id]||{})[c]||{})[v]).map(x=>x[2]):[];
  const seen=new Set(),ws=[];if(S.dictOn&&DICT)(text.match(/[A-Za-z]+/g)||[]).forEach(t=>{const w=t.toLowerCase();if(DICT[w]&&!seen.has(w)){seen.add(w);ws.push(w)}});
  if(!ns.length&&!ws.length)return'';
  return`<details class="vhelp"><summary>${ic('list')} ${ns.length?`${ns.length} footnote${ns.length>1?'s':''}`:''}${ns.length&&ws.length?' · ':''}${ws.length?`${ws.length} word${ws.length>1?'s':''} explained`:''}</summary><div class="in">${ns.map(n=>`<div class="vh"><b class="fnk"><sup>${esc(n[0])}</sup>${esc(n[1])}</b>${fnBody(n[3])}</div>`).join('')}${ws.map(w=>`<div class="vh"><b class="fnk">${esc(w)}</b>${dictBody(DICT[w])}</div>`).join('')}</div></details>`}
function verseSheet(id,c,v,text,ct){
  const k=`${id}.${c}.${v}`;const list=verseCites(id,ct,c,v);const gc=sortSrc(list.filter(x=>SRC[x[0]].t==='gc').map(x=>x[0]));const cf=sortSrc(list.filter(x=>SRC[x[0]].t==='cfm').map(x=>x[0]));
  const co=coCited(id,c,v,list);
  const tab=(n,l)=>`<button role="tab" data-t="${n}" aria-selected="false">${l}</button>`;
  sheet(`<div class="shh"><b>${esc(refStr(id,c,v))}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
   <div class="vt">${esc(text)}</div>${verseHelp(id,c,v,text)}
   <div class="hlrow"><div class="hls" role="group" aria-label="Highlight">${[['y','var(--hl-y)','Yellow'],['g','var(--hl-g)','Green'],['b','var(--hl-b)','Blue'],['r','var(--hl-r)','Rose']].map(([h,col,n])=>`<button class="sw" style="background:${col}" data-hl="${h}" aria-pressed="${S.hl[k]===h}" aria-label="Highlight ${n}"></button>`).join('')}<button class="chip" data-hl="">Clear</button></div><span class="sp"></span><button class="ib" id="bmb" aria-pressed="${S.bm.includes(k)}" aria-label="Bookmark">${ic('bm')}</button></div>
   <div class="acts"><button id="cpb">${ic('copy')}Copy</button><button id="shb">${ic('share')}Share</button><button id="ntb">${ic('pen')}Note</button><a href="#entry-new-${id}.${c}.${v}">${ic('journal')}Journal</a></div>
   <div class="tabs" role="tablist">${tab('cites','Cited in')}${tab('conn','Connections')}${tab('ai','Study')}${tab('note','My note')}</div><div id="tp"></div>`,el=>{
    const tp=el.querySelector('#tp');
    const T={cites:()=>{journey('understand');return(gc.length+cf.length)?`${gc.length?`<h4 class="h3">General Conference · ${gc.length}</h4><ul class="list">${gc.slice(0,60).map(si=>srcLi(si)).join('')}</ul>${gc.length>60?`<p class="small muted">Showing the 60 most recent of ${gc.length}.</p>`:''}`:''}${cf.length?`<h4 class="h3">Come, Follow Me · ${cf.length}</h4><ul class="list">${cf.map(si=>srcLi(si,list.find(x=>x[0]===si)[1]==='r'?' · reading assignment':'')).join('')}</ul>`:''}<p class="tiny muted">Direct citations only: a talk is listed when it links this verse in its text or notes, and a lesson when its text names the reference.</p>`:`<div class="empty">${mascot('explorer')}<p>No talk or lesson in this library cites this verse directly yet.</p></div>`},
      conn:()=>{S.opened.conn++;save();journey('discover');return co.length?`<p class="small muted">Verses that are cited together with ${esc(refStr(id,c,v))} in two or more talks or lessons.</p><ul class="list">${co.map(([kk,n])=>{const[b2,c2,a,z]=kk.split('.');return`<li><a class="li" href="#read-${b2}-${c2}-${a}"><span class="grow"><span class="t">${esc(refStr(b2,+c2,+a,+z))}</span><span class="s" style="display:block">Cited together in ${n} sources · <span class="tag off">Shared citation</span></span></span>${ic('next')}</a></li>`}).join('')}</ul><p class="tiny muted">A shared citation shows that teachers connected these passages. It is not an official footnote cross-reference.</p>`:`<div class="empty"><p>No co-citations found for this verse yet.</p></div>`},
      ai:()=>`<a class="fcard" href="#cs-${id}-${c}-${v}" style="margin-bottom:12px"><span class="tile">${ic('layers')}</span><span class="grow"><span class="t">Study this verse</span><span class="s">Teachings, key words and connections from the chapter study</span></span>${ic('next')}</a>`+aiPanel('verse',id,c,v,text,list),
      note:()=>`<label class="small muted" for="nt">Private note, saved on this device only</label><textarea id="nt" style="margin-top:8px;min-height:140px" placeholder="What stands out to you in this verse?">${esc(S.notes[k]||'')}</textarea><div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn sm" id="nsave">${ic('check')} Save note</button><a class="btn sm ghost" href="#entry-new-${id}.${c}.${v}">${ic('journal')} Journal reflection</a></div>`};
    const show=n=>{el.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===n));tp.innerHTML=T[n]();bindTab(n)};
    const bindTab=n=>{if(n==='note')tp.querySelector('#nsave').onclick=()=>{const t=tp.querySelector('#nt').value.trim();if(t)S.notes[k]=t;else delete S.notes[k];save();toast('Note saved');render().then(()=>{})};if(n==='ai')bindAI(tp)};
    el.querySelectorAll('[role=tab]').forEach(b=>b.onclick=()=>show(b.dataset.t));show('cites');
    el.querySelector('[data-close]').onclick=closeSheet;
    el.querySelectorAll('[data-hl]').forEach(b=>b.onclick=()=>{const h=b.dataset.hl;if(h)S.hl[k]=h;else{delete S.hl[k];if(S.whl&&S.whl[k]){delete S.whl[k];const vx=$('#v'+v+' .vx');if(vx)whlPaint(vx,[])}}save();const ve=$('#v'+v);if(ve){ve.className='v '+(h?'hl-'+h:'')};el.querySelectorAll('.sw').forEach(s=>s.setAttribute('aria-pressed',s.dataset.hl===h))});
    el.querySelector('#bmb').onclick=e=>{const i=S.bm.indexOf(k);if(i>=0)S.bm.splice(i,1);else S.bm.unshift(k);save();e.currentTarget.setAttribute('aria-pressed',i<0);toast(i>=0?'Bookmark removed':'Bookmarked')};
    el.querySelector('#shb').onclick=()=>{const t=`${refStr(id,c,v)} — ${text}`;const cp=()=>navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast('Copied, ready to share'),()=>toast('Sharing is not available here')):toast('Sharing is not available here');if(navigator.share)navigator.share({text:t}).catch(e=>{if(!e||e.name!=='AbortError')cp()});else cp()};
    el.querySelector('#ntb').onclick=()=>{show('note');const ta=tp.querySelector('#nt');if(ta){ta.scrollIntoView({block:'center'});ta.focus({preventScroll:true})}};
    el.querySelector('#cpb').onclick=()=>{navigator.clipboard?.writeText(`${refStr(id,c,v)} — ${text}`).then(()=>toast('Copied'),()=>toast('Copy is not available here'))};
  })}

/* ---------- AI study explanation (only where the host offers Claude) ---------- */
let sampleFn=null;(async()=>{try{if(window.claude?.use)sampleFn=await window.claude.use('sample')}catch(e){}})();
let aiCtx=null;
function aiPanel(kind,id,c,v,text,list){
  const key=`${kind}:${id}.${c}.${v}`;aiCtx={kind,id,c,v,text,list,key};const cached=S.ai[key]||(kind==='chapter'&&EXPL[id]&&EXPL[id][c]);
  if(cached)return renderAI(cached);
  if(!sampleFn)return`<div class="ai-box"><p class="small"><span class="tag ai">Study notes</span></p><p class="small muted">Study notes for this passage are not available in this view yet. The official chapter summary, citations and connections above work offline.</p></div>`;
  return`<div class="ai-box"><p class="small"><span class="tag ai">Study notes</span> A study aid based on the scripture text. Not official Church commentary.</p><button class="btn sm" id="aigo">${ic('spark')} Explain ${kind==='verse'?'this verse':'this chapter'}</button><div id="aiout"></div></div>`}
function renderAI(r){const L2=(a,f)=>Array.isArray(a)&&a.length?`<ul>${a.map(f).join('')}</ul>`:'';
  return`<div class="ai-box"><p class="small"><span class="tag ai">Study notes</span> A study aid, not official Church commentary.</p>
  ${r.story?.length?`<h4>The story</h4><div class="story">${r.story.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}
  ${r.meaning?`<h4>${r.story?'In short':'Plain meaning'}</h4><p>${esc(r.meaning)}</p>`:''}${r.context?`<h4>Context</h4><p>${esc(r.context)}</p>`:''}
  ${r.outline?.length?`<h4>Outline</h4>${L2(r.outline,o=>`<li>${esc(o)}</li>`)}`:''}
  ${r.key_terms?.length?`<h4>Key words</h4>${L2(r.key_terms,t=>`<li><b>${esc(t.term)}</b> — ${esc(t.note)}</li>`)}`:''}
  ${r.principles?.length?`<h4>Principles</h4>${L2(r.principles,p=>`<li>${esc(p.text)} <span class="tag ${p.kind==='explicit'?'off':'ai'}">${p.kind==='explicit'?'Stated in the text':'Application'}</span></li>`)}`:''}
  ${r.today?.length?`<h4>In today’s life</h4>${L2(r.today,o=>`<li>${esc(o)}</li>`)}`:''}
  ${r.questions?.length?`<h4>Questions to ponder</h4>${L2(r.questions,q=>`<li>${esc(q)}</li>`)}`:''}
  ${r.uncertainty?`<p class="tiny muted">${esc(r.uncertainty)}</p>`:''}${r.noRe?'':'<button class="chip" id="aire">Write a new explanation</button>'}</div>`}
function bindAI(tp){const go=tp.querySelector('#aigo'),re=tp.querySelector('#aire');
  if(re)re.onclick=()=>{delete S.ai[aiCtx.key];save();tp.innerHTML=aiPanel(aiCtx.kind,aiCtx.id,aiCtx.c,aiCtx.v,aiCtx.text,aiCtx.list);bindAI(tp)};
  if(!go)return;const ctx=aiCtx;
  go.onclick=async()=>{go.disabled=true;const out=tp.querySelector('#aiout');out.innerHTML='<p class="small muted">Thinking about the passage…</p>';
    const head=(BOOK[ctx.id]?.h||{})[ctx.c];
    const srcs=sortSrc(ctx.list.map(x=>x[0])).slice(0,15).map(si=>{const s=SRC[si];return s.t==='gc'?`- Conference talk "${s.ti}" by ${s.sp} (${confName(s.d)})`:`- Come, Follow Me lesson "${s.ti}" (${s.d})`}).join('\n');
    const chText=ctx.kind==='verse'?(BOOK[ctx.id].v[ctx.c-1].map((t,i)=>(i+1)+' '+t).join('\n')).slice(0,9000):ctx.text.slice(0,14000);
    const prompt=`You write study explanations for PROJECT LIAHONA, a Latter-day Saint scripture study app. Rules: explain only from the scripture text given; do not invent quotations, historical details, dates or cross-references; do not claim to speak for the Church or for any prophet; separate what the text states from applications; keep a reverent, plain tone; say when something is uncertain.\n\nPassage: ${ctx.kind==='verse'?refStr(ctx.id,ctx.c,ctx.v):refStr(ctx.id,ctx.c)}\n${ctx.kind==='verse'?`Verse text: ${ctx.text}\n`:''}${head?`Official chapter summary: ${head}\n`:''}Chapter text:\n${chText}\n${srcs?`\nThe app's citation index shows these sources cite the passage (titles only, you have not read them; do not describe their content):\n${srcs}\n`:''}\nReturn JSON only: {"meaning": "2-3 sentences of plain-language meaning", "context": "who is speaking, to whom, what is happening, from the chapter text", ${ctx.kind==='chapter'?'"outline": ["short section outline items with verse ranges"],':''} "key_terms": [{"term":"word or phrase from the text","note":"short note"}], "principles": [{"text":"principle","kind":"explicit or application"}], "today": ["2-3 concrete ways this applies in everyday life today: family, work or school, friendships, trials, social media, service; specific and warm, never preachy"], "questions": ["3 inspiring personal questions to ponder or write about in a journal"], "uncertainty": "one sentence on any interpretive uncertainty, or empty"}`;
    try{const r=await sampleFn.json(prompt,{modelTier:'default'});r.at=Date.now();S.ai[ctx.key]=r;save();tp.innerHTML=renderAI(r);bindAI(tp);journey('understand')}
    catch(e){go.disabled=false;out.innerHTML=`<p class="small muted">${e&&e.code==='not_granted'?'Study notes are not allowed here.':e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':'Could not get an explanation right now.'}</p>`}}}

/* ---------- Scripture Study Engine (study.js) ---------- */
const SE=window.StudyEngine;const STUDY={};window.__loadStudy=(id,d)=>{STUDY[id]=d};
const getStudy=id=>STUDY[id]?Promise.resolve(STUDY[id]):(window.STUDY_INDEX||{})[id]?load('data/study/'+id+'.js').then(()=>STUDY[id]):Promise.resolve(null);
const SEB={};C.books.forEach(b=>SEB[b.id]={ch:b.ch,work:b.work,name:b.name});
const seEnv={books:SEB,verses:(b,c)=>BOOK[b]?BOOK[b].v[c-1]:null};
const stKey=p=>'cs:'+SE.passageArg(p);
// best study for one chapter: written full study > study generated on this device > short notes
function chapterStudy(id,c){const w=STUDY[id]&&STUDY[id][c];if(w)return{st:w,src:'full'};const g=S.study.gen['cs:'+id+'-'+c];if(g)return{st:g,src:'gen'};
  const l=S.ai['chapter:'+id+'.'+c+'.0']||(EXPL[id]&&EXPL[id][c]);return l?{st:SE.fromLegacy(l,{b:id,c,work:BK[id].work}),src:'notes'}:null}
// narrow a chapter study to selected verses (only items whose verses fall in the range)
function narrowStudy(st,v1,v2){const ctx={b:st.book,c:+st.chapter};const hit=ref=>{const r=SE.parseRef(ref,ctx,SEB);return r&&r.local&&r.c===ctx.c&&r.v2>=v1&&r.v1<=v2};
  const o={...st,passage_range:`${st.book}.${st.chapter}.${v1}-${v2}`};const f=(k,fn)=>{if(Array.isArray(st[k]))o[k]=st[k].filter(fn)};
  if(st.story_or_explanation){const ss=st.story_or_explanation.sections;const any=ss.some(s=>s.verses);o.story_or_explanation={...st.story_or_explanation,sections:any?ss.filter(s=>!s.verses||hit(s.verses)):ss}}
  f('chapter_outline',x=>hit(x.verses));f('important_verses',x=>hit(x.ref));f('deeper_understanding',x=>hit(x.ref));f('knowledge_check',x=>hit(x.ref));
  f('principles_and_doctrines',x=>(x.refs||[]).some(hit));f('teachings_about_jesus_christ',x=>(x.refs||[]).some(hit));
  const t=(BOOK[st.book].v[st.chapter-1]||[]).slice(v1-1,v2).join(' ');f('key_words',x=>SE.quoteOk(x.term,t));
  delete o.chapter_summary;delete o.modern_applications;delete o.personal_challenge;return o}
const SRCNAME={full:['Full study','Checked against the scripture text'],gen:['Generated study','Written on this device, then checked against the scripture text'],notes:['Short notes','Quick study notes. Deep study is not written for this chapter yet.']};
VIEWS.cs=async arg=>{
  const p=SE.parsePassage(arg,SEB);if(!p)throw new Error('That passage is not in this library.');
  const b=BK[p.b],scope=SE.scopeOf(p),label=SE.passageLabel(p,SEB);
  const [bk]=await Promise.all([getBook(p.b),getStudy(p.b).catch(()=>null),getExplain(p.b).catch(()=>null)]);
  const mode=S.study.mode||'deep';const key=stKey(p);
  const tabs=`<div class="seg smode" role="tablist" aria-label="Study mode">${SE.MODES.map(([m,t,d])=>`<button role="tab" data-m="${m}" aria-selected="${m===mode}" title="${esc(d)}">${esc(t)}</button>`).join('')}</div>`;
  const head=(sub,badge)=>`<header class="shead"><p class="kicker">${esc(WK[b.work].name)}${sub?' · '+esc(sub):''}</p><h2 class="h1">${esc(label)}</h2>${badge||''}</header>`;
  if(scope==='book'||scope==='chapters'){
    const c1=scope==='book'?1:p.c1,c2=scope==='book'?b.ch.length:p.c2;const rows=[];const kcs=[];
    for(let c=c1;c<=c2;c++){const x=chapterStudy(p.b,c);const st=x&&x.st;const sum=st&&st.chapter_summary&&st.chapter_summary.remember;
      if(x&&x.src==='full')(st.knowledge_check||[]).forEach(q=>kcs.push({...q,ref:c+'.'+String(q.ref).replace(/-(\d+)$/,'-$1')}));
      rows.push(`<a class="fcard schc" href="#cs-${p.b}-${c}"><span class="bcn">${c}</span><span class="grow">${st&&st.chapter_title?`<span class="t">${esc(st.chapter_title)}</span>`:''}<span class="s">${esc((st&&st.chapter_overview||bk.h[c]||'').slice(0,220))}${(st&&st.chapter_overview||'').length>220?'…':''}</span>${sum?`<span class="s rem">“${esc(sum)}”</span>`:''}${x&&x.src==='full'?'<span class="tag off">Full study</span>':''}</span>${ic('next')}</a>`)}
    let body;if(mode==='interactive'){body=kcs.length?SE.render({schema:2,book:p.b,chapter:c1,knowledge_check:kcs},{books:SEB,mode,ic,done:S.study.kc[key]||{}}):`<div class="empty">${mascot('explorer')}<p>Knowledge checks come from full chapter studies. None of the chapters in ${esc(label)} has one yet.</p></div>`}
    else body=`${scope==='book'?bookSum(p.b)+(bk.intro?`<p class="summary intro">${esc(bk.intro)}</p>`:''):''}<p class="small muted">${scope==='book'?`Study ${esc(b.name)} one ${chLabel(b).toLowerCase()} at a time. Each card opens that ${chLabel(b).toLowerCase()}’s study.`:'Each card opens that chapter’s study.'}</p><div class="stack">${rows.join('')}</div><p class="sdisc">${esc(SE.DISCLAIMER)}</p>`;
    return{title:'Study · '+label,back:true,html:`<div class="study">${head(scope==='book'?'Whole book':'Several chapters')}${tabs}<div id="sbody">${body}</div></div>`,after(){bindStudy(p,key,null)}}}
  // one chapter or selected verses
  const c=p.c1;const x=chapterStudy(p.b,c);const gen=scope==='verses'?S.study.gen[key]:null;
  let st=gen||(x&&x.st),src=gen?'gen':x&&x.src;if(st&&scope==='verses'&&!gen)st=narrowStudy(st,p.v1,p.v2);
  const prof=SE.profile(p.b,c,b.work);const sn=SRCNAME[src]||['',''];
  const badge=st?`<p class="sbadge sb-${src}"><span class="tag ${src==='full'?'off':'ai'}">${sn[0]}</span> <span class="small muted">${esc(sn[1])}${scope==='verses'&&!gen?' · narrowed from the chapter study':''}</span></p>`:'';
  const verses=bk.v[c-1];const nV=verses.length;
  const passage=scope==='verses'?`<div class="spass">${verses.slice(p.v1-1,p.v2).map((t,i)=>`<p><a class="vn" href="#read-${p.b}-${c}-${p.v1+i}">${p.v1+i}</a> ${esc(t)}</p>`).join('')}</div>`:'';
  const ct=await getCites(p.b).catch(()=>({}));
  const top=verses.map((_,i)=>[i+1,verseCites(p.b,ct,c,i+1).filter(y=>y[1]==='c').length]).filter(y=>y[1]&&(!p.v1||(y[0]>=p.v1&&y[0]<=p.v2))).sort((a2,b2)=>b2[1]-a2[1]).slice(0,6);
  const all=[];for(const[v1,v2,si]of(ct[c]||[]))if(!p.v1||(v2>=p.v1&&v1<=p.v2))all.push(si);const ss=sortSrc(all);
  const extra={important_verses:top.length?`<p class="small muted" style="margin-top:12px">Most-cited verses in conference talks and lessons:</p><div class="chips">${top.map(([v,n])=>`<a class="chip" href="#read-${p.b}-${c}-${v}">v${v} · ${n}</a>`).join('')}</div>`:'',
    source_references:ss.length?`<p class="small muted" style="margin-top:12px">Talks and lessons in this library that cite ${esc(label)} (${ss.length}):</p><ul class="list">${ss.slice(0,8).map(si=>srcLi(si)).join('')}</ul>${ss.length>8?`<button class="chip" id="sallsrc">Show all ${ss.length}</button>`:''}`:''};
  if(st&&!st.important_verses&&mode==='deep'&&top.length)st={...st,important_verses:[]};
  if(st&&!st.source_references&&mode==='deep'&&ss.length)st={...st,source_references:[]};
  const canGen=!!sampleFn&&src!=='full'&&!(scope==='verses'&&gen);
  const genBox=canGen?`<div class="ai-box sgen"><p class="small"><b>${src==='notes'||!st?'Want the full study?':'Write a study for just these verses?'}</b> Claude can write a ${scope==='verses'?'study of these verses':'deep study of this chapter'} with every section. Every quote and verse number is checked against the scripture text before it is shown.</p><button class="btn sm" id="sgo">${ic('spark')} Write the ${scope==='verses'?'verse':'deep'} study</button><div id="sgout" role="status"></div></div>`
    :src==='notes'&&mode!=='quick'?`<p class="small muted snote">The full ${mode==='interactive'?'interactive activities':'deep study'} for this ${chLabel(b).toLowerCase()} ${mode==='interactive'?'are':'is'} not written yet. Quick study works now, and the talks and lessons below cite this chapter.</p>`:'';
  const pick=`<details class="spick"><summary>${ic('list')} ${scope==='verses'?'Change verses':'Study selected verses'}</summary><form id="spf" class="row"><label>From <input type="number" id="sv1" min="1" max="${nV}" value="${p.v1||1}" inputmode="numeric"></label><label>to <input type="number" id="sv2" min="1" max="${nV}" value="${p.v2||nV}" inputmode="numeric"></label><button class="btn sm">Study</button></form></details>`;
  const nav=`<div class="row snav"><a class="chip" href="#read-${p.b}-${c}${p.v1?'-'+p.v1:''}">${ic('book')} Read ${esc(scope==='verses'?label:refStr(p.b,c))}</a>${scope==='verses'?`<a class="chip" href="#cs-${p.b}-${c}">Whole ${chLabel(b).toLowerCase()}</a>`:''}${b.ch.length>1?`<a class="chip" href="#cs-${p.b}">Whole book</a>`:''}</div>`;
  const body=st?SE.render(st,{books:SEB,mode,ic,done:S.study.kc[key]||{},extraHtml:mode==='deep'?extra:null,onChallenge:1,challengeDone:S.study.chal[key],onPonder:1}):`<div class="empty">${mascot('explorer')}<p>There are no study notes for ${esc(label)} yet.</p></div>`;
  return{title:'Study · '+label,back:true,html:`<div class="study">${head((st&&st.chapter_title)||prof.genreName,badge)}${nav}${passage}${tabs}<div id="sbody">${body}</div>${genBox}${pick}<div class="pager">${studyPager(p.b,c)}</div></div>`,
    after(){bindStudy(p,key,st,ss)}}};
function studyPager(id,c){const b=BK[id];return`${c>1?`<a href="#cs-${id}-${c-1}">${ic('back')} ${chLabel(b)} ${c-1}</a>`:'<span></span>'}${c<b.ch.length?`<a href="#cs-${id}-${c+1}" style="margin-left:auto">${chLabel(b)} ${c+1} ${ic('next')}</a>`:''}`}
function bindStudy(p,key,st,ss){const root=$('.study');if(!root)return;journey('understand');
  root.querySelectorAll('.smode [data-m]').forEach(t=>t.onclick=()=>{S.study.mode=t.dataset.m;save();render()});
  const sb=$('#sbody');const label=SE.passageLabel(p,SEB);
  SE.bind(sb,{onAnswer:(i,ok,j)=>{(S.study.kc[key]=S.study.kc[key]||{})[i]=j;S.quiz.total++;if(ok)S.quiz.correct++;save();sfx(ok?'right':'wrong');journey('practice')},
    onComplete:(sc,n)=>{act('quiz');xp('study:'+key,20,'Knowledge check');toast(`${sc} of ${n} correct`)},
    onChallenge:()=>{const q=st&&st.personal_challenge;studyWrite(`Challenge · ${label}`,q?q.reflection:'',['challenge'],p,()=>{S.study.chal[key]=1;save();xp('chal:'+key+':'+today(),15,'Personal challenge');render()})},
    onPonder:i=>{const q=st&&st.reflection_questions&&st.reflection_questions[i];studyWrite(`Ponder · ${label}`,q?q.q:'',['ponder'],p)}});
  const f=$('#spf');if(f)f.onsubmit=e=>{e.preventDefault();const v1=+$('#sv1').value,v2=+$('#sv2').value;const q=SE.parsePassage(`${p.b}-${p.c1}-${Math.min(v1,v2)}-${Math.max(v1,v2)}`,SEB);if(q)location.hash='cs-'+SE.passageArg(q);else toast('Choose verses in this chapter')};
  const all=$('#sallsrc');if(all)all.onclick=()=>sheet(`<h3 class="h2" style="margin-top:0">Talks and lessons · ${esc(label)}</h3><ul class="list">${ss.map(si=>srcLi(si)).join('')}</ul>`);
  const go=$('#sgo');if(go)go.onclick=()=>studyGenerate(p,key,go)}
function studyWrite(ti,q,tags,p,done){sheet(`<div class="shh"><b>${esc(ti)}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>${q?`<p style="font-weight:650">${esc(q)}</p>`:''}<textarea id="swt" style="min-height:120px;width:100%" placeholder="Write your thoughts…"></textarea><button class="btn block" id="sws" style="margin-top:10px">${ic('check')} Save to journal</button>`,el=>{
  el.querySelector('[data-close]').onclick=closeSheet;el.querySelector('#sws').onclick=()=>{const body=el.querySelector('#swt').value.trim();if(!body){el.querySelector('#swt').focus();return}const now=Date.now();
    S.journal.push({id:'j'+now.toString(36),ti,body:(q?q+'\n\n':'')+body,tags,ref:`${p.b}.${p.c1||1}.${p.v1||1}`,ct:now,ut:now});save();act('reflect');journey('reflect');closeSheet();toast('Saved to your journal');done&&done()}})}
async function studyGenerate(p,key,btn){const out=$('#sgout');btn.disabled=true;out.innerHTML='<p class="small muted">Writing the study and checking every quote and verse number… this can take a minute.</p>';
  try{const c=p.c1;const b=BK[p.b];const vs=BOOK[p.b].v[c-1];
    const ct=await getCites(p.b).catch(()=>({}));const srcs=sortSrc((ct[c]||[]).filter(([v1,v2])=>!p.v1||(v2>=p.v1&&v1<=p.v2)).map(x=>x[2])).slice(0,12).map(si=>{const s=SRC[si];return s.t==='gc'?`Conference talk "${s.ti}" by ${s.sp} (${confName(s.d)})`:`Come, Follow Me lesson "${s.ti}" (${s.d})`});
    const prompt=SE.buildPrompt({b:p.b,c,work:b.work,bookName:b.name,label:SE.passageLabel(p,SEB),verses:vs,v1:p.v1,v2:p.v2,head:BOOK[p.b].h[c],scope:SE.scopeOf(p),sources:srcs,bookIds:C.books.map(x=>x.id).join(', ')});
    const raw=await sampleFn.json(prompt,{modelTier:'default'});
    Object.assign(raw,{schema:2,book:p.b,chapter:c,passage_range:p.v1?`${p.b}.${c}.${p.v1}-${p.v2}`:`${p.b}.${c}`,standard_work:b.work,content_disclaimer:SE.DISCLAIMER});raw.source_references=[];
    const r=SE.clean(raw,seEnv);if(r.errors&&r.errors.length&&!r.study.chapter_overview)throw new Error('check');
    r.study.meta={origin:'generated',at:Date.now(),removed:r.removed.length};S.study.gen[key]=r.study;save();journey('understand');render()}
  catch(e){btn.disabled=false;out.innerHTML=`<p class="small muted">${e&&e.code==='not_granted'?'Study writing is not allowed here.':e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':'Could not write a study that passed the checks. Please try again.'}</p>`}}

/* ---------- study hub ---------- */
VIEWS.history=historyView;
VIEWS.quick=async()=>{const vs=LIBX.verses;if(S.quick.day!==today()){S.quick.day=today();S.quick.today=0}const v=vs.length?vs[(dayN()*7+S.quick.today*13)%vs.length]:null;const tq=LIBX.trivia.length?pickLib('trivia')[0]:null;let stage=0;
  return{title:'5-minute study',back:true,html:`<div id="qk"></div>`,after(){const g=$('#qk');const steps=['Read','Think','Apply'];
    const top=()=>`<div class="qk-steps">${steps.map((t,j)=>`<span class="${j<stage?'ok':j===stage?'on':''}"><i>${j<stage?ic('check'):j+1}</i>${t}</span>`).join('')}</div>`;
    const finish=saved=>{S.quick.n++;S.quick.today++;save();sfx('chime');act('quick');journey('practice');if(S.quick.today<=2)xp('quick:'+today()+':'+S.quick.today,15,'5-minute study');stage=3;
      g.innerHTML=`<div class="card result pop">${mascot(MOOD.quickDone,'Liahona')}<p class="kicker" style="margin-top:6px">Well done</p><h2 class="h1" style="margin:4px 0">You studied today</h2><p class="muted" style="margin:0 auto 10px;max-width:32ch">${saved?'Your thought is saved in your journal. ':''}Small and simple things, every day.</p>${kpis([[streak(),'day streak'],[S.quick.n,'quick studies'],[rankStats().name,'rank']])}<div class="row" style="justify-content:center;flex-wrap:wrap">${v?`<a class="btn" href="#read-${v.b}-${v.c}">${ic('book')} Keep reading ${esc(refStr(v.b,v.c))}</a>`:''}<a class="btn ghost" href="#home">Done</a></div></div>`};
    const show=()=>{if(stage===0){if(!v){stage=1;return show()}g.innerHTML=top()+`<div class="votd qk-v"><span class="k">${ic('book')} Read slowly</span><span class="q">“${esc(v.q)}”</span><span class="r">${esc(v.ref)}</span>${v.x?`<span class="x">${esc(v.x)}</span>`:''}</div><p class="small muted" style="margin:10px 2px">Read it twice. Which word or phrase stands out to you?</p><button class="btn block" id="qn">${ic('check')} I read it</button><a class="btn ghost block" style="margin-top:8px" href="#read-${v.b}-${v.c}-${v.v}">${ic('book')} Read the whole chapter</a>`;$('#qn').onclick=()=>{stage=1;show()}}
      else if(stage===1){if(!tq){stage=2;return show()}const Q=tq.mk;g.innerHTML=top()+`<div class="qcard"><p class="kicker" style="margin-bottom:10px">Quick question</p><p class="qtext">${Q.prompt}</p></div><div style="margin-top:6px">${Q.opts.map((o,j)=>`<button class="opt" data-o="${esc(o)}"><span class="lt">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div><div id="fb" role="status" class="fb"></div><button class="btn block" id="qn" style="margin-top:12px;display:none">Next ${ic('next')}</button>`;
        g.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(g.dataset.lock)return;g.dataset.lock=1;const ok=b.dataset.o===Q.ans;S.quiz.total++;if(ok)S.quiz.correct++;save();b.classList.add(ok?'ok':'no');sfx(ok?'right':'wrong');if(!ok)g.querySelectorAll('.opt').forEach(x=>{if(x.dataset.o===Q.ans)x.classList.add('ok')});const fb=$('#fb');fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`${mascot(ok?'correct':'wrong','')}<span>${ok?'Correct!':'Not quite, and that’s okay.'} <span class="small">${libLink(tq)}</span></span>`;const n=$('#qn');n.style.display='';n.onclick=()=>{delete g.dataset.lock;stage=2;show()}})}
      else if(stage===2){g.innerHTML=top()+`<div class="card"><p class="kicker" style="margin:0 0 6px">One small step</p><label for="qr" style="font-weight:650">${v?`What is one thing you can do today because of ${esc(v.ref)}?`:'What is one thing you can do today because of what you studied?'}</label><textarea id="qr" style="margin-top:10px;min-height:96px" placeholder="Today I will…"></textarea></div><button class="btn block" id="qs">${ic('check')} Save and finish</button><button class="btn ghost block" id="qx" style="margin-top:8px">Finish without writing</button>`;
        $('#qs').onclick=()=>{const body=($('#qr').value||'').trim();if(!body){$('#qr').focus();return}const now=Date.now();S.journal.push({id:'j'+now.toString(36),ti:v?'5-minute study · '+v.ref:'5-minute study',body,tags:['quick'],ref:v?`${v.b}.${v.c}.${v.v}`:'',ct:now,ut:now});act('reflect');journey('reflect');finish(true)};$('#qx').onclick=()=>finish(false)}};
    show()}}};
VIEWS.study=async()=>{const wk=thisWeek();return{title:'Study',html:`
  <section class="hero navy">${cornerArt('study')}<h2>Study Hub</h2><p>Explore lessons, talks and study resources.</p></section>
  <form id="qf" role="search" style="margin-top:14px"><label class="sr" for="q">Search scriptures</label><div class="field">${ic('search')}<input type="search" id="q" placeholder="Go to Alma 32:21 or search words"></div></form>
  <div style="margin-top:14px">${qotdCard()}</div>
  <div class="stack" style="margin-top:14px">
   <a class="fcard" href="#cfm"><span class="tile">${ic('cal')}</span><span class="grow"><span class="t">Come, Follow Me</span><span class="s">${wk!=null?'This week: '+esc(splitT(SRC[wk].ti)[0]):'Weekly lessons and archives by year'}</span></span>${ic('next')}</a>${window.SEMI?`<a class="fcard" href="#semi"><span class="tile">${ic('book')}</span><span class="grow"><span class="t">Seminary and Institute</span><span class="s">${SEMI.sem.units.reduce((a,u)=>a+u.ls.length,0)} Seminary lessons · Doctrinal Mastery · ${SEMI.inst.length} Institute courses</span></span>${ic('next')}</a>`:''}
   <a class="fcard" href="#confs"><span class="tile">${ic('mic')}</span><span class="grow"><span class="t">General Conference</span><span class="s">Talks by conference, session and speaker</span></span>${ic('next')}</a>
   <a class="fcard" href="#index"><span class="tile">${ic('layers')}</span><span class="grow"><span class="t">Scripture Citation Index</span><span class="s">See which talks and lessons cite each verse</span></span>${ic('next')}</a>
   <a class="fcard" href="#history"><span class="tile">${ic('flag')}</span><span class="grow"><span class="t">Church History</span><span class="s">${LIBX.history.length} facts about the Restoration, with sources</span></span>${ic('next')}</a>
   <a class="fcard" href="#search"><span class="tile">${ic('search')}</span><span class="grow"><span class="t">Search Scriptures</span><span class="s">Find words, phrases or references in all five works</span></span>${ic('next')}</a>
   <a class="fcard" href="#sources"><span class="tile">${ic('shield')}</span><span class="grow"><span class="t">Sources and Rights</span><span class="s">Where each part of the library comes from</span></span>${ic('next')}</a>
  </div>
  <h3 class="h3">More in Gospel Library</h3><p class="small muted" style="margin-top:0">Institute manuals, Guide to the Scriptures and Gospel Topics are planned next. For now, open them in Gospel Library:</p>
  <div class="chips"><a class="chip" href="https://www.churchofjesuschrist.org/study/manual/institute-student-readings?lang=eng">Institute ${ic('ext')}</a><a class="chip" href="https://www.churchofjesuschrist.org/study/scriptures/gs?lang=eng">Guide to the Scriptures ${ic('ext')}</a><a class="chip" href="https://www.churchofjesuschrist.org/study/manual/gospel-topics?lang=eng">Gospel Topics ${ic('ext')}</a></div>`,
  after(){$('#qf').onsubmit=e=>{e.preventDefault();goQuery($('#q').value)}}}};
function goQuery(q){const r=parseRef(q);if(r&&/\d/.test(q)){location.hash=`read-${r.b}-${r.c||1}${r.v1?'-'+r.v1:''}`}else if(r&&!/\s/.test(q.trim())&&q.trim().length>3&&BK[r.b].name.toLowerCase().startsWith(q.trim().toLowerCase())){location.hash=(BK[r.b].ch.length>1?'book-':'read-')+r.b+(BK[r.b].ch.length>1?'':'-1')}else{sessionStorage.setItem('lq',q);location.hash='search'}}

const rdStr=s=>s.rd.slice(0,3).map(r=>refStr(r[0],r[1],fullCh(...r)?0:r[2],r[3])).join('; ')+(s.rd.length>3?'…':'');
VIEWS.cfm=async()=>{const wk=thisWeek();const years=[...new Set(L.cfm.map(m=>m.y))].sort((a,b)=>b-a);
  return{title:'Come, Follow Me',back:true,html:`${tipRow('teacher','Study the reading first, then use the lesson ideas with your family or class.')}${wk!=null?`<a class="lhead" href="#lesson-${wk}" style="display:block;text-decoration:none;color:inherit">${lessonArt()}<p class="kicker">This week · ${esc(SRC[wk].dt)}</p><h2 class="h1">${esc(splitT(SRC[wk].ti)[0])}</h2><p class="small" style="margin:0;color:var(--ink-2)">${esc(splitT(SRC[wk].ti)[1]||rdStr(SRC[wk]))}</p><span class="row" style="margin-top:12px;gap:8px">${S.lessonsDone[wk]?`<span class="done-pill">${ic('check')} Studied</span>`:`<span class="btn sm">${ic('book')} Open lesson</span>`}</span></a>`:''}
  ${years.map(y=>`<div class="yr">${y}</div><div class="stack">${L.cfm.map((m,i)=>[m,i]).filter(([m])=>m.y===y).map(([m,i])=>{const n=manName(m.f);const dn=m.l.filter(si=>S.lessonsDone[si]).length;const[icn]=WSTYLE[{'Old Testament':'ot','New Testament':'nt','Book of Mormon':'bofm','Doctrine and Covenants':'dc-testament'}[n.work]]||['users'];return`<a class="fcard" href="#manual-${i}"><span class="tile">${ic(icn)}</span><span class="grow"><span class="t">${esc(n.work)}</span><span class="s">${esc(n.aud||'')} · ${m.l.length} pages${dn?` · ${dn} studied`:''}</span></span>${ic('next')}</a>`}).join('')}</div>`).join('')}
  <p class="tiny muted" style="margin-top:16px">Each year is kept separate and labelled with its edition. Archived years are not the current curriculum.</p>`}};
VIEWS.manual=async i=>{const m=L.cfm[+i];const n=manName(m.f);const wk=thisWeek();const dated=m.l.filter(si=>SRC[si].dt);const dn=dated.filter(si=>S.lessonsDone[si]).length;return{title:`${n.work} ${n.year}`,back:true,html:`
  <p class="kicker">Come, Follow Me · ${n.year}</p><h2 class="h1">${esc(n.work)}</h2><p class="lede">${esc(n.aud)} · <a href="${esc(m.u)}" style="color:var(--accent-ink);font-weight:600">Open in Gospel Library</a></p>
  ${dated.length?`<div class="prog" style="margin:10px 0 16px"><span class="small muted">${dn} of ${dated.length} lessons studied</span><div class="bar"><i style="width:${(dn/dated.length*100).toFixed(1)}%"></i></div></div>`:''}
  <ul class="list">${m.l.map(si=>{const s=SRC[si];const d=S.lessonsDone[si];return`<li><a class="li" href="#lesson-${si}" ${si===wk?'style="background:var(--surface-2)"':''}><span class="grow"><span class="t">${si===wk?'<span class="tag gc" style="margin-right:6px">This week</span>':''}${esc(s.ti)}</span><span class="s" style="display:block">${esc(s.dt||'Introductory page')}${s.rd.length?' · '+esc(rdStr(s)):''}</span></span>${d?`<svg class="chk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Studied"><path d="${P.checkc}"/></svg>`:ic('next')}</a></li>`}).join('')}</ul>`}};
function refsList(rs){const g={};for(const r of rs){const k=r[0];(g[k]=g[k]||[]).push(r)}return Object.keys(g).sort((a,b)=>BK[a].i-BK[b].i).map(b=>`<div class="h3" style="margin:12px 0 6px">${esc(BK[b].name)}</div><div class="chips">${g[b].map(r=>{const w=fullCh(...r);return`<a class="chip" href="#read-${r[0]}-${r[1]}${w?'':'-'+r[2]}">${esc(refStr(r[0],r[1],w?0:r[2],r[3]).replace(BK[b].name+' ','').replace('D&C ',''))}</a>`}).join('')}</div>`).join('')}
VIEWS.lesson=async si=>{si=+si;const s=SRC[si];const m=L.cfm[s.m];const n=manName(m.f);S.opened.lesson[si]=1;save();journey('discover');const done=S.lessonsDone[si];
  return{title:'Lesson',back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html:`<div class="lhead">${lessonArt()}<p class="kicker">Come, Follow Me · ${esc(n.work)} ${n.year}</p><h2 class="h1">${esc(splitT(s.ti)[0])}</h2>${splitT(s.ti)[1]?`<p style="margin:0 0 6px;font-weight:600;color:var(--accent-ink)">${esc(splitT(s.ti)[1])}</p>`:''}${s.dt?`<p class="small" style="margin:0;color:var(--ink-2)">${ic('cal').replace('<svg','<svg style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"')}${esc(s.dt)}${n.aud?' · '+esc(n.aud):''}</p>`:`<p class="small muted" style="margin:0">${esc(n.aud)}</p>`}${done?`<p style="margin:10px 0 0"><span class="done-pill">${ic('check')} Studied</span></p>`:''}</div>
  ${s.rd.length?`<h3 class="h3">Scripture reading</h3><div class="chips">${s.rd.map(r=>{const w=fullCh(...r);return`<a class="chip" href="#read-${r[0]}-${r[1]}${w?'':'-'+r[2]}">${ic('book')} ${esc(refStr(r[0],r[1],w?0:r[2],r[3]))}</a>`}).join('')}</div>`:''}
  <div class="row" style="margin-top:16px;flex-wrap:wrap">${s.dt?`<button class="btn${done?' soft':''}" id="ldone" style="flex:1 1 200px">${ic('check')} ${done?'Lesson studied':'Mark as complete'}</button>`:''}<a class="btn ghost" href="${esc(m.u)}" style="flex:1 1 160px">${ic('ext')} Gospel Library</a></div>
  <h3 class="h3" style="margin-top:26px">Lesson overview</h3>
  <article class="prose classic" id="tx" style="margin-top:6px"><p class="small muted">Loading the lesson…</p></article>
  <details class="card" style="margin-top:16px"><summary><b>Scriptures cited in this lesson · ${s.r.length}</b></summary>${s.r.length?refsList(s.r):'<p class="small muted">No scripture references found in this page.</p>'}</details>`,after(){
  load('data/lessons/'+s.m+'.js').then(()=>{const el=$('#tx');if(!el)return;let ps=(LESSONS[s.m]||{})[si]||[];ps=ps.filter((x,i)=>!(i<2&&/Come, Follow Me/.test(x[1])&&/^“/.test(x[1])));el.innerHTML=ps.length?prose(ps,'l.'+si)+'<p class="tiny muted">© Intellectual Reserve, Inc. From the manual you saved for personal study.</p>':'<p class="small muted">This page has no text.</p>'},()=>{const el=$('#tx');if(el)el.innerHTML='<p class="small muted">Could not open the lesson text here.</p>'});fsBind();paraTaps($('#tx'),'l.'+si,splitT(s.ti)[0],'#lesson-'+si);const b=$('#ldone');if(b)b.onclick=()=>{if(S.lessonsDone[si])return;S.lessonsDone[si]=today();act('lesson');xp('lesson:'+si,20,'Study lesson');save();render()}}}};

const talkLi=si=>{const s=SRC[si];return`<li><a class="li" href="#talk-${si}"><span class="avatar" aria-hidden="true">${face(s.sp)}</span><span class="grow"><span class="t">${esc(s.ti)}</span><span class="s" style="display:block">${esc(s.sp)}</span></span><span class="n">${s.r.length} refs</span></a></li>`};
VIEWS.confs=async()=>{const byY={};L.conf.forEach(([d,l])=>{const y=d.slice(0,4);(byY[y]=byY[y]||[]).push([d,l])});
  return{title:'General Conference',back:true,html:`<form id="tf" role="search"><label class="sr" for="tq">Search talks</label><div class="field">${ic('search')}<input type="search" id="tq" placeholder="Search by speaker or title"></div></form><div id="tr"></div>
  <div id="cl">${Object.keys(byY).sort().reverse().map(y=>`<div class="yr">${y}</div><div class="confs">${byY[y].sort().reverse().map(([d,l])=>`<a href="#conf-${d}"><span class="tile">${ic('mic')}</span><span><b>${esc(confName(d).split(' ')[0])}</b><span>${l.length} talks</span></span></a>`).join('')}</div>`).join('')}</div>
  <p class="tiny muted" style="margin-top:18px">${L.stats.talks.toLocaleString()} talks from ${L.conf.length} conferences. Titles, speakers, links and scripture references come from Gospel Library.</p>`,
  after(){const run=()=>{const q=$('#tq').value.trim().toLowerCase();if(q.length<2){$('#tr').innerHTML='';$('#cl').hidden=false;return}const hits=[];for(let i=0;i<SRC.length&&hits.length<80;i++){const s=SRC[i];if(s.t==='gc'&&(s.sp.toLowerCase().includes(q)||s.ti.toLowerCase().includes(q)))hits.push(i)}$('#cl').hidden=true;$('#tr').innerHTML=hits.length?`<p class="small muted" style="margin:14px 0 8px">${hits.length>=80?'First 80 matches':hits.length+' talks'}</p><ul class="list">${sortSrc(hits).map(si=>srcLi(si)).join('')}</ul>`:`<div class="empty">${mascot('listening','')}<p>No talks match.</p></div>`};$('#tq').oninput=run;$('#tf').onsubmit=e=>{e.preventDefault();run()}}}};
VIEWS.conf=async d=>{const l=(L.conf.find(x=>x[0]===d)||[])[1]||[];let ses='';const nses=new Set(l.map(si=>SRC[si].se).filter(Boolean)).size;return{title:`${confName(d)} conference`,back:true,html:`<p class="kicker">General Conference</p><h2 class="h1">${esc(confName(d))}</h2><p class="lede">${l.length} talks${nses?` · ${nses} sessions`:''}</p><ul class="list" style="margin-top:14px">${l.map(si=>{const s=SRC[si];const h=s.se&&s.se!==ses?`</ul><h3 class="h3">${esc(s.se)}</h3><ul class="list">`:'';ses=s.se;return h+talkLi(si)}).join('')}</ul>`.replace(/<ul class="list"( style="margin-top:14px")?><\/ul>/,'')}};
VIEWS.talk=async si=>{si=+si;const s=SRC[si];S.opened.talk[si]=1;save();journey('discover');
  return{title:'Talk',back:true,actions:`<button class="ib" id="fsdown" aria-label="Smaller text">A−</button><button class="ib" id="fsup" aria-label="Larger text">A+</button>`,html:`<p class="kicker">${esc(confName(s.d))} general conference${s.se?' · '+esc(s.se):''}</p><h2 class="h1">${esc(s.ti)}</h2>
  <div class="speaker"><span class="avatar lg" aria-hidden="true">${face(s.sp)}</span><span><b>${esc(s.sp)}</b><span>${esc(s.ro)}</span></span></div>
  ${s.k?`<div class="card pale"><p class="summary" style="margin:0">${esc(s.k)}</p></div>`:''}
  <div class="row" style="margin-top:14px;flex-wrap:wrap"><a class="btn ghost sm" href="${esc(s.u)}">${ic('ext')} Listen in Gospel Library</a><span class="chip">${ic('book')} ${s.r.length} ${s.r.length===1?'scripture':'scriptures'} cited</span></div>
  <article class="prose classic" id="tx"><p class="small muted">Loading the talk…</p></article>
  <details class="card" style="margin-top:16px"><summary><b>Scriptures cited · ${s.r.length}</b></summary>${s.r.length?refsList(s.r):'<p class="small muted">This talk links no scripture references.</p>'}</details>`,
  after(){fsBind();paraTaps($('#tx'),'t.'+si,s.ti+' · '+s.sp,'#talk-'+si);load('data/talks/'+s.d+'.js').then(()=>{const t=(TALKS[s.d]||{})[si];const el=$('#tx');if(!el)return;if(!t){el.innerHTML='<p class="small muted">The text of this talk is not in the library. Use the Gospel Library button above.</p>';return}
    window.__tnotes={si,n:t[1]};el.innerHTML=prose(t[0],'t.'+si)+(t[1].length?`<details class="notes"><summary>Notes · ${t[1].length}</summary><ol>${t[1].map(([mk,x],j)=>`<li id="tn-${j+1}">${markup(x)}</li>`).join('')}</ol></details>`:'')+`<p class="tiny muted">© Intellectual Reserve, Inc. Saved for personal study from Gospel Library.</p>`},()=>{const el=$('#tx');if(el)el.innerHTML='<p class="small muted">Could not open the talk text here.</p>'})}}};

/* ---------- citation index ---------- */
let ciFilter='all';
const ciOk=si=>ciFilter==='all'||SRC[si].t===ciFilter;
const ciChips=()=>`<div class="seg" role="group" aria-label="Source filter">${[['all','All sources'],['gc','Conference'],['cfm','Come, Follow Me']].map(([k,l])=>`<button data-f="${k}" aria-pressed="${ciFilter===k}">${l}</button>`).join('')}</div>`;
const bindCi=()=>document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ciFilter=b.dataset.f;render().then(()=>{})});
const kpis=a=>`<div class="kpis">${a.map(([v,l])=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
VIEWS.index=async arg=>{
  if(!arg){const mx=Math.max(1,...L.top.slice(0,10).map(x=>x[3]));return{title:'Scripture Citation Index',back:true,html:`<p class="lede">See how often each book, chapter and verse is cited in General Conference talks and Come, Follow Me lessons.</p>
    ${kpis([[L.stats.talks.toLocaleString(),'conference talks'],[L.stats.lessons.toLocaleString(),'lesson pages'],[L.stats.cites.toLocaleString(),'citations']])}
    <div class="sh"><h3 class="h3">Top cited scriptures</h3></div>
    <ul class="list">${L.top.slice(0,10).map(([b,c,v,n],i)=>`<li><a class="li" href="#index-${b}-${c}-${v}"><span class="topv" style="flex:1"><span class="rk">${i+1}</span><span><span class="t">${esc(refStr(b,c,v))}</span><span class="bar"><i style="width:${(n/mx*100).toFixed(1)}%"></i></span></span><span class="n">${n}</span></span></a></li>`).join('')}</ul>
    <h3 class="h3">Choose a book</h3>${C.works.map(w=>`<p class="kicker" style="margin:16px 0 8px">${esc(w.name)}</p><div class="chips bookchips">${C.books.filter(b=>b.work===w.id).map(b=>`<a class="chip" href="#index-${b.id}">${esc(b.name)}</a>`).join('')}</div>`).join('')}`}};
  const m=arg.match(/^(.+?)(?:-(\d+))?(?:-(\d+))?$/);const id=m[1],c=m[2]?+m[2]:0,v=m[3]?+m[3]:0;const b=BK[id];const ct=await getCites(id);
  if(!c){const rows=b.ch.map((_,i)=>{const set=new Set();(ct[i+1]||[]).forEach(([a,z,si,k])=>{if(k==='c'&&ciOk(si))set.add(si)});return set.size});const mx=Math.max(1,...rows);const top=rows.indexOf(Math.max(...rows));const tot=rows.reduce((a,x)=>a+x,0);
    return{title:`${b.name} · citations`,back:true,html:`<p class="kicker">${esc(WK[b.work].name)}</p><h2 class="h1">${esc(b.name)}</h2>${ciChips()}
    ${kpis([[tot.toLocaleString(),'citations by '+chLabel(b).toLowerCase()],[rows.filter(x=>x).length+' / '+rows.length,chLabel(b).toLowerCase()+'s cited'],[mx>0&&tot?`${chLabel(b)==='Section'?'§ ':chLabel(b)==='Psalm'?'Ps. ':'Ch. '}${top+1}`:'–','most cited']])}
    <ul class="list">${rows.map((n,i)=>`<li><a class="ci-row${i===top&&n?' top1':''}" href="#index-${id}-${i+1}"><span>${chLabel(b)==='Section'?'§':''}${i+1}</span><span class="bar"><i style="width:${(n/mx*100).toFixed(1)}%"></i></span><span class="n">${n}</span></a></li>`).join('')}</ul><p class="tiny muted">Number of talks and lessons citing each ${chLabel(b).toLowerCase()} (reading assignments not counted).</p>`,after:bindCi}}
  if(!v){const bk=await getBook(id);const n=b.ch[c-1];const rows=[];for(let i=1;i<=n;i++)rows.push(new Set(verseCites(id,ct,c,i).filter(([si,k])=>k==='c'&&ciOk(si)).map(x=>x[0])).size);const mx=Math.max(1,...rows);const top=rows.indexOf(Math.max(...rows));
    const whole=new Set((ct[c]||[]).filter(([a,z,si])=>fullCh(id,c,a,z)&&ciOk(si)).map(x=>x[2]));
    return{title:`${refStr(id,c)} · citations`,back:true,html:`<p class="kicker">${esc(b.name)}</p><h2 class="h1">${esc(refStr(id,c))}</h2>${ciChips()}
    ${kpis([[rows.reduce((a,x)=>a+x,0).toLocaleString(),'verse citations'],[whole.size.toLocaleString(),'whole-'+chLabel(b).toLowerCase()+' sources'],[mx&&rows[top]?'v'+(top+1):'–','most cited']])}
    <div class="row" style="margin:0 0 12px"><a class="btn sm ghost" href="#read-${id}-${c}">${ic('book')} Read ${esc(refStr(id,c))}</a></div>
    <ul class="list">${rows.map((n,i)=>`<li><a class="ci-row${i===top&&n?' top1':''}" href="#index-${id}-${c}-${i+1}" title="${esc(bk.v[c-1][i].slice(0,90))}"><span>v${i+1}</span><span class="bar"><i style="width:${(n/mx*100).toFixed(1)}%"></i></span><span class="n">${n}</span></a></li>`).join('')}</ul>`,after:bindCi}}
  const bk=await getBook(id);const list=verseCites(id,ct,c,v).filter(([si])=>ciOk(si));
  return{title:refStr(id,c,v),back:true,html:`<div class="vt card" style="font:400 17px/1.65 var(--f-text);color:var(--text)">${esc(bk.v[c-1][v-1])}</div><div style="margin:14px 0">${ciChips()}</div><div class="row" style="margin:0 0 12px"><a class="btn sm ghost" href="#read-${id}-${c}-${v}">${ic('book')} Open in reader</a><span class="small muted">${list.length} sources</span></div>
   ${list.length?`<ul class="list">${sortSrc(list.map(x=>x[0])).map(si=>srcLi(si)).join('')}</ul>`:'<p class="empty">No direct citations with this filter.</p>'}`,after:bindCi}};

/* ---------- search ---------- */
VIEWS.search=async()=>{const q0=sessionStorage.getItem('lq')||'';sessionStorage.removeItem('lq');
  return{title:'Search',back:true,html:`<form id="sf" role="search"><label class="sr" for="sq">Search</label><div class="field big">${ic('search')}<input type="search" id="sq" value="${esc(q0)}" placeholder="Alma 32:21, or words like faith hope" autofocus enterkeyhint="search"></div></form>
   <div class="chips scrollx" style="margin-top:12px" role="group" aria-label="Limit to">${[['all','All'],...C.works.map(w=>[w.id,w.name])].map(([k,l])=>`<button class="chip" data-w="${k}" aria-pressed="${k==='all'}">${esc(l)}</button>`).join('')}</div><div id="sr" style="margin-top:14px"></div>`,
   after(){let W='all';const run=async()=>{const q=$('#sq').value.trim();const out=$('#sr');if(!q){out.innerHTML=`<div class="row" style="align-items:center;margin:0 0 6px">${mascot('pointing','')}<div class="bubble grow">Type a reference to jump straight to it, or words to search every verse.</div></div><h3 class="h3">Reference shortcuts</h3><div class="chips">${['Alma 32:21','Moroni 10:4','John 3:16','2 Nephi 2:25','D&C 4','Moses 1:39','Ether 12:27','Matthew 5'].map(x=>`<button class="chip" data-sug="${esc(x)}">${ic('book')} ${esc(x)}</button>`).join('')}</div><h3 class="h3">Try searching for</h3><div class="chips">${['faith hope charity','be still','living water','tender mercies','plan of salvation','come unto christ'].map(x=>`<button class="chip" data-sug="${esc(x)}">${ic('search')} ${esc(x)}</button>`).join('')}</div>`;out.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{$('#sq').value=b.dataset.sug;run()});return}
     const r=parseRef(q);let pre='';if(r&&/\d/.test(q))pre=`<a class="cont" href="#read-${r.b}-${r.c||1}${r.v1?'-'+r.v1:''}" style="margin-bottom:14px"><span class="tile">${ic('book')}</span><span class="grow"><span class="k">Go to</span><span class="t">${esc(refStr(r.b,r.c||1,r.v1,r.v2))}</span><span class="s">${esc(WK[BK[r.b].work].name)}</span></span><span class="go" aria-hidden="true">${ic('next')}</span></a>`;
     const terms=q.toLowerCase().replace(/[^a-z0-9'’ ]/g,' ').split(/\s+/).filter(t=>t.length>1&&!/^\d+$/.test(t));if(!terms.length){out.innerHTML=pre;return}
     const bs=C.books.filter(b=>W==='all'||b.work===W);out.innerHTML=pre+`<p class="small muted" id="sp">Loading books… 0 of ${bs.length}</p>`;let i=0;for(const b of bs){await getBook(b.id);i++;const sp=$('#sp');if(sp)sp.textContent=`Loading books… ${i} of ${bs.length}`}
     const hits=[];const re=terms.map(t=>new RegExp('\\b'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'));
     for(const b of bs){const bk=BOOK[b.id];bk.v.forEach((vs,ci)=>vs.forEach((t,vi)=>{if(re.every(x=>x.test(t)))hits.push([b.id,ci+1,vi+1,t])}))}
     const mark=t=>{let h=esc(t);terms.forEach(x=>{h=h.replace(new RegExp('\\b('+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>')});return h};
     out.innerHTML=pre+`<p class="small muted" style="margin:0 0 10px">${hits.length.toLocaleString()} verses${hits.length>200?' · showing the first 200':''}</p>${hits.length?`<ul class="list">${hits.slice(0,200).map(([b,c,v,t])=>`<li><a class="sres" href="#read-${b}-${c}-${v}"><span class="t">${esc(refStr(b,c,v))}</span><span class="x">${mark(t)}</span></a></li>`).join('')}</ul>`:`<div class="empty">${mascot('search','Liahona searching with a magnifying glass')}<p>No verses contain all of those words. Try fewer or different words.</p></div>`}`};
     $('#sf').onsubmit=e=>{e.preventDefault();run()};document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{W=b.dataset.w;document.querySelectorAll('[data-w]').forEach(x=>x.setAttribute('aria-pressed',x===b));run()});run()}}};

/* ---------- games ---------- */
const STOP=new Set('which their there these those shall unto with have from that this were they them then when what will thee thou thine your mine also before after behold great things people pass came'.split(' '));
const rnd=n=>Math.floor(Math.random()*n);const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
VIEWS.games=async()=>({title:'Games',html:`<section class="hero navy">${cornerArt('games')}<h2>Practice & Learn</h2><p>Strengthen what you know from the verses most often taught.</p></section>
  ${kpis([[S.quiz.rounds,'rounds played'],[(S.quiz.total?Math.round(S.quiz.correct/S.quiz.total*100):0)+'%','correct'],[S.quiz.correct,'right answers']])}
  <div class="stack">
   <a class="fcard gcard" href="#game-cloze"><span class="tile">${ic('file')}</span><span class="grow"><span class="t">Finish the Verse</span><span class="s">Choose the missing word</span></span>${ic('next')}</a>
   <a class="fcard gcard" href="#game-book"><span class="tile">${ic('book')}</span><span class="grow"><span class="t">Which Book?</span><span class="s">Name the book a verse comes from</span></span>${ic('next')}</a>
   <a class="fcard gcard" href="#game-ref"><span class="tile">${ic('link')}</span><span class="grow"><span class="t">Reference Match</span><span class="s">Match a verse to its reference</span></span>${ic('next')}</a>
   <a class="fcard gcard" href="#game-trivia"><span class="tile">${ic('star')}</span><span class="grow"><span class="t">Scripture Trivia</span><span class="s">People and events from the Bible and Book of Mormon</span></span>${ic('next')}</a>
   <a class="fcard gcard" href="#game-tf"><span class="tile">${ic('flag')}</span><span class="grow"><span class="t">Church History: True or False</span><span class="s">Dates and events of the Restoration</span></span>${ic('next')}</a>
  </div>
  <div style="margin-top:16px">${factCard(pickDay(LIBX.facts))}</div>
  <div class="row" style="margin-top:18px;align-items:center">${mascot('thinking')}<div class="bubble grow">Five questions a round. XP is given for up to three rounds a day.</div></div>`});
async function pickVerses(n){const pool=shuffle(L.top.slice(0,300).slice());const out=[];for(const[b,c,v]of pool){if(out.length>=n)break;const bk=await getBook(b);const t=bk.v[c-1][v-1];if(t&&t.length<420)out.push({b,c,v,t})}return out}
VIEWS.game=async kind=>{const qs=(kind==='trivia'||kind==='tf')?pickLib(kind):await pickVerses(5);let i=0,score=0;const title={cloze:'Finish the verse',book:'Which book?',ref:'Reference match',trivia:'Scripture trivia',tf:'True or false'}[kind]||'Game';
  const make=q=>{if(q.mk)return q.mk;if(kind==='cloze'){const words=q.t.match(/[A-Za-z’']{5,}/g)?.filter(w=>!STOP.has(w.toLowerCase()))||[];const w=words.sort((a,b)=>b.length-a.length)[rnd(Math.min(3,words.length))]||words[0];const others=shuffle(qs.flatMap(x=>x.t.match(/[A-Za-z]{5,}/g)||[]).filter(x=>x.toLowerCase()!==w.toLowerCase()&&!STOP.has(x.toLowerCase())));const opts=shuffle([w,...[...new Set(others)].slice(0,3)]);return{prompt:esc(q.t).replace(new RegExp('\\b'+w+'\\b'),'<span class="blank">&nbsp;</span>'),opts,ans:w,sub:refStr(q.b,q.c,q.v)}}
    if(kind==='book'){const same=C.books.filter(b=>b.work===BK[q.b].work&&b.id!==q.b);const pool=same.length>=3?same:C.books.filter(b=>b.id!==q.b);const opts=shuffle([BK[q.b].name,...shuffle(pool.slice()).slice(0,3).map(b=>b.name)]);return{prompt:esc(q.t),opts,ans:BK[q.b].name,sub:'Which book is this verse from?'}}
    const opts=shuffle([refStr(q.b,q.c,q.v),...shuffle(qs.filter(x=>x!==q)).slice(0,3).map(x=>refStr(x.b,x.c,x.v))]);return{prompt:esc(q.t),opts,ans:refStr(q.b,q.c,q.v),sub:'Which reference is this?'}};
  const res=[];
  return{title,back:true,html:`<div id="g"></div>`,after(){const g=$('#g');const step=()=>{if(i>=qs.length){S.quiz.rounds++;save();sfx('chime');act('quiz');journey('practice');const n=Object.keys(S.xpKeys).filter(k=>k.startsWith('quiz:'+today())).length;if(n<3)xp(`quiz:${today()}:${n}`,10,'Scripture quiz');
      g.innerHTML=`<div class="card result pop">${mascot(score===qs.length?'perfect-round':score>=3?'correct':'wrong')}<p class="kicker" style="margin-top:6px">Round complete</p><h2 class="h1" style="margin:4px 0">${score} of ${qs.length} correct</h2><p class="muted" style="margin:0 auto 6px;max-width:32ch">${score===qs.length?'Wonderful! Every answer right.':'Good practice. Each round helps the verses stay with you.'}</p><div class="dots" style="justify-content:center;margin:12px 0 4px">${res.map(r=>`<i class="${r?'ok':'no'}"></i>`).join('')}</div>
      ${kpis([[S.quiz.rounds,'rounds played'],[(S.quiz.total?Math.round(S.quiz.correct/S.quiz.total*100):0)+'%','all-time correct'],[(ACH.filter(([n,f])=>f()).length)+' / '+ACH.length,'achievements']])}
      <div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn" id="again">${ic('refresh')} Play again</button><a class="btn ghost" href="#games">Done</a></div></div>`;$('#again').onclick=()=>render();return}
      const Q=make(qs[i]);g.innerHTML=`<div class="qtop"><span>Question ${i+1} of ${qs.length}</span><span class="dots" aria-hidden="true">${qs.map((_,j)=>`<i class="${j<i?(res[j]?'ok':'no'):j===i?'on':''}"></i>`).join('')}</span></div><div class="qcard"><p class="kicker" style="margin-bottom:10px">${esc(Q.sub)}</p><p class="qtext">${Q.prompt}</p></div><div style="margin-top:6px">${Q.opts.map((o,j)=>`<button class="opt" data-o="${esc(o)}"><span class="lt">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div><div id="fb" role="status" class="fb"></div>`;
      g.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(g.dataset.lock)return;g.dataset.lock=1;const ok=b.dataset.o===Q.ans;res.push(ok);S.quiz.total++;if(ok){score++;S.quiz.correct++}save();b.classList.add(ok?'ok':'no');sfx(ok?'right':'wrong');if(!ok)g.querySelectorAll('.opt').forEach(x=>{if(x.dataset.o===Q.ans)x.classList.add('ok')});const q=qs[i];const fb=$('#fb');fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`${mascot(ok?'correct':'wrong','')}<span>${ok?'Correct!':'Not quite, and that’s okay.'} ${q.mk?`${kind==='tf'?`<br><span class="small">${esc(q.h)}.</span>`:''} <span class="small">${libLink(q)}</span>`:`<a href="#read-${q.b}-${q.c}-${q.v}">Read ${esc(refStr(q.b,q.c,q.v))}</a>`}</span>`;setTimeout(()=>{delete g.dataset.lock;i++;step()},(q.mk?1.8:1)*(ok?1100:2200))})};step()}}};

/* ---------- journal ---------- */
function pnotesList(){const m=S.pmeta||{};const ks=Object.keys(m).filter(k=>S.phl[k]||S.pn[k]).sort((a,b)=>m[b].at-m[a].at);if(!ks.length)return'';
  return`<details class="card pnl"><summary><b>${ic('tag')} Talk and lesson highlights · ${ks.length}</b></summary>${ks.map(k=>`<a class="pni${S.phl[k]?' hl-'+S.phl[k]:''}" href="${esc(m[k].h)}"><span class="x">${esc(m[k].x)}</span>${S.pn[k]?`<span class="n">${ic('pen')} ${esc(S.pn[k].t)}</span>`:''}<span class="l">${esc(m[k].l)}</span></a>`).join('')}</details>`}
VIEWS.journal=async()=>({title:'Journal',html:`<p class="lede" style="margin:0 0 14px">${ic('lock').replace('<svg','<svg style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"')}Private. Entries stay on this device unless you back them up.</p>${pnotesList()}${S.journal.length&&(!S.lastBackup||Date.now()-S.lastBackup>30*864e5)?`<button class="bknudge" id="bkj">${ic('download')}<span>${S.lastBackup?'Your last backup was over a month ago.':'Your journal is not backed up yet.'} <b>Save a backup file</b></span></button>`:''}
  ${S.journal.length?`${tipRow('love',`${S.journal.length} reflection${S.journal.length>1?'s':''} saved. Each one is a record of what you felt.`)}<div class="row"><div class="field grow">${ic('search')}<input type="search" id="jq" placeholder="Search entries or tags"></div><a class="btn" href="#entry-new" aria-label="New entry">${ic('plus')} New</a></div><a class="pdfbtn" href="#journalpdf">${ic('download')} Export journal as PDF</a><div id="jl" style="margin-top:4px"></div>`:`<div class="card empty">${mascot('journal-write')}<p>Your reflections will appear here. Try writing about a verse that stood out today.</p><a class="btn" href="#entry-new" style="margin-top:6px">${ic('plus')} New entry</a></div>`}`,
  after(){const bj=$('#bkj');if(bj)bj.onclick=()=>saveBackup();const l=$('#jl');if(!l)return;const draw=()=>{const q=($('#jq').value||'').toLowerCase();const es=S.journal.filter(e=>!q||(e.ti+' '+e.body+' '+e.tags.join(' ')+' '+(e.ref||'')).toLowerCase().includes(q)).sort((a,b)=>b.ut-a.ut);let last='';
    l.innerHTML=es.map(e=>{const dl=new Date(e.ut||e.ct).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});const h=dl!==last?`<p class="jdate">${esc(dl)}</p>`:'';last=dl;const rs=e.ref?refStr(...e.ref.split('.').map((x,i)=>i?+x:x)):'';
      return h+`<a class="jcard" href="#entry-${e.id}"><span class="t">${esc(e.ti||'Untitled')}</span><span class="x">${esc(e.body.slice(0,240))}</span>${rs||e.tags.length?`<span class="chips">${rs?`<span class="chip">${ic('book')} ${esc(rs)}</span>`:''}${e.tags.map(t=>`<span class="chip">#${esc(t)}</span>`).join('')}</span>`:''}</a>`}).join('')||'<p class="empty">No entries match.</p>'};$('#jq').oninput=draw;draw()}});
VIEWS.entry=async arg=>{const isNew=arg.startsWith('new');const ref=isNew?arg.slice(4):'';const e=isNew?{id:'',ti:'',body:'',tags:[],ref:ref||''}:S.journal.find(x=>x.id===arg);if(!e)throw new Error('That entry no longer exists.');
  const r=e.ref?e.ref.split('.'):null;
  return{title:isNew?'New entry':'Edit entry',back:true,html:`${isNew?tipRow('praying','Take a quiet moment first. What did you feel or learn today?'):''}<div class="row" style="margin-bottom:12px;flex-wrap:wrap">${r?`<a class="chip" href="#read-${r[0]}-${r[1]}-${r[2]}">${ic('book')} ${esc(refStr(r[0],+r[1],+r[2]))}</a>`:''}<span class="small muted">${isNew?new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}):'Last edited '+new Date(e.ut).toLocaleDateString()}</span></div>
   <div class="editor"><label class="sr" for="et">Title</label><input type="text" id="et" value="${esc(e.ti)}" placeholder="${r?'Reflection on '+esc(refStr(r[0],+r[1],+r[2])):'Title'}">
   <label class="sr" for="eb">Reflection</label><textarea id="eb" placeholder="What did you learn? How will you act on it?">${esc(e.body)}</textarea>
   <label class="lbl" for="eg">${ic('tag').replace('<svg','<svg style="width:15px;height:15px;vertical-align:-2px;margin-right:4px"')}Tags, separated by commas</label><input type="text" class="tagin" id="eg" value="${esc(e.tags.join(', '))}" placeholder="faith, prayer"></div>
   <div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn" id="esave" style="flex:1 1 200px">${ic('check')} Save entry</button>${isNew?'':`<button class="btn ghost" id="edel">${ic('trash')} Delete</button>`}</div><div id="econf" style="margin-top:10px"></div>`,
   after(){$('#esave').onclick=()=>{const body=$('#eb').value.trim();if(!body){toast('Write something first');return}const now=Date.now();const ti=$('#et').value.trim()||(r?'Reflection on '+refStr(r[0],+r[1],+r[2]):'Reflection');const tags=$('#eg').value.split(',').map(t=>t.trim().replace(/^#/,'')).filter(Boolean);
     if(isNew){const id='j'+now.toString(36);S.journal.push({id,ti,body,tags,ref:e.ref,ct:now,ut:now});act('reflect');journey('reflect');const n=Object.keys(S.xpKeys).filter(k=>k.startsWith('reflect:'+today())).length;if(!(n<3&&xp(`reflect:${today()}:${n}`,10,'Reflection')))toast('Saved')}else{Object.assign(e,{ti,body,tags,ut:now});toast('Saved')}save();location.hash='journal'};
     const d=$('#edel');if(d)d.onclick=()=>{$('#econf').innerHTML='<div class="card pale row" style="flex-wrap:wrap"><span class="small grow">Delete this entry? This cannot be undone.</span><button class="btn sm danger" id="eyes">Delete for good</button></div>';$('#eyes').onclick=()=>{S.journal=S.journal.filter(x=>x.id!==e.id);save();location.hash='journal'}}}}};

/* ---------- progress ---------- */
const booksDone=()=>C.books.filter(b=>b.ch.every((_,i)=>S.read[b.id+'.'+(i+1)])).length;
const workRead=w=>C.books.filter(b=>b.work===w).reduce((a,b)=>a+b.ch.filter((_,i)=>S.read[b.id+'.'+(i+1)]).length,0);
const workTotal=w=>C.books.filter(b=>b.work===w).reduce((a,b)=>a+b.ch.length,0);
const studyHours=()=>Math.floor(Object.values(S.days).reduce((a,d)=>a+((d&&d.sec)||0),0)/3600);
const rankBest=()=>Math.max(S.rankBest||0,rankStats().i);
const A=(n,c,i,v,g,np)=>({n,c,i,v,g:typeof g==='function'?g:()=>g,np});
const ACHX=[
 A('First reading','Reading','book',()=>chaptersRead(),1),A('10 chapters','Reading','book',()=>chaptersRead(),10),A('50 chapters','Reading','book',()=>chaptersRead(),50),A('100 chapters','Reading','book',()=>chaptersRead(),100),
 A('First book completed','Reading','trophy',booksDone,1),
 A('3-day streak','Habits','flame',()=>longest(),3),A('7-day streak','Habits','flame',()=>longest(),7),A('30-day streak','Habits','flame',()=>longest(),30),
 A('First quiz','Practice','game',()=>S.quiz.rounds,1),A('Scripture mastery: 10 rounds','Practice','target',()=>S.quiz.rounds,10),
 A('Connection explorer','Exploring','link',()=>S.opened.conn,10),A('Come, Follow Me learner','Exploring','cal',()=>Object.keys(S.lessonsDone).length,1),A('Conference listener','Exploring','mic',()=>Object.keys(S.opened.talk).length,5),
 A('First reflection','Journal and notes','pen',()=>S.journal.length,1),A('10 reflections','Journal and notes','pen',()=>S.journal.length,10),A('50 reflections','Journal and notes','pen',()=>S.journal.length,50),
 A('250 chapters','Reading','book',()=>chaptersRead(),250),A('500 chapters','Reading','book',()=>chaptersRead(),500),A('1,000 chapters','Reading','book',()=>chaptersRead(),1000),
 A('5 books completed','Reading','trophy',booksDone,5),A('20 books completed','Reading','trophy',booksDone,20),
 A('Finished the Book of Mormon','Reading','trophy',()=>workRead('bofm'),()=>workTotal('bofm')),A('Finished the New Testament','Reading','trophy',()=>workRead('nt'),()=>workTotal('nt')),
 A('Finished the Doctrine and Covenants','Reading','trophy',()=>workRead('dc-testament'),()=>workTotal('dc-testament')),A('Finished the Pearl of Great Price','Reading','trophy',()=>workRead('pgp'),()=>workTotal('pgp')),
 A('Finished the Old Testament','Reading','trophy',()=>workRead('ot'),()=>workTotal('ot')),
 A('100-day streak','Habits','flame',()=>longest(),100),A('365-day streak','Habits','flame',()=>longest(),365),
 A('First 5-minute study','Habits','clock',()=>S.quick.n||0,1),A('25 five-minute studies','Habits','clock',()=>S.quick.n||0,25),
 A('10 hours of study','Habits','clock',studyHours,10),A('50 hours of study','Habits','clock',studyHours,50),A('100 hours of study','Habits','clock',studyHours,100),
 A('Reached Lantern rank','Habits','star',rankBest,4,1),A('Reached Morning Star rank','Habits','star',rankBest,7,1),
 A('Reached Disciple level','Habits','gem',()=>level().n,5,1),A('Reached Lifelong Learner','Habits','gem',()=>level().n,8,1),
 A('50 quiz rounds','Practice','target',()=>S.quiz.rounds,50),A('100 quiz rounds','Practice','target',()=>S.quiz.rounds,100),
 A('100 reflections','Journal and notes','pen',()=>S.journal.length,100),A('10 verse notes','Journal and notes','pen',()=>Object.keys(S.notes).length+Object.keys(S.pn).length,10),
 A('25 highlights','Journal and notes','tag',()=>Object.keys(S.hl).length+Object.keys(S.phl).length+Object.keys(S.whl||{}).length,25),A('10 bookmarks','Journal and notes','bm',()=>S.bm.length,10),
 A('10 lessons studied','Exploring','cal',()=>Object.keys(S.lessonsDone).length,10),A('25 talks opened','Exploring','mic',()=>Object.keys(S.opened.talk).length,25),
 A('Footnote explorer: 25 footnotes','Exploring','list',()=>S.opened.fn||0,25),A('Word seeker: 25 words','Exploring','type',()=>S.opened.dw||0,25),A('50 connections','Exploring','link',()=>S.opened.conn,50)];
const ACH=ACHX.map(a=>[a.n,()=>a.v()>=a.g()]);
const ACH_IC=ACHX.map(a=>a.i);
const ACH_CATS=['Reading','Habits','Practice','Journal and notes','Exploring'];
VIEWS.progress=async()=>{const lv=level(),x=totalXP();const now=new Date();now.setHours(12,0,0,0);
  const start=new Date(now);start.setDate(now.getDate()-27);while(start.getDay()!==0)start.setDate(start.getDate()-1);
  const cells=[];for(const dd=new Date(start);cells.length<42&&(dd<=now||dd.getDay()!==0);dd.setDate(dd.getDate()+1)){const k=dkey(dd);const fut=dd>now;cells.push(fut?`<div class="blank0"></div>`:`<div class="${studied(k)?'on':''}${k===today()?' today':''}" title="${k}">${dd.getDate()}</div>`)}
  const wk7=[];for(let i=6;i>=0;i--){const dd=new Date(now);dd.setDate(now.getDate()-i);const k=dkey(dd);wk7.push([dd,Math.round(((S.days[k]||{}).sec||0)/60)])}const mx7=Math.max(S.goal,...wk7.map(x=>x[1]));
  const secs=Object.values(S.days).reduce((a,x)=>a+x.sec,0);const days=Object.keys(S.days).filter(studied).length;const pct=lv.to?(x-lv.from)/(lv.to-lv.from):1;
  const tile=(i,v,l)=>`<div class="stat"><div class="si">${ic(i)}<b>${v}</b></div><span>${l}</span></div>`;
  return{title:'Progress',back:true,html:`${rankCard()}${S.gam?`${tipRow('level-up',lv.to?`You are Level ${lv.n}, ${esc(lv.name)}. ${lv.to-x} XP to the next level.`:'You reached the top level. Well done!')}<div class="card lvl">${ring(pct,104,'Level progress '+Math.round(pct*100)+' percent',`<image href="img/level-${lv.n}.webp" x="15" y="15" width="74" height="74"/>`)}<div class="grow"><p class="kicker" style="margin:0">Level ${lv.n} · ${esc(lv.name)}</p><b style="font-size:24px;letter-spacing:-.02em">${x} XP</b><div class="bar" style="margin:8px 0 6px"><i style="width:${(pct*100).toFixed(0)}%"></i></div><p class="tiny muted" style="margin:0">${lv.to?`${lv.to-x} XP to Lv. ${lv.n+1} · ${LEVELS[lv.n][1]}`:'Top level reached'}. Levels mark study habits, never spiritual worth.</p></div></div><div class="card"><p class="kicker" style="margin:0">All levels</p><div class="rk-ladder lv-ladder">${LEVELS.map(([p,n],j)=>`<button type="button" data-lv="${j}" class="${j<lv.n?'on':''}${j===lv.n-1?' cur':''}" aria-label="${esc(n)} level: how to earn it">${levelBadge(j+1,36)}<small>${esc(n)}</small></button>`).join('')}</div></div>`:''}
   <div class="stats">${tile('flame',S.streakOn?streak():'–','Current streak')}${tile('trophy',longest(),'Longest streak')}${tile('clock',Math.round(secs/60),'Study minutes')}</div>
   <div class="stats">${tile('cal',days,'Study days')}${tile('book',chaptersRead(),'Chapters read')}${tile('pen',S.journal.length,'Reflections')}</div>
   <div class="sh"><h3 class="h3">Study minutes · last 7 days</h3><span class="n">Goal ${S.goal} min</span></div>
   <div class="card"><div class="chart" role="img" aria-label="Minutes studied on each of the last seven days">${wk7.map(([dd,m])=>`<div class="col${m?'':' zero'}"><em>${m||''}</em><i style="height:${Math.max(3,m/mx7*100).toFixed(0)}%"></i><span>${dd.toLocaleDateString(undefined,{weekday:'short'}).slice(0,3)}</span></div>`).join('')}</div></div>
   <div class="sh"><h3 class="h3">Study calendar</h3><span class="n">${now.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</span></div>
   <div class="card"><div class="cal">${['S','M','T','W','T','F','S'].map(d=>`<div class="wd">${d}</div>`).join('')}${cells.join('')}</div><p class="tiny muted" style="margin:12px 0 0">A day counts when you mark a chapter read, finish a quiz or lesson, write a reflection, or read for 5 minutes (scriptures, talks, lessons or the manual all count).</p></div>
   <div class="sh"><h3 class="h3">Achievements</h3><span class="n">${ACH.filter(([n,f])=>f()).length} of ${ACH.length}</span></div>
   ${ACH_CATS.map(cat=>{const its=ACHX.map((a,i)=>[a,i]).filter(([a])=>a.c===cat);const got=its.filter(([a])=>a.v()>=a.g()).length;return`<h4 class="achc">${esc(cat)} <span>${got} of ${its.length}</span></h4><div class="grid">${its.map(([a,i])=>{const v=a.v(),g=a.g(),on=v>=g;return`<div class="badge ${on?'on':'locked'}"><span class="tile${on&&i<16?' img':''}">${on?(i<16?`<img src="img/badge-${String(i+1).padStart(2,'0')}.webp" alt="">`:ic(a.i)):ic('lock')}</span><span class="grow"><b>${esc(a.n)}</b><span>${on?'Unlocked':a.np?'Locked':`${Math.min(v,g).toLocaleString()} of ${g.toLocaleString()}`}</span>${!on&&!a.np&&v>0?`<i class="achbar"><i style="width:${Math.round(v/g*100)}%"></i></i>`:''}</span>${on?`<svg class="ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P.checkc}"/></svg>`:''}</div>`}).join('')}</div>`}).join('')}
   ${S.gam&&S.xp.length?`<h3 class="h3">Recent XP</h3><ul class="list">${S.xp.slice(-10).reverse().map(t=>`<li class="li"><span class="tile">${ic('layers')}</span><span class="grow">${esc(t.k)}<span class="s" style="display:block">${new Date(t.t).toLocaleString()}</span></span><span class="n" style="color:var(--accent-ink);font-weight:700">+${t.a}</span></li>`).join('')}</ul>`:''}`}};

/* ---------- how to earn a rank or level ---------- */
function rankInfo(j){const [need,name]=RANKS[j],r=rankStats(),have=r.i>=j,isCur=r.i===j,next=RANKS[j+1];
  const perDay=need/30,mins=Math.max(1,Math.ceil(perDay-15));
  sheet(`<div class="shh"><b>${esc(name)} rank</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
  <div class="earn-top">${rankBadge(j,96)}<p class="earn-st ${have?'ok':''}">${isCur?'Your rank right now':have?'You have passed this rank':`${(need-r.pts).toLocaleString()} more points to reach it`}</p></div>
  ${j===0?`<p>Everyone starts here. Study on any day and you begin earning points toward Ember.</p>`:`<p>Reach <b>${need.toLocaleString()} points</b> in the last 30 days.</p>
  <div class="earn-box"><b>The steady way</b><span>Study about <b>${mins} minute${mins>1?'s':''} every day</b> for a month.</span></div>`}
  <h4 class="h3">How points work</h4><ul class="dl"><li><b>15 points</b> for each day you study at all.</li><li><b>1 point per minute</b> of reading, lessons, talks or the 5-minute study, up to 45 a day.</li><li>Only the <b>last 30 days</b> count, so showing up often matters more than one long session.</li></ul>
  <p class="small muted">You have ${r.pts.toLocaleString()} points from ${r.days} study day${r.days===1?'':'s'} and ${r.mins} minutes in the last 30 days.</p>`,el=>{el.querySelector('[data-close]').onclick=closeSheet})}
function levelInfo(j){const [need,name]=LEVELS[j],x=totalXP(),lv=level(),have=lv.n-1>=j,isCur=lv.n-1===j;const days=Math.ceil(Math.max(0,need-x)/35);
  sheet(`<div class="shh"><b>${esc(name)}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
  <div class="earn-top">${levelBadge(j+1,96)}<p class="earn-st ${have?'ok':''}">${isCur?'Your level right now':have?'You have reached this level':`${(need-x).toLocaleString()} more XP to reach it`}</p></div>
  <p>Level ${j+1} needs <b>${need.toLocaleString()} XP</b> in total. XP never goes down.${!have&&days?` With one chapter and your daily goal each day, that is about <b>${days} more day${days>1?'s':''}</b>.`:''}</p>
  <h4 class="h3">Ways to earn XP</h4><ul class="dl"><li><b>15 XP</b> for marking a chapter read</li><li><b>20 XP</b> for reaching your daily study goal</li><li><b>20 XP</b> for finishing all five steps of today’s study journey</li><li><b>20 XP</b> for studying a Come, Follow Me lesson</li><li><b>15 XP</b> for a 5-minute study (up to 2 a day)</li><li><b>10 XP</b> for a quiz round</li><li><b>10 XP</b> for a journal reflection (up to 3 a day)</li></ul>
  <p class="small muted">You have ${x.toLocaleString()} XP.</p>`,el=>{el.querySelector('[data-close]').onclick=closeSheet})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-rk]');if(a){rankInfo(+a.dataset.rk);return}const b=e.target.closest('[data-lv]');if(b)levelInfo(+b.dataset.lv)});

/* ---------- backup file ---------- */
const lastBackupText=()=>S.lastBackup?'Last backup '+new Date(S.lastBackup).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'No backup yet';
function backupText(){return JSON.stringify({app:'Project Liahona',kind:'backup',version:1,saved:new Date().toISOString(),data:S})}
function backupName(){const d=new Date();return`liahona-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`}
window.__fileSaved=ok=>{if(ok){S.lastBackup=Date.now();save();toast('Backup saved');if(/^#settings/.test(location.hash))render()}else toast('Backup not saved')};
function saveBackup(){const t=backupText(),n=backupName();
  if(window.LiahonaNative&&LN().saveFile){try{LN().saveFile(n,t);return}catch(e){}}
  try{const u=URL.createObjectURL(new Blob([t],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);window.__fileSaved(true)}catch(e){toast('Could not save the file here. Use “Copy backup as text” instead.')}}
window.__fileOpened=t=>{if(t==null){toast('No file chosen');return}restoreText(t)};
function openBackup(){if(window.LiahonaNative&&LN().openFile){try{LN().openFile();return}catch(e){}}
  const i=document.createElement('input');i.type='file';i.accept='.json,application/json,text/plain';i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>restoreText(String(r.result||''));r.onerror=()=>toast('That file could not be read');r.readAsText(f)};i.click()}
function restoreText(t){let o;try{o=JSON.parse(String(t).trim())}catch(e){toast('That is not a Liahona backup file');return}
  const d=o&&o.kind==='backup'&&o.data?o.data:o;
  if(!d||typeof d!=='object'||Array.isArray(d)||!['days','journal','read','xp','hl'].some(k=>k in d)){toast('That is not a Liahona backup file');return}
  const n=(x,f)=>{try{return f(x)}catch(e){return 0}};
  const jn=n(d.journal,x=>x.length),ch=n(d.read,x=>Object.keys(x).length),dy=n(d.days,x=>Object.keys(x).length),xpN=n(d.xp,x=>x.reduce((a,b)=>a+(b.a||0),0)),hl=n(d.hl,x=>Object.keys(x).length),nt=n(d.notes,x=>Object.keys(x).length);
  const when=o.saved?new Date(o.saved).toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'an earlier copy';
  sheet(`<div class="shh"><b>Restore this backup?</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
   <p class="small muted" style="margin-top:0">Saved ${esc(when)}</p>
   <div class="kpis bkk">${[[jn,'journal entries'],[ch,'chapters read'],[dy,'study days'],[xpN,'XP'],[hl,'highlights'],[nt,'verse notes']].map(([a,b])=>`<div class="kpi"><b>${(+a||0).toLocaleString()}</b><span>${b}</span></div>`).join('')}</div>
   <p>This <b>replaces</b> everything on this device now (${S.journal.length} journal entr${S.journal.length===1?'y':'ies'}, ${Object.keys(S.read).length} chapters read). A copy of your current data is kept, so you can undo right after.</p>
   <button class="btn block" id="rsy">${ic('upload')} Replace with this backup</button><button class="btn block soft" style="margin-top:8px" data-x2>Cancel</button>`,el=>{el.querySelector('[data-close]').onclick=closeSheet;el.querySelector('[data-x2]').onclick=closeSheet;
   el.querySelector('#rsy').onclick=()=>{try{localStorage.setItem('liahona.v1.before-restore',JSON.stringify(S))}catch(e){}
     S=Object.assign({},DEF,d,{lastBackup:Date.now()});save();closeSheet();try{syncReminder();syncWidget();syncLock();reportStudy()}catch(e){}
     render();undoToast()}})}
function undoToast(){toast('Backup restored');const prev=localStorage.getItem('liahona.v1.before-restore');if(!prev)return;setTimeout(()=>{const t=document.querySelector('.toast');if(!t)return;const b=document.createElement('button');b.className='tundo';b.textContent='Undo';b.onclick=()=>{try{S=Object.assign({},DEF,JSON.parse(prev));save();render();toast('Restore undone')}catch(e){}};t.appendChild(b);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),8000)},30)}

/* ---------- sound effects (made in code, no audio files) ---------- */
let AC=null;
function sfxCtx(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{AC=new C()}catch(e){return null}}if(AC.state==='suspended')AC.resume().catch(()=>{});return AC}
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{if(S.sfx)sfxCtx()},{once:true,passive:true}));
function tone(ctx,f,t,d,{type='sine',g=.18,bend=0}={}){const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(bend)o.frequency.exponentialRampToValueAtTime(f*bend,t+d);v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+d+.02);
  if(type==='sine'){const o2=ctx.createOscillator(),v2=ctx.createGain();o2.frequency.setValueAtTime(f*2,t);v2.gain.setValueAtTime(0.0001,t);v2.gain.exponentialRampToValueAtTime(g*.18,t+.01);v2.gain.exponentialRampToValueAtTime(0.0001,t+d*.6);o2.connect(v2).connect(ctx.destination);o2.start(t);o2.stop(t+d)}}
const SFX={
  right:[[659.25,0,.13],[987.77,.09,.28]],
  wrong:[[311.13,0,.16,{type:'triangle',g:.12}],[233.08,.11,.26,{type:'triangle',g:.12}]],
  pop:[[880,0,.12,{bend:.6,g:.16}],[1318.5,.05,.16,{g:.07}]],
  chime:[[1046.5,0,.5,{g:.12}],[1318.5,.08,.5,{g:.11}],[1568,.16,.7,{g:.1}]],
  streak:[[783.99,0,.18],[1046.5,.09,.18],[1318.5,.18,.2],[1568,.27,.24],[2093,.38,.6,{g:.12}]],
  levelup:[[523.25,0,.16],[659.25,.1,.16],[783.99,.2,.16],[1046.5,.3,.7,{g:.14}],[1318.5,.3,.7,{g:.09}],[1568,.3,.8,{g:.08}]],
  roll:[[1174.66,0,.06,{g:.06}]]};
function sfx(name){if(!S.sfx)return;const ctx=sfxCtx();if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime+.01;(SFX[name]||[]).forEach(([f,dt,d,o])=>tone(ctx,f,t+dt,d,o||{}))}

/* ---------- opening streak screen ---------- */
function showOpening(){
  const h0=location.hash.replace('#','');if(h0&&h0!=='home')return;
  if(!S.gam||!S.streakOn||S.openStreak===false||!Object.keys(S.days).length)return;
  if(S.openSeen===today())return;S.openSeen=today();save(); // once a day: only the first open of each day
  const st=streak(),done=studied(today()),h=new Date().getHours(),lost=st===0;
  const graced=S.graceNote===today()&&!done;
  const [pose,msg]=done?[['champion','hooray','fist-pump','jump-big'][dayN()%4],st>1?'You already studied today. Your streak is safe!':'Day one done. Come back tomorrow for day two!']
   :graced?[MOOD.grace,'A grace day kept your streak safe. Study today to keep it going.']
   :lost?['missed','Every day is a fresh start. Begin a new streak today.']
   :h>=21?['sleepy',`Study a few minutes tonight to make it ${st+1} days.`]
   :h>=17?['please',`Your streak needs you today. Make it ${st+1} days!`]
   :h<12?['sunny',`Good morning! Study today to make it ${st+1} days.`]:['wonder',`Study today to make it ${st+1} days.`];
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d});
  const r=rankStats();const animOK=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const o=document.createElement('div');o.className='opening'+(done?' done':'')+(lost?' lost':'');o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',`${st} day streak`);
  o.innerHTML=`<div class="op-in">
   <img class="op-m" src="img/mascot-${pose}.webp" alt="">
   <div class="op-nw">${!lost&&MILES.includes(st)&&done?'<div class="op-burst" aria-hidden="true"><i></i>'+[...Array(12)].map((_,k)=>`<b style="--a:${k*30}deg"></b>`).join('')+'</div>':''}<div class="op-n">${ic('flame')}<span class="op-roll" id="opn"><span>${done&&st>0?st-1:0}</span></span></div></div>
   <p class="op-l">day streak</p>
   <div class="op-week">${days.map(d=>{const k=dkey(d),on=studied(k),g=!on&&S.graceDays[k],isT=k===today();return`<span class="${on&&!(isT&&animOK)?'on':g?'g':''}${isT?' t':''}"><i>${on&&!(isT&&animOK)?ic('check'):g?ic('shield'):''}</i><small>${'SMTWTFS'[d.getDay()]}</small></span>`}).join('')}</div>
   <p class="op-msg">${esc(msg)}</p>
   <p class="op-rank">${rankBadge(r.i,26)}<span><b>${esc(r.name)}</b> rank · ${S.grace} grace day${S.grace===1?'':'s'}</span></p>
   ${done?`<button class="btn block op-go" id="opc">Continue</button>`:`<a class="btn block op-go" id="opq" href="#quick">${ic('play')} Start 5-minute study</a><button class="op-skip" id="opc">Not now</button>`}</div>`;
  document.body.appendChild(o);document.body.style.overflow='hidden';try{window.LiahonaNative&&window.LiahonaNative.setBars&&window.LiahonaNative.setBars(lost?'#3B4658':'#1B417B',lost?'#1A202C':'#0A1E42',false)}catch(e){}
  const close=()=>{o.classList.add('out');document.body.style.overflow='';applyTheme();setTimeout(()=>o.remove(),260);document.removeEventListener('keydown',esc_)};
  const esc_=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc_);
  o.querySelector('#opc').onclick=close;const q=o.querySelector('#opq');if(q)q.onclick=()=>close();
  o.addEventListener('click',e=>{if(e.target===o)close()});
  setTimeout(()=>o.querySelector('#opc,#opq')?.focus({preventScroll:true}),50);
  const box=o.querySelector('#opn'),fl=o.querySelector('.op-n svg');
  const setN=n=>{box.innerHTML=`<span>${n}</span>`};
  if(!animOK){setN(st);return}
  if(!lost)fl&&fl.classList.add('flick');
  if(done&&st>0){
    setTimeout(()=>{const t=o.querySelector('.op-week .t');if(t){t.classList.add('on','fillin');t.querySelector('i').innerHTML=ic('check')}sfx('pop')},550);
    setTimeout(()=>{box.innerHTML=`<span class="up-out">${st-1}</span><span class="up-in">${st}</span>`;o.querySelector('.op-n').classList.add('grow');const bu=o.querySelector('.op-burst');if(bu)bu.classList.add('go');sfx(bu?'levelup':'streak');setTimeout(()=>setN(st),600)},950)}
  else if(st>0){const t0=performance.now(),dur=Math.min(900,250+st*40);let last=-1;const step=now=>{const k=Math.min(1,(now-t0)/dur),v=Math.round(st*(1-Math.pow(1-k,3)));if(v!==last){setN(v);last=v}if(k<1)requestAnimationFrame(step);else o.querySelector('.op-n').classList.add('grow')};setTimeout(()=>requestAnimationFrame(step),300)}
  else setN(0)}


/* ---------- journal PDF ---------- */
VIEWS.journalpdf=async rng=>{rng=rng||'all';const now=Date.now(),cut={all:0,year:new Date(new Date().getFullYear(),0,1).getTime(),month:now-30*864e5}[rng]||0;
  const es=S.journal.filter(e=>(e.ct||e.ut)>=cut).sort((a,b)=>(a.ct||a.ut)-(b.ct||b.ut));
  const refs=[...new Set(es.filter(e=>e.ref).map(e=>e.ref.split('.')[0]))].filter(b=>BK[b]);await Promise.all(refs.map(b=>getBook(b).catch(()=>null)));
  const vtext=r=>{const [b,c,v]=r.split('.');const bk=BOOK[b];return bk&&v?(bk.v[+c-1]||[])[+v-1]||'':''};
  const fd=t=>new Date(t).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
  const nm=(S.name||'').trim();
  return{title:'Export journal',back:true,html:`<div class="noprint"><div class="seg" role="group" aria-label="Which entries">${[['all','All'],['year','This year'],['month','Last 30 days']].map(([k,l])=>`<button data-rng="${k}" aria-pressed="${rng===k}">${l}</button>`).join('')}</div>
   <button class="btn block" id="pdfgo" style="margin:14px 0 6px" ${es.length?'':'disabled'}>${ic('download')} Save as PDF</button><p class="tiny muted" style="margin:0 0 16px">${window.LiahonaNative&&window.LiahonaNative.printPage?'Your phone’s print screen opens. Choose “Save as PDF” as the printer.':'Your browser’s print window opens. Choose “Save as PDF”.'} Preview below.</p></div>
   <article class="jpdf"><header class="jp-cover"><img src="img/logo.webp" alt=""><h1>${nm?`${esc(nm)}’s `:'My '}Scripture Journal</h1><p>${es.length} entr${es.length===1?'y':'ies'}${es.length?` · ${esc(fd(es[0].ct||es[0].ut))} to ${esc(fd(es[es.length-1].ct||es[es.length-1].ut))}`:''}</p></header>
   ${es.length?es.map(e=>{const rs=e.ref?refStr(...e.ref.split('.').map((x,i)=>i?+x:x)):'';const vt=e.ref?vtext(e.ref):'';return`<section class="jp-e"><p class="jp-d">${esc(fd(e.ct||e.ut))}</p><h2>${esc(e.ti||'Untitled')}</h2>${rs?`<blockquote><p>${vt?`“${esc(vt)}”`:''}</p><cite>${esc(rs)}</cite></blockquote>`:''}${e.body.split(/\n{2,}/).map(pp=>`<p>${esc(pp).replace(/\n/g,'<br>')}</p>`).join('')}${e.tags.length?`<p class="jp-t">${e.tags.map(t=>'#'+esc(t)).join('  ')}</p>`:''}</section>`}).join(''):'<p class="empty">No entries in this range.</p>'}
   <footer class="jp-f">Made with Project Liahona</footer></article>`,
  after(){document.querySelectorAll('[data-rng]').forEach(x=>x.onclick=()=>{location.hash='journalpdf-'+x.dataset.rng});const b=$('#pdfgo');if(b)b.onclick=()=>{const t=(nm?nm+' ':'')+'Scripture Journal';try{if(window.LiahonaNative&&window.LiahonaNative.printPage){window.LiahonaNative.printPage(t);return}}catch(e){}window.print()}}}};

/* ---------- app lock (Android) ---------- */
const LN=()=>window.LiahonaNative||{};
function syncLock(){if(NATIVE&&LN().setLock)try{LN().setLock(!!S.lock.on,S.lock.min,JSON.stringify(S.lock.apps))}catch(e){}}
function reportStudy(){if(NATIVE&&LN().setStudySec)try{LN().setStudySec(today(),day().sec|0)}catch(e){}}
const lockReady=()=>{try{return !!(LN().lockReady&&LN().lockReady())}catch(e){return false}};
let APPS=null;const getApps=()=>{if(!APPS){try{APPS=JSON.parse(LN().getApps()||'[]')}catch(e){APPS=[]}}return APPS};
const lockLeft=()=>Math.max(0,S.lock.min*60-(day().sec|0));
function lockSettings(){const n=S.lock.apps.length;return`<h3 class="h3">App lock</h3><div class="set">
  <div class="it"><span class="tile">${ic('lock')}</span><span class="grow"><span class="t">Study first, then scroll</span><span class="s">Apps you choose stay locked each day until you study for ${S.lock.min} minutes.</span></span>${sw('lkon',S.lock.on,'App lock')}</div>
  ${S.lock.on?`<div class="it col"><div class="row"><span class="tile">${ic('clock')}</span><span class="grow"><span class="t">Study time needed</span><span class="s">Counts reading, lessons, talks and the 5-minute study</span></span></div><div class="seg" role="group" aria-label="Minutes">${[5,10,15,20].map(m=>`<button data-lkm="${m}" aria-pressed="${S.lock.min===m}">${m} min</button>`).join('')}</div></div>
  <a class="it" href="#lockapps"><span class="tile">${ic('grid')}</span><span class="grow"><span class="t">Apps to lock</span><span class="s">${n?`${n} app${n>1?'s':''} chosen`:'None chosen yet'}</span></span>${ic('next')}</a>
  ${lockReady()?'':`<div class="it"><span class="tile">${ic('info')}</span><span class="grow"><span class="t">One more step</span><span class="s">Switch on “Liahona” in Android’s Accessibility settings so the lock can work.</span></span><button class="chip pri" id="lkset">Open</button></div>`}`:''}</div>`}
function lockDisclose(after){sheet(`<div class="shh"><b>Before you turn on app lock</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>
  <p>To lock the apps you choose, Liahona uses Android’s Accessibility service.</p>
  <ul class="dl"><li>It only notices <b>which app</b> you open, so it can show your study screen first.</li><li>It does <b>not</b> read your screen, your messages, what you type, or anything inside other apps.</li><li>Nothing is collected or sent anywhere. It all stays on your phone.</li><li>You can turn it off any time here or in Android settings.</li></ul>
  <p class="small muted">On the next screen, find “Liahona” under Accessibility, open it and switch it on.</p>
  <button class="btn block" id="lkok">I agree, open settings</button><button class="btn block soft" style="margin-top:8px" data-x2>Not now</button>`,el=>{el.querySelector('[data-close]').onclick=closeSheet;el.querySelector('[data-x2]').onclick=closeSheet;el.querySelector('#lkok').onclick=()=>{S.lockAgreed=true;save();closeSheet();after&&after();try{LN().openLockSettings()}catch(e){}}})}
function lockAfter(){const t=$('#lkon');if(!t)return;
  t.onchange=e=>{S.lock.on=e.target.checked;save();syncLock();reportStudy();if(S.lock.on&&!lockReady())lockDisclose();render()};
  document.querySelectorAll('[data-lkm]').forEach(b=>b.onclick=()=>{S.lock.min=+b.dataset.lkm;save();syncLock();render()});
  const o=$('#lkset');if(o)o.onclick=()=>lockDisclose()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&/^#(settings|lock)/.test(location.hash)&&NATIVE)render()});
VIEWS.lockapps=async()=>{const apps=getApps();const on=new Set(S.lock.apps);
  return{title:'Apps to lock',back:true,html:`<p class="small muted" style="margin:4px 0 14px">Pick the apps that distract you most. They open normally once you have studied for ${S.lock.min} minutes today. Phone and Settings are never locked.</p>
  ${apps.length?`<div class="set">${apps.map(a=>`<label class="it lkapp"><img src="${esc(a.icon)}" alt="" width="36" height="36"><span class="grow"><span class="t">${esc(a.name)}</span></span><input type="checkbox" data-pkg="${esc(a.pkg)}" ${on.has(a.pkg)?'checked':''} aria-label="Lock ${esc(a.name)}"></label>`).join('')}</div>`:`<div class="empty"><p>App lock works in the Android app.</p></div>`}`,
  after(){document.querySelectorAll('[data-pkg]').forEach(c=>c.onchange=()=>{const k=c.dataset.pkg;S.lock.apps=c.checked?[...new Set([...S.lock.apps,k])]:S.lock.apps.filter(x=>x!==k);save();syncLock()})}}};
VIEWS.lock=async pkg=>{const a=getApps().find(x=>x.pkg===pkg);const name=a?a.name:'this app';if(pkg)S.lockPending=pkg;save();
  const need=S.lock.min*60,left=lockLeft(),pct=Math.min(1,(need-left)/need),done=left===0;
  return{title:'App lock',html:`<section class="card lockc">${a?`<img class="lkicon" src="${esc(a.icon)}" alt="" width="56" height="56">`:''}
   ${done?`<h2>You can open ${esc(name)} now</h2><p class="muted">You studied ${S.lock.min} minutes today. Enjoy, and come back tomorrow.</p>${a?`<button class="btn block" id="lkopen">Open ${esc(name)}</button>`:''}`
   :`<h2>Study first, then ${esc(name)}</h2><p class="muted">${Math.ceil(left/60)} more minute${Math.ceil(left/60)===1?'':'s'} of scripture study today unlocks your apps.</p>
   <div class="lkring">${ring(pct,132,'Study progress',`<text x="66" y="72" text-anchor="middle" font-size="24" font-weight="750" fill="currentColor">${Math.floor((need-left)/60)}:${String((need-left)%60).padStart(2,'0')}</text>`)}</div>
   <a class="btn block" href="#quick">${ic('play')} Start 5-minute study</a>${S.last?`<a class="btn block soft" style="margin-top:8px" href="#read-${S.last.b}-${S.last.c}">${ic('book')} Keep reading ${esc(refStr(S.last.b,S.last.c))}</a>`:''}`}
   </section><p class="tiny muted" style="text-align:center;margin-top:14px">You chose to lock this app. Change it in Settings, App lock.</p>`,
  after(){const b=$('#lkopen');if(b)b.onclick=()=>{S.lockPending='';save();try{LN().openApp(pkg)}catch(e){}}}}};

/* ---------- settings, audit, sources ---------- */
const sw=(id,on,label)=>`<label class="switch"><input type="checkbox" id="${id}" ${on?'checked':''} aria-label="${esc(label)}"><i></i></label>`;
VIEWS.settings=async()=>({title:'Settings',back:true,html:`${tipRow('sitting-rest','Make Liahona comfortable for you. Changes save right away.')}
  <h3 class="h3" style="margin-top:6px">Profile</h3><div class="set"><div class="it"><span class="tile">${ic('user')}</span><span class="grow"><label class="t" for="nm">Your name</label><span class="s">Used for the greeting on Home</span><input type="text" id="nm" value="${esc(S.name||'')}" placeholder="First name" maxlength="40" autocomplete="given-name" style="margin-top:8px;min-height:44px"></span></div></div>
  <h3 class="h3">Appearance</h3><div class="set"><div class="it col"><div class="row"><span class="tile">${ic('sun')}</span><span class="grow"><span class="t">Theme</span><span class="s">Dark mode is tuned for nighttime reading</span></span></div><div class="seg" role="group" aria-label="Theme">${[['system','Match device'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button data-th="${k}" aria-pressed="${S.theme===k}">${l}</button>`).join('')}</div></div>
   <div class="it col"><div class="row"><span class="tile">${ic('type')}</span><span class="grow"><label class="t" for="fs">Scripture text size</label><span class="s" id="fsv">${S.fs}px</span></span></div><input type="range" id="fs" min="14" max="28" value="${S.fs}"><p class="preview">And it came to pass that I, Nephi, said unto my father…</p></div>
   <div class="it"><span class="tile">${ic('list')}</span><span class="grow"><span class="t">Footnotes</span><span class="s">Show footnoted words in blue. Tap one for cross-references</span></span>${sw('fnOn',S.fnOn,'Show footnotes')}</div>
   <div class="it"><span class="tile">${ic('type')}</span><span class="grow"><span class="t">Word help</span><span class="s">Underline old or hard words. Tap one for its meaning</span></span>${sw('dictOn',S.dictOn,'Word help')}</div></div>
  <h3 class="h3">Study habits</h3><div class="set">
   <div class="it"><span class="tile">${ic('layers')}</span><span class="grow"><span class="t">XP, levels and rewards</span><span class="s">Show points for reading and practice</span></span>${sw('gam',S.gam,'Show XP, levels and rewards')}</div>
   <div class="it"><span class="tile">${ic('flame')}</span><span class="grow"><span class="t">Streaks</span><span class="s">Count days studied in a row</span></span>${sw('stk',S.streakOn,'Show streaks')}</div>
   <div class="it"><span class="tile">${ic('play')}</span><span class="grow"><span class="t">Streak screen when opening</span><span class="s">Greets you with your streak the first time you open the app each day</span></span>${sw('opst',S.openStreak,'Streak screen when opening')}</div>
   <div class="it"><span class="tile">${ic('mic')}</span><span class="grow"><span class="t">Sound effects</span><span class="s">Soft sounds for right answers, finished chapters and milestones</span></span>${sw('sfx',S.sfx,'Sound effects')}</div>
   <div class="it"><span class="tile">${ic('target')}</span><span class="grow"><label class="t" for="goal">Daily goal</label><span class="s">Minutes of study. Reading time counts on its own.</span></span><select id="goal">${[5,10,15,20,30,45,60].map(m=>`<option value="${m}" ${S.goal===m?'selected':''}>${m} minutes</option>`).join('')}</select></div></div>
  ${NATIVE&&window.LiahonaNative.setLock&&(!LN().hasLock||LN().hasLock())?lockSettings():''}<h3 class="h3">Daily reminder</h3><div class="set"><div class="it"><span class="tile">${ic('clock')}</span><span class="grow"><span class="t">Remind me to study</span><span class="s">${NATIVE?'A daily notification with the verse of the day. It skips days you already studied.':'Reminders work in the Android app.'}</span></span>${NATIVE?sw('rmd',S.remind.on,'Daily reminder'):''}</div>${NATIVE?`<div class="it"><span class="tile">${ic('cal')}</span><span class="grow"><label class="t" for="rmtime">Time</label></span><input type="time" id="rmtime" value="${tval(S.remind)}"></div>`:''}</div>
  <h3 class="h3">Your data</h3><div class="set">
   <div class="it"><span class="tile">${ic('db')}</span><span class="grow"><span class="t">Stored on this device</span><span class="s">Notes, highlights, journal and progress stay in this app. Save a backup file so you never lose them.</span></span></div>
   <button class="it li" id="bkf"><span class="tile">${ic('download')}</span><span class="grow"><span class="t">Save backup file</span><span class="s">${esc(lastBackupText())}. Saves your journal, notes, highlights, streak, XP and progress.</span></span>${ic('next')}</button>
   <button class="it li" id="rkf"><span class="tile">${ic('upload')}</span><span class="grow"><span class="t">Restore from file</span><span class="s">Pick a Liahona backup file. You can check it before anything changes.</span></span>${ic('next')}</button>
   <button class="it li" id="exp"><span class="tile">${ic('copy')}</span><span class="grow"><span class="t">Copy backup as text</span><span class="s">For pasting into a note or email</span></span>${ic('next')}</button>
   <button class="it li" id="imp"><span class="tile">${ic('file')}</span><span class="grow"><span class="t">Paste a text backup</span><span class="s">Restore a backup you copied before</span></span>${ic('next')}</button>
   <button class="it li" id="del"><span class="tile" style="color:var(--danger)">${ic('trash')}</span><span class="grow"><span class="t" style="color:var(--danger)">Delete all my data</span><span class="s">Removes everything from this device</span></span>${ic('next')}</button></div><div id="dz"></div>
  <h3 class="h3">About</h3><div class="set"><a class="it" href="#audit"><span class="tile">${ic('audit')}</span><span class="grow"><span class="t">Coverage audit</span><span class="s">Books, chapters and verses checked</span></span>${ic('next')}</a><a class="it" href="#sources"><span class="tile">${ic('shield')}</span><span class="grow"><span class="t">Sources and rights</span><span class="s">Where each part of the library comes from</span></span>${ic('next')}</a></div>
  <p class="tiny muted" style="text-align:center;margin-top:18px">Project Liahona · library built ${esc(L.built)}</p>`,
  after(){document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{S.theme=b.dataset.th;save();render()});lockAfter();$('#fnOn').onchange=e=>{S.fnOn=e.target.checked;save()};$('#dictOn').onchange=e=>{S.dictOn=e.target.checked;save()};$('#fs').oninput=e=>{S.fs=+e.target.value;$('#fsv').textContent=S.fs+'px';applyTheme();save()};$('#gam').onchange=e=>{S.gam=e.target.checked;save()};$('#stk').onchange=e=>{S.streakOn=e.target.checked;save()};$('#opst').onchange=e=>{S.openStreak=e.target.checked;save()};$('#sfx').onchange=e=>{S.sfx=e.target.checked;save();if(S.sfx)sfx('right')};if($('#rmd')){$('#rmd').onchange=e=>setRemind(e.target.checked,S.remind.h,S.remind.m);$('#rmtime').onchange=e=>{const [h,m]=(e.target.value||'20:00').split(':').map(Number);setRemind(S.remind.on,h,m)}}$('#goal').onchange=e=>{S.goal=+e.target.value;save()};
   $('#nm').onchange=e=>{S.name=e.target.value.trim().slice(0,40);save();toast(S.name?'Name saved':'Name removed')};
   $('#bkf').onclick=()=>saveBackup();$('#rkf').onclick=()=>openBackup();$('#exp').onclick=()=>{const t=backupText();S.lastBackup=Date.now();save();$('#dz').innerHTML=`<div class="card" style="margin-top:10px"><p class="small muted" style="margin-top:0">Your backup. Keep it somewhere safe.</p><textarea readonly style="min-height:120px;font-size:13px">${esc(t)}</textarea></div>`;navigator.clipboard?.writeText(t).then(()=>toast('Backup copied'),()=>toast('Select the text above and copy it'))};
   $('#imp').onclick=()=>{$('#dz').innerHTML=`<div class="card" style="margin-top:10px"><textarea id="it" style="min-height:120px" placeholder="Paste a backup here"></textarea><button class="btn sm" id="ido" style="margin-top:10px">${ic('upload')} Restore</button></div>`;$('#ido').onclick=()=>restoreText($('#it').value)};
   $('#del').onclick=()=>{$('#dz').innerHTML=`<div class="card" style="margin-top:10px"><p class="small" style="margin-top:0">This removes notes, highlights, journal entries and progress from this device.</p><button class="btn sm danger" id="dyes">${ic('trash')} Delete everything</button></div>`;$('#dyes').onclick=()=>{S=Object.assign({},DEF,{days:{},journal:[],xp:[],xpKeys:{},hl:{},notes:{},bm:[],read:{},recent:[],journey:{},opened:{talk:{},lesson:{},conn:0},ai:{},study:{mode:'deep',kc:{},chal:{},gen:{}},lessonsDone:{},quiz:{rounds:0,correct:0,total:0}});save();toast('All data deleted');location.hash='home'}}}});
VIEWS.audit=async()=>({title:'Coverage audit',back:true,html:`<p class="small muted">Counts of books, chapters and verses in this library compared with the expected totals for the English edition. The last column checks each verse against the copies you saved in the project.</p>
  <div class="card scroll" style="padding:8px 14px"><table class="audit"><thead><tr><th>Work</th><th>Books</th><th>Chapters</th><th>Verses</th><th><span class="sr">Status</span></th></tr></thead><tbody>${L.audit.map(a=>`<tr><td>${esc(a.name)}</td><td>${a.books}/${a.expected.books}</td><td>${a.chapters}/${a.expected.chapters}</td><td>${a.verses.toLocaleString()}/${a.expected.verses.toLocaleString()}</td><td class="${a.complete?'ok-t':''}">${a.complete?`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Complete"><path d="${P.checkc}"/></svg>`:'Partial'}</td></tr>`).join('')}</tbody></table></div>
  <h3 class="h3">Checked against your saved copies</h3><ul class="list">${L.audit.map(a=>`<li class="li"><span class="grow"><span class="t">${esc(a.name)}</span><span class="s" style="display:block">${a.matched.toLocaleString()} of ${a.verses.toLocaleString()} verses found word for word${a.sample_unmatched.length?' · differences at '+esc(a.sample_unmatched.join(', ')):''}</span></span></li>`).join('')}</ul>
  <p class="tiny muted">Verses not found word for word usually differ only in line breaks or page headers in the saved PDF text. Official Declarations 1 and 2 have no verse numbers and are linked, not stored. Last checked ${esc(L.built)}.</p>`});
VIEWS.sources=async()=>({title:'Sources and rights',back:true,html:`<div class="card pale"><p style="margin:0"><b>This is a personal study build.</b> Scripture text, chapter summaries and conference and manual metadata are © Intellectual Reserve, Inc. Confirm the Church’s permissions before sharing or publishing the app.</p></div>
  <ul class="list" style="margin-top:12px">
  <li class="li"><span class="grow"><span class="t">Scripture text</span><span class="s" style="display:block">2013 English edition of the standard works, from the open scriptures-json dataset, checked verse by verse against your saved copies.</span></span><span class="tag off">Official text</span></li>
  <li class="li"><span class="grow"><span class="t">Chapter summaries</span><span class="s" style="display:block">Book of Mormon and Doctrine and Covenants headings from your saved copies.</span></span><span class="tag off">Official</span></li>
  <li class="li"><span class="grow"><span class="t">General Conference</span><span class="s" style="display:block">${L.conf.length} conferences, ${L.stats.talks.toLocaleString()} talks. Title, speaker, session, Gospel Library link and the scripture references each talk links to. No talk text is stored.</span></span><span class="tag gc">Metadata</span></li>
  <li class="li"><span class="grow"><span class="t">Come, Follow Me</span><span class="s" style="display:block">${L.cfm.length} manuals, ${L.stats.lessons.toLocaleString()} pages. Lesson titles, dates and the scripture references named in the text you saved. Lesson text stays in Gospel Library.</span></span><span class="tag cfm">Metadata</span></li>
  <li class="li"><span class="grow"><span class="t">Connections</span><span class="s" style="display:block">Verses that two or more talks or lessons cite together. These are teaching connections, not official footnotes.</span></span><span class="tag off">Derived</span></li>
  <li class="li"><span class="grow"><span class="t">Study explanations</span><span class="s" style="display:block">Chapter study notes based on the scripture text, labelled as a study aid and never presented as Church doctrine.</span></span><span class="tag ai">Notes</span></li></ul>
  <h3 class="h3">Official sources</h3><div class="chips" style="margin-bottom:8px"><a class="chip" href="https://www.churchofjesuschrist.org/study/scriptures?lang=eng">Scriptures ${ic('ext')}</a><a class="chip" href="https://www.churchofjesuschrist.org/study/general-conference?lang=eng">General Conference ${ic('ext')}</a><a class="chip" href="https://www.churchofjesuschrist.org/study/come-follow-me?lang=eng">Come, Follow Me ${ic('ext')}</a></div>`});

/* ---------- study timer ---------- */
let lastAct=Date.now();['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,()=>{lastAct=Date.now()},{passive:true,capture:true}));
const AUTO_R=new Set(['read','lesson','talk','quick','manual','seml','instl','instr']);
setInterval(()=>{if(document.visibilityState!=='visible')return;const rt=(decodeURIComponent(location.hash.slice(1))||'home').split('-')[0];const auto=AUTO_R.has(rt)&&Date.now()-lastAct<120000;if(!S.timer&&!auto)return;const d=day();d.sec++;if(d.sec===READ_STREAK&&!d.acts.length){save();sfx('streak');toast('5 minutes of reading. Your streak counts for today!');if(typeof syncWidget==='function')try{syncWidget()}catch(e){}checkMilestone()}if(d.sec%5===0)save();if(NATIVE&&S.lock.on){if(d.sec%15===0||d.sec===S.lock.min*60)reportStudy();if(d.sec===S.lock.min*60&&S.lockPending)toast(`Apps unlocked for today. Well done!`)}if(d.sec===S.goal*60){sfx('chime');act('goal');xp('goal:'+today(),20,'Daily goal reached')}const t=$('#tmin');if(t)t.textContent=Math.floor(d.sec/60)+'m';const rv=$('#tring');if(rv){const c=+rv.dataset.c;rv.setAttribute('stroke-dasharray',(Math.min(1,d.sec/(S.goal*60))*c).toFixed(1)+' '+c)}},1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')save()});

applyGrace();syncReminder();syncWidget();syncLock();reportStudy();
render();showOpening();
}
