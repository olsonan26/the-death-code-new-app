/* ═══════════════════════════════════════════════════════════════════
   ABSOLUTE ENGINE — absolute-engine.js
   One core, two systems, zero dependencies. Runs in browser AND Node.

   Layer 1  Lettrology Cycle Clock  (exact port of chart-engine.js math)
   Layer 2  Sky Resolution          (approx ephemeris: JPL Keplerian mean
            elements, valid 1800–2050, sub-degree. PRODUCTION NOTE: swap
            geoLon/ascendant for the Swiss Ephemeris /api/chart service —
            every other function stays identical.)
   Layer 3  Convergence Engine      (relative-baseline scoring, ★ windows)
   Layer 4  Report Generator        (inner × outer → lesson grammar)
   Layer 5  Case Validator          (event hit-scoring + Monte Carlo null)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const ABS = (() => {

/* ── 1. LETTROLOGY CORE ─────────────────────────────────────────── */
const LV = {A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,I:9,J:1,K:2,L:3,M:4,N:5,O:6,P:7,Q:8,R:9,S:1,T:2,U:3,V:4,W:5,X:6,Y:7,Z:8};
const POWER = {11:{label:'CAUTION',color:'#22c55e'},13:{label:'ASSESS',color:'#ef4444'},16:{label:'EVALUATE',color:'#a855f7'}};
const cleanName = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(); // José→JOSE (accuracy fix)
const letterPos = c => { const o=c.charCodeAt(0); return (o>=65&&o<=90)?o-64:0; };
const reduce1 = n => { n=Math.abs(n|0); while(n>9) n=String(n).split('').reduce((a,d)=>a+ +d,0); return n===0?9:n; };
const trail = n => {
  n=Math.abs(n|0); if(n<=9) return String(n||9);
  const steps=[n]; let cur=n, master=false;
  while(cur>9){ if(cur===11||cur===22||cur===33){master=true;break;}
    cur=String(cur).split('').reduce((a,d)=>a+ +d,0); steps.push(cur); }
  if(master) steps.push(String(cur).split('').reduce((a,d)=>a+ +d,0));
  return steps.filter((v,i)=>i===0||v!==steps[i-1]).join('/');
};
const expand = w => cleanName(w).replace(/[^A-Z]/g,'').split('').map(c=>c.repeat(LV[c]||0)).join('');
function essForAge(fullName, age){
  const cyc = fullName.split(/\s+/).map(expand).filter(s=>s.length);
  if(!cyc.length||age<1) return {v:0,raw:0};
  const raw = cyc.reduce((s,c)=>s+letterPos(c[(age-1)%c.length]),0);
  return {v:reduce1(raw), raw};
}
const digitSum = n => String(Math.abs(n)).split('').reduce((a,d)=>a+ +d,0);
function headerNumbers(fullName, bd, bm, by){
  const name = cleanName(fullName);
  let vow=0, tot=0;
  for(const c of name) if(LV[c]){ tot+=LV[c]; if('AEIOU'.includes(c)) vow+=LV[c]; }
  const bfRaw = digitSum(bd)+digitSum(bm)+digitSum(by);
  const present = new Set([...name].filter(c=>LV[c]).map(c=>LV[c]));
  return {
    expression:{v:reduce1(tot),t:trail(tot)}, soulUrge:{v:reduce1(vow),t:trail(vow)},
    personality:{v:reduce1(tot-vow),t:trail(tot-vow)},
    birthForce:{v:reduce1(bfRaw),t:trail(bfRaw)},
    ultimateGoal:{v:reduce1(tot+bfRaw),t:trail(tot+bfRaw)},
    missing:[1,2,3,4,5,6,7,8,9].filter(n=>!present.has(n))
  };
}
function seasons(bd,bm,by){
  const bf = reduce1(digitSum(bd)+digitSum(bm)+digitSum(by));
  const s = 36-bf;
  return [{name:'Spring',a:0,b:s},{name:'Summer',a:s+1,b:s+9},{name:'Autumn',a:s+10,b:s+18},{name:'Winter',a:s+19,b:120}];
}
function pinnacles(bd,bm,by){
  const m=reduce1(bm), d=reduce1(bd), y=reduce1(digitSum(by));
  const p1=reduce1(m+d), p2=reduce1(d+y);
  return { pinnacles:[{v:p1,t:trail(m+d)},{v:p2,t:trail(d+y)},{v:reduce1(p1+p2),t:trail(p1+p2)},{v:reduce1(m+y),t:trail(m+y)}],
           challenges:[Math.abs(m-d),Math.abs(d-y),Math.abs(Math.abs(m-d)-Math.abs(d-y)),Math.abs(m-y)] };
}
const calcPY=(d,m,y)=>({v:reduce1(d+m+y),raw:d+m+y});
const calcPM=(py,mo)=>{const cm=reduce1(mo);return{v:reduce1(py+cm),raw:py+cm,cm};};
function monthNumerology(p, year, month){
  const age = year - p.by;
  const ess = essForAge(p.name, age);
  const py = calcPY(p.bd,p.bm,year), pm = calcPM(py.v,month);
  const pmeRaw = ess.v+pm.v, pme = reduce1(pmeRaw);
  const pmeCarry = (pmeRaw===11||pmeRaw===22||pmeRaw===33) ? pmeRaw : pme; // master retained
  const mcRaw = pmeCarry+pm.v, mcom = reduce1(mcRaw);
  const hits=[['PM',pm.raw],['PME',pmeRaw],['MCOM',mcRaw]].filter(([,r])=>POWER[r]).map(([l,r])=>({l,r,...POWER[r]}));
  if(month>=p.bm){ const lapse=py.v+essForAge(p.name,age+1).v;
    if(POWER[lapse]) hits.push({l:'LAPSE',r:lapse,...POWER[lapse]}); }
  return {age, ess:ess.v, PY:py.v, PM:pm.v, PME:pme, MCOM:mcom, hits,
          intensification: ess.v===py.v, powerYear: POWER[ess.v+py.v]?ess.v+py.v:0};
}

/* ── 2. SKY RESOLUTION (approx ephemeris) ───────────────────────── */
const EL = {
 Mercury:[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593,0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
 Venus:[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255,0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],
 Earth:[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0.0,0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0.0],
 Mars:[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891,0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
 Jupiter:[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
 Saturn:[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794],
 Uranus:[19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503,-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589],
 Neptune:[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664],
 Pluto:[39.48211675,0.24882730,17.14001206,238.92903833,224.06891629,110.30393684,-0.00031596,0.00005170,0.00004818,145.20780515,-0.04062942,-0.01183482]};
const D2R = Math.PI/180;
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
function jd(y,m,d,h=0){ if(m<=2){y--;m+=12;} const A=Math.floor(y/100), B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5+h/24; }
function helio(name,T){
  const [a0,e0,I0,L0,w0,O0,da,de,dI,dL,dw,dO]=EL[name];
  const a=a0+da*T, e=e0+de*T, I=(I0+dI*T)*D2R, L=(((L0+dL*T)%360)+360)%360*D2R,
        wb=(w0+dw*T)*D2R, O=(O0+dO*T)*D2R, w=wb-O;
  let M=(L-wb)%(2*Math.PI), E=M;
  for(let i=0;i<12;i++) E=E-(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  const xv=a*(Math.cos(E)-e), yv=a*Math.sqrt(1-e*e)*Math.sin(E);
  const cO=Math.cos(O),sO=Math.sin(O),cI=Math.cos(I),sI=Math.sin(I),cw=Math.cos(w),sw=Math.sin(w);
  return [(cw*cO-sw*sO*cI)*xv+(-sw*cO-cw*sO*cI)*yv,
          (cw*sO+sw*cO*cI)*xv+(-sw*sO+cw*cO*cI)*yv,
          sw*sI*xv+cw*sI*yv];
}
function geoLon(name, j){
  const T=(j-2451545.0)/36525.0, [ex,ey]=helio('Earth',T);
  if(name==='Sun') return ((Math.atan2(-ey,-ex)/D2R)%360+360)%360;
  if(name==='Moon'){
    const d=j-2451545.0, Lp=218.3164477+13.17639648*d, D=297.8501921+12.19074912*d,
          M=357.5291092+0.98560028*d, Mp=134.9633964+13.06499295*d, F=93.2720950+13.22935024*d;
    const lam=Lp+6.288774*Math.sin(Mp*D2R)+1.274027*Math.sin((2*D-Mp)*D2R)+0.658314*Math.sin(2*D*D2R)
             +0.213618*Math.sin(2*Mp*D2R)-0.185116*Math.sin(M*D2R)-0.114332*Math.sin(2*F*D2R);
    return ((lam%360)+360)%360;
  }
  const [px,py]=helio(name,T);
  return ((Math.atan2(py-ey,px-ex)/D2R)%360+360)%360;
}
function ascendant(jUT, lat, lonE){
  const d=jUT-2451545.0, gmst=((280.46061837+360.98564736629*d)%360+360)%360;
  const ra=((gmst+lonE)%360)*D2R, eps=23.4367*D2R, phi=lat*D2R;
  return ((Math.atan2(-Math.cos(ra), Math.sin(eps)*Math.tan(phi)+Math.cos(eps)*Math.sin(ra))/D2R)%360+360)%360;
}
const fmtLon = l => `${Math.floor(l%30)}°${String(Math.floor((l%1)*60)).padStart(2,'0')}' ${SIGNS[Math.floor(l/30)]}`;
const PLANETS=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
const SLOW=['Jupiter','Saturn','Uranus','Neptune','Pluto'];
const OOI={Sun:10,Moon:3,Mercury:3,Venus:3,Mars:4,Jupiter:6,Saturn:7.5,Uranus:3,Neptune:3,Pluto:2.75};
const WEIGHT={Sun:1,Moon:.5,Mercury:1,Venus:1,Mars:1.2,Jupiter:1.5,Saturn:2.5,Uranus:2.5,Neptune:2,Pluto:3};
const ASPECTS=[[0,'Together'],[30,'Hard Stop'],[60,'Companion'],[90,'Conflict'],[120,'Direct Effect'],[150,'Toggle'],[180,'Counterbalance']];
function natalChart(p){
  const jB = jd(p.by,p.bm,p.bd,(p.bh??12)+(p.bmin??0)/60-(p.tz??0));
  const bodies={}; PLANETS.forEach(n=>bodies[n]=geoLon(n,jB));
  let asc=null, ascSign=null;
  if(p.bh!=null && p.lat!=null){ asc=ascendant(jB,p.lat,p.lng); ascSign=Math.floor(asc/30); }
  return {jB,bodies,asc,ascSign,timed:p.bh!=null&&p.lat!=null};
}
const houseOf=(lon,ascSign)=> ascSign==null?null:(((Math.floor(lon/30)-ascSign)%12)+12)%12+1;
function contacts(j, natal){
  const out=[];
  for(const tp of PLANETS){ const tl=geoLon(tp,j);
    for(const nn of PLANETS){ const nl=natal.bodies[nn];
      let diff=Math.abs(tl-nl); if(diff>180)diff=360-diff;
      for(const [ang,kw] of ASPECTS){ const orb=Math.abs(diff-ang);
        if(orb<=OOI[tp]) out.push({t:tp,n:nn,kw,orb,tl,w:WEIGHT[tp]*(1-orb/OOI[tp])});
      }}}
  return out;
}
function motionPhase(planet,j,memo){
  const l0=geoLon(planet,j-1), l1=geoLon(planet,j+1);
  const speed=((l1-l0+540)%360)-180;
  if(speed<0){ memo[planet]=1; return 'retrograde'; }
  if(memo[planet]){ const key=planet+'_mx', cur=geoLon(planet,j);
    if(memo[key]==null){ memo[key]=cur; return 'post-grade'; }
    if(((cur-memo[key]+540)%360)-180>0){ memo[planet]=0; delete memo[key]; return 'prograde'; }
    return 'post-grade'; }
  return 'prograde';
}

function dayPowers(p, y, m, d){
  const num=monthNumerology(p,y,m), dv=reduce1(d);
  const checks=[['Day+PM',dv+num.PM],['Day+PME',dv+num.PME],['Day+MCOM',dv+num.MCOM]];
  return {dayValue:dv, dayTrail:trail(d),
    hits:checks.filter(([,r])=>POWER[r]).map(([l,r])=>({l,r,...POWER[r]}))};
}

/* ── 3. CONVERGENCE ENGINE ──────────────────────────────────────── */
function buildTimeline(p, natal, y0, m0, nMonths, opts={}){
  const memo={}, rows=[]; let year=y0, month=m0;
  for(let i=0;i<nMonths;i++){
    const num = monthNumerology(p, year, month);
    const nscore = 2*num.hits.length + (num.intensification?0.5:0) + (num.powerYear?1:0);
    const dim = new Date(year, month, 0).getDate();
    const best={}, events=[];
    for(let day=1;day<=dim;day+=3){
      const j=jd(year,month,day,12);
      for(const c of contacts(j,natal)){ if(c.t==='Moon')continue;
        const k=c.t+'|'+c.kw+'|'+c.n;
        if(!best[k]||c.w>best[k].w) best[k]=c; }}
    for(const pl of SLOW){
      const s=geoLon(pl,jd(year,month,1,12)), e=geoLon(pl,jd(year,month,dim,12));
      if(Math.floor(s/30)!==Math.floor(e/30)) events.push({w:2,txt:`${pl} → ${SIGNS[Math.floor(e/30)]} (ingress)`});
      if(e%30>=28||s%30>=28) events.push({w:0.8,txt:`${pl} 29° fusion-cusp`});
    }
    const ph=motionPhase('Mercury',jd(year,month,15,12),memo);
    if(ph!=='prograde') events.push({w:0.5,txt:`Mercury ${ph}`});
    const core=Object.values(best).filter(c=>(SLOW.includes(c.t)||c.t==='Mars')&&(1-c.orb/OOI[c.t])>=0.5);
    const ascore=core.reduce((s,c)=>s+c.w,0)+events.reduce((s,e)=>s+e.w,0);
    const top=core.sort((a,b)=>b.w-a.w).slice(0,3);
    rows.push({year,month,num,nscore,ascore,events,top});
    month++; if(month===13){month=1;year++;}
  }
  const mean=rows.reduce((s,r)=>s+r.ascore,0)/rows.length;
  const sd=Math.sqrt(rows.reduce((s,r)=>s+(r.ascore-mean)**2,0)/rows.length);
  const hot=mean+(opts.sigma??0.4)*sd;
  rows.forEach(r=>{
    r.skyHot=r.ascore>=hot;
    r.window = (r.nscore>=2&&r.skyHot)?'convergence':(r.nscore>=2?'cycle':(r.skyHot?'sky':''));
  });
  return {rows, baseline:mean, hot};
}
function lifeHeat(p, natal, maxAge=90){
  const out=[];
  for(let age=1;age<=maxAge;age++){
    const year=p.by+age;
    const ess=essForAge(p.name,age), py=calcPY(p.bd,p.bm,year);
    let n=0;
    if(POWER[ess.v+py.v]) n+=2;
    if(ess.v===py.v) n+=1;
    if(POWER[digitSum(age)]) n+=0.5;
    if(py.v===9) n+=0.3;
    let a=0;
    for(const mm of [2,5,8,11]){ const j=jd(year,mm,15,12);
      for(const c of contacts(j,natal))
        if(SLOW.includes(c.t)&&(1-c.orb/OOI[c.t])>=0.6) a+=c.w/4; }
    out.push({age,year,n,a,py:py.v,ess:ess.v,powerYear:POWER[ess.v+py.v]?ess.v+py.v:0});
  }
  return out;
}

/* ── 4. REPORT GENERATOR — inner × outer → lesson grammar ───────── */
const PY_THEME={1:'a beginning year — initiative, independence, planting what the next eight years grow',
 2:'a patience year — cooperation, timing, letting things develop without force',
 3:'an expression year — creativity, visibility, social expansion; energy scatters if unfocused',
 4:'a foundation year — structure, discipline, building what must last',
 5:'a change year — movement, freedom, sudden openings; stay honest and grounded',
 6:'a responsibility year — duty to people and place, repair, stewardship',
 7:'an inward year — analysis, study, recalibration of direction',
 8:'a power year — achievement, management, material consequence; decisions carry weight',
 9:'a completion year — endings, clearing, release before the reset'};
const PME_INNER={1:'a strong pull toward something new — bold, restless, done with old patterns',
 2:'heightened sensitivity — a need to slow down and stay steady inside',
 3:'rising creative and social energy — inspired, lighter, expressive',
 4:'the weight of responsibility — an inner call to order and discipline',
 5:'restlessness and hunger for freedom — you have outgrown the current routine',
 6:'deepened duty — protective, invested in the people and situations around you',
 7:'an inward turn — less noise, more need for depth and understanding',
 8:'drive and purpose — aware that choices now carry real consequence',
 9:'the pull of endings — something must be finished, released, or forgiven'};
const PM_OUTER={1:'life is opening a new door',2:'the environment asks for patience, diplomacy, and careful communication',
 3:'circumstances invite expression, connection, and visibility',4:'the environment demands work, structure, and follow-through',
 5:'conditions are shifting fast — options, movement, and surprises',6:'people and obligations are asking more of you',
 7:'the world quiets — space is being made for reflection and study',8:'material and professional matters come to a head',
 9:'situations are concluding — the environment is clearing itself out'};
const PMC_LESSON={1:'respond with initiative — act, but with intention',2:'respond with patience and careful attention',
 3:'respond with open expression — communicate and create',4:'respond with discipline — build, organize, commit',
 5:'respond with adaptability — move with the change, not against it',6:'respond with responsibility — show up for what matters',
 7:'respond with reflection — understand before you act',8:'respond with balanced authority — cause and effect are watching',
 9:'respond with release — finish, forgive, and clear the ground'};
const PLANET_FN={Sun:'importance, vitality, creative expression',Moon:'emotions and inner rhythm',
 Mercury:'communication and thought',Venus:'reflection, connection, value and worth',
 Mars:'drive, initiative, and motivation',Jupiter:'expansion, belief systems, and commitments of philosophy',
 Saturn:'structure, boundaries, discipline, and time',Uranus:'the intellect and sudden reordering',
 Neptune:'dreams, creativity, and dissolution',Pluto:'deep transformation and what was buried'};
const HOUSE_FN={1:'the body and physical presence',2:'value, worth, and money',3:'communication and daily learning',
 4:'home, roots, and foundation',5:'children, creative vitality, and what shines',6:'mental health and daily processes',
 7:'partnerships and one-on-one connection',8:'intimacy, shared resources, and transformation',
 9:'philosophy, belief, and horizon',10:'public role, visibility, and legacy',11:'community and individuality',
 12:'the unseen, the behind-the-scenes, and what works on you quietly'};
let CORPUS=null; // optional: parsed 81-combo full corpus (setCorpus)
function setCorpus(c){ CORPUS=c; }
function monthReport(r, natal){
  const {num}=r, lines=[];
  const combo = CORPUS && CORPUS[`${num.PME}+${num.PM}`];
  lines.push(`INNER (PME ${num.PME}): ${combo?combo.feel:PME_INNER[num.PME]}.`);
  lines.push(`OUTER (PM ${num.PM}): ${combo?combo.env:PM_OUTER[num.PM]}.`);
  lines.push(`LESSON (PMC ${num.MCOM}): ${combo?combo.lesson:PMC_LESSON[num.MCOM]}.`);
  if(num.hits.length) lines.push(`ALERT: ${num.hits.map(h=>`${h.l} carries ${h.r} — ${h.label}`).join('; ')}.`);
  for(const c of r.top){
    const h=houseOf(natal.bodies[c.n], natal.ascSign);
    lines.push(`SKY: ${c.t} ${c.kw} your natal ${c.n} (${c.orb.toFixed(1)}° orb) — ${PLANET_FN[c.t]} meeting your ${PLANET_FN[c.n]}${h?`, landing in ${HOUSE_FN[h]}`:''}.`);
  }
  for(const e of r.events) lines.push(`SKY: ${e.txt}.`);
  if(combo&&combo.warning) lines.push(`WARNING: ${combo.warning}`);
  return lines;
}

/* ── 5. CASE VALIDATOR — events vs windows + Monte Carlo null ───── */
function analyzeCase(events, timeline){
  const rows=timeline.rows;
  const idx=(y,m)=>rows.findIndex(r=>r.year===y&&r.month===m);
  const elevated=rows.map(r=>r.window==='convergence'?2:(r.window?1:0));
  const scoreEvents = evIdx => {
    let hits=0, score=0;
    for(const i of evIdx){ if(i<0)continue;
      const near=Math.max(elevated[i]||0, elevated[i-1]||0, elevated[i+1]||0);
      if(near>0){hits++; score+=near;} }
    return {hits,score};
  };
  const real = events.map(e=>idx(e.year,e.month));
  const actual = scoreEvents(real);
  const valid = real.filter(i=>i>=0).length;
  const trials=1000; let beaten=0; const nullScores=[];
  for(let t=0;t<trials;t++){
    const rand=Array.from({length:valid},()=>Math.floor(Math.random()*rows.length));
    const s=scoreEvents(rand); nullScores.push(s.score);
    if(s.score<actual.score) beaten++;
  }
  nullScores.sort((a,b)=>a-b);
  return { totalEvents:events.length, inRange:valid, hits:actual.hits, score:actual.score,
    nullMean:nullScores.reduce((a,b)=>a+b,0)/trials,
    percentile:Math.round(100*beaten/trials),
    perEvent: events.map((e,k)=>({...e, idx:real[k],
      window: real[k]>=0 ? rows[real[k]].window||'quiet' : 'outside range',
      near: real[k]>=0 ? Math.max(elevated[real[k]]||0,elevated[real[k]-1]||0,elevated[real[k]+1]||0)>0 : false })) };
}

return { LV,POWER,reduce1,trail,essForAge,headerNumbers,seasons,pinnacles,monthNumerology,
         jd,geoLon,ascendant,fmtLon,natalChart,houseOf,contacts,motionPhase,dayPowers,
         buildTimeline,lifeHeat,monthReport,setCorpus,analyzeCase,
         SIGNS,PLANETS,SLOW,OOI,WEIGHT,PY_THEME,PME_INNER,PM_OUTER,PMC_LESSON,PLANET_FN,HOUSE_FN };
})();
if (typeof module!=='undefined') module.exports=ABS; else if (typeof window!=='undefined') window.ABS=ABS;
