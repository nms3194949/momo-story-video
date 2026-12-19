// MOMO 每日限動：MRI 市場共振卡（1080×1920）
// 只吃 GAS 傳來的 JSON，輸出完整 HTML 給瀏覽器截圖

const LEVELS = {
  low:      { color: '#3fb8a8', bg: '#071c1b', short: '偏低' }, // 🟢 共振偏低
  mid:      { color: '#c9c3b6', bg: '#16171a', short: '一般' }, // 🟡 一般波動
  elevated: { color: '#e8a33d', bg: '#211608', short: '升高' }, // 🟠 共振升高
  high:     { color: '#e5533d', bg: '#260d0a', short: '高度' }, // 🔴 高度共振
  extreme:  { color: '#e0457b', bg: '#260a17', short: '極端' }  // 🔴 歷史極端
};
const ORDER = ['low', 'mid', 'elevated', 'high', 'extreme'];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderHtml(d, opts = {}) {
  if (d && d.type === 'weekly') return renderWeeklyHtml(d, opts);
  const lv = LEVELS[d.level] || LEVELS.mid;
  const c = lv.color;
  const bg = lv.bg;
  const mri = Math.max(0, Math.min(100, Number(d.mri) || 0));
  const mriInt = Math.round(mri);
  const delta = Number(d.delta) || 0;
  const deltaTxt = (delta > 0 ? '+' : delta < 0 ? '−' : '±') + Math.abs(delta).toFixed(1);
  const [y, m, day] = String(d.postDate).split('-');

  // ---- 六角共振網 ----
  const W = 888, H = 720, CX = 444, CY = 360, R = 210;
  const assets = (d.assets || []).slice(0, 6).map((a, i) => {
    const ang = (i * 60 - 90) * Math.PI / 180;
    return { name: a.name, v: Number(a.d) || 0, r5: (typeof a.r5 === 'number' ? a.r5 : null), x: CX + R * Math.cos(ang), y: CY + R * Math.sin(ang), i };
  });
  let lines = '';
  for (let i = 0; i < assets.length; i++) for (let j = i + 1; j < assets.length; j++) {
    const a = assets[i], b = assets[j], lo = Math.min(a.v, b.v);
    let st = 'stroke="#ffffff" stroke-opacity="0.07" stroke-width="2"';
    if (lo >= 1) st = `stroke="${c}" stroke-opacity="0.95" stroke-width="7"`;
    else if (lo > 0) st = 'stroke="#f2efe8" stroke-opacity="0.32" stroke-width="3"';
    const hot = lo >= 1 ? 2 : lo > 0 ? 1 : 0;
    lines += `<line class="ln" data-hot="${hot}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" ${st}/>`;
  }
  let nodes = '';
  const pct = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(1) + '%';
  for (const a of assets) {
    // 圓點裡＝近 5 日漲跌；外框粗細／發光＝下跌強度
    const hasR = typeof a.r5 === 'number';
    let fill = '#14171c', stroke = '#3a3f47', txt = '#8a8f98', r = 46, glow = '', sw = 2, so = 1;
    if (a.v >= 1) { fill = c; stroke = c; txt = '#0b0d10'; r = 54; sw = 4; glow = `<circle cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="78" fill="${c}" fill-opacity="0.18"/>`; }
    else if (a.v > 0) { fill = '#1c1f25'; stroke = c; txt = '#f2efe8'; r = 48; sw = 2 + a.v * 3; so = 0.45 + a.v * 0.5; }
    const top = a.i === 0, bottom = a.i === 3, left = a.i === 4 || a.i === 5;
    let lx = a.x, ly = a.y, anchor = 'middle', ly2;
    if (top) { ly = a.y - r - 52; ly2 = ly + 30; }
    else if (bottom) { ly = a.y + r + 42; ly2 = ly + 30; }
    else { lx = left ? a.x - r - 20 : a.x + r + 20; ly = a.y - 2; ly2 = a.y + 28; anchor = left ? 'end' : 'start'; }
    const inner = hasR ? pct(a.r5) : a.v.toFixed(2);
    nodes += `<g class="nd" data-x="${a.x.toFixed(1)}" data-y="${a.y.toFixed(1)}" data-hot="${a.v >= 1 ? 1 : 0}" data-v="${a.v}" data-r5="${hasR ? a.r5 : ''}">${glow.replace('<circle ', '<circle class="glow" ')}<circle cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-opacity="${so.toFixed(2)}" stroke-width="${sw.toFixed(1)}"/>
      <text x="${a.x.toFixed(1)}" y="${(a.y + 8).toFixed(1)}" text-anchor="middle" font-weight="700" font-size="${inner.length > 5 ? 21 : 24}" fill="${txt}" class="m nv">${inner}</text>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="t" font-weight="700" font-size="31" fill="${a.v >= 1 ? c : '#f2efe8'}">${esc(a.name)}</text>
      <text x="${lx.toFixed(1)}" y="${ly2.toFixed(1)}" text-anchor="${anchor}" class="m" font-size="20" fill="${a.v >= 1 ? c : '#8a8f98'}">強度 ${a.v.toFixed(2)}</text></g>`;
  }
  const RR = 116, circ = 2 * Math.PI * RR, dash = (mri / 100) * circ;
  const center = `<g id="rip"></g>
    <circle cx="${CX}" cy="${CY}" r="150" fill="${bg}"/>
    <circle cx="${CX}" cy="${CY}" r="150" fill="${c}" fill-opacity="0.08"/>
    <circle cx="${CX}" cy="${CY}" r="${RR}" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="16"/>
    <circle id="arc" cx="${CX}" cy="${CY}" r="${RR}" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"
      stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${CX} ${CY})"/>
    <text x="${CX}" y="${CY - 62}" text-anchor="middle" class="m" font-weight="700" font-size="22" letter-spacing="6" fill="#8a8f98">MRI</text>
    <text id="num" x="${CX}" y="${CY + 40}" text-anchor="middle" class="m" font-weight="800" font-size="92" letter-spacing="-4" fill="#f2efe8">${mri.toFixed(1)}</text>
    <text x="${CX}" y="${CY + 78}" text-anchor="middle" class="m" font-size="22" fill="#8a8f98">/ 100</text>`;
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${lines}${center}${nodes}</svg>`;

  // ---- 五階燈號 ----
  const ladder = ORDER.map(k => {
    const on = k === d.level;
    return `<div class="step" style="${on ? `background:${LEVELS[k].color};color:#0b0d10;font-weight:900` : ''}">${LEVELS[k].short}</div>`;
  }).join('');

  return `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700;800&family=Noto+Sans+TC:wght@400;500;700;900&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1920px;background:${bg};color:#f2efe8;font-family:'Noto Sans TC',sans-serif;overflow:hidden}
.mono{font-family:'JetBrains Mono',monospace}
.wrap{position:relative;width:1080px;height:1920px;padding:240px 96px 260px;display:flex;flex-direction:column;justify-content:space-between;
  background:linear-gradient(180deg, ${bg} 0%, #0b0d10 100%)}
#glowlayer{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%, ${c}38 0%, ${c}12 32%, transparent 62%);pointer-events:none}
.wrap>*:not(#glowlayer):not(.bar){position:relative}
.bar{position:absolute;left:0;right:0;top:0;height:12px;background:${c}}
.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #ffffff1a;padding-bottom:28px}
.brand{font-size:26px;letter-spacing:6px;color:#a88a3d;font-weight:700}
.sub{font-size:30px;color:#a3a8b0;font-weight:500;margin-top:8px}
.date{font-size:72px;font-weight:800;line-height:1;text-align:right}
.week{font-size:26px;color:#a3a8b0;letter-spacing:4px;text-align:right;margin-top:4px}
.net{display:flex;justify-content:center}
svg .m{font-family:'JetBrains Mono',monospace}
svg .t{font-family:'Noto Sans TC',sans-serif}
.row{display:flex;align-items:center;justify-content:center;gap:24px}
.lab{font-size:56px;font-weight:900;color:${c}}
.pill{font-size:32px;border:2px solid #ffffff2e;border-radius:40px;padding:6px 22px}
.ladder{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:22px}
.step{text-align:center;font-size:26px;color:#8a8f98;background:#ffffff0d;border-radius:12px;padding:10px 0}
.sec{font-size:24px;letter-spacing:6px;color:#a3a8b0;margin-bottom:14px}
.note{font-size:46px;font-weight:700;line-height:1.4}
.cta{display:flex;justify-content:space-between;align-items:center;border:2px solid #a88a3d;border-radius:24px;padding:22px 30px;background:#0b0d10b3}
.cta-main{font-size:38px;font-weight:900}
.cta-main b{color:#a88a3d}
.cta-sub{font-size:22px;color:#8a8f98;margin-top:6px}
.cta-arrow{font-size:44px;color:#a88a3d;font-weight:800}
.foot{display:flex;justify-content:space-between;align-items:flex-end;font-size:24px;color:#6b717b;line-height:1.5}
</style></head>
<body><div class="wrap" id="wrap">
  <div id="glowlayer"></div>
  <div class="bar"></div>
  <div class="head" id="s-head">
    <div><div class="brand mono">MOMO · MRI</div><div class="sub">每日市場共振指數</div></div>
    <div><div class="date mono">${esc(m)}.${esc(day)}</div><div class="week mono">${esc(y)} · ${esc(d.weekday)}</div></div>
  </div>
  <div class="net">${svg}</div>
  <div id="s-lab">
    <div class="row"><div class="lab">${esc(d.label)}</div><div class="pill mono">較前日 ${deltaTxt}</div></div>
    <div class="ladder" id="s-ladder">${ladder}</div>
  </div>
  <div id="s-note">
    <div class="sec mono">— 今日觀察</div>
    <div class="note">${esc(d.note)}</div>
  </div>
  <div class="cta" id="s-cta">
    <div><div class="cta-main">看完整指數 → 回覆<b>「MRI」</b></div><div class="cta-sub mono">momowinwin.com/MOMO_FinSphere</div></div>
    <div class="cta-arrow mono">↗</div>
  </div>
  <div class="foot" id="s-foot">
    <div>明哲MOMO｜MOMO雙贏策略<br>數據日 ${esc(d.dataDate)}</div>
    <div style="text-align:right">圓點＝近 5 日漲跌・外框＝下跌強度<br>市場觀察，非投資建議</div>
  </div>
</div>${opts.anim ? animScript(d, { mri, c, CX, CY, RR, circ }) : ''}</body></html>`;
}

export const SAMPLE = {
  postDate: '2026-12-12', weekday: 'SAT', dataDate: '2026-12-10',
  mri: 83.8, delta: 20.4, label: '高度共振', level: 'high',
  note: '美股、台股同步承壓，市場進入高度共振。',
  assets: [
    { name: '美股', d: 2.517, r5: -0.0482 }, { name: '台股', d: 1.644, r5: -0.0749 }, { name: '歐股', d: 0.22, r5: -0.0047 },
    { name: '高收債', d: 0.592, r5: -0.0032 }, { name: '公債', d: 0, r5: 0.0103 }, { name: '黃金', d: 0.087, r5: -0.0062 }
  ]
};

// ---- 動畫版：window.setT(秒) 決定每一格畫面，方便逐格錄影 ----
function animScript(d, k) {
  return `<script>
(function(){
  const MRI=${k.mri}, CX=${k.CX}, CY=${k.CY}, RR=${k.RR}, CIRC=${k.circ}, C='${k.c}';
  const FAST=${['high','extreme'].includes(d.level)}, RP=FAST?0.9:1.8; // 高度共振：波紋與脈動加快一倍，跟音效心跳同步
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const seg=(t,a,b)=>clamp((t-a)/(b-a));
  const eo=(x)=>1-Math.pow(1-x,3);
  const back=(x)=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
  const $=(q)=>document.querySelector(q), $$=(q)=>[...document.querySelectorAll(q)];
  const arc=$('#arc'), num=$('#num'), rip=$('#rip');
  const lines=$$('.ln').map(l=>{const len=Math.hypot(l.x2.baseVal.value-l.x1.baseVal.value,l.y2.baseVal.value-l.y1.baseVal.value);
    const o=+l.getAttribute('stroke-opacity'); return {l,len,o,hot:+l.dataset.hot};});
  lines.forEach(L=>{L.l.setAttribute('stroke-dasharray',L.len+' '+L.len);});
  const nodes=$$('.nd').map((g,i)=>({g,i,x:+g.dataset.x,y:+g.dataset.y,hot:+g.dataset.hot,v:+g.dataset.v,r5:(g.dataset.r5===''?null:+g.dataset.r5),nv:g.querySelector('.nv'),glow:g.querySelector('.glow')}));
  const ns='http://www.w3.org/2000/svg';
  const rings=[0,1,2].map(()=>{const r=document.createElementNS(ns,'circle');r.setAttribute('cx',CX);r.setAttribute('cy',CY);
    r.setAttribute('fill','none');r.setAttribute('stroke',C);r.setAttribute('stroke-width','4');rip.appendChild(r);return r;});
  const fade=(id,a,b,t,dy)=>{const e=$(id);if(!e)return;const p=eo(seg(t,a,b));e.style.opacity=p;e.style.transform='translateY('+((1-p)*(dy||30))+'px)';};
  const ladderOn=$$('#s-ladder .step').map(s=>s.getAttribute('style')||'');
  window.setT=function(t){
    // 背景光暈
    const bgp=eo(seg(t,0,1.2));
    $('#wrap').style.setProperty('--glow',bgp);
    $('#wrap').style.backgroundSize='100% 100%';
    $('#glowlayer').style.opacity=bgp;
    fade('#s-head',0.1,0.7,t,-20);
    // 中心：數字與圓環
    const p=eo(seg(t,0.4,2.2));
    arc.setAttribute('stroke-dasharray',(MRI/100*CIRC*p).toFixed(1)+' '+CIRC.toFixed(1));
    num.textContent=(MRI*p).toFixed(1);
    // 節點彈出
    nodes.forEach(n=>{const q=seg(t,1.0+n.i*0.15,1.5+n.i*0.15);const s=q<=0?0:back(q);
      n.g.setAttribute('transform','translate('+n.x+' '+n.y+') scale('+s.toFixed(3)+') translate('+(-n.x)+' '+(-n.y)+')');
      if(n.nv){const k=eo(seg(t,1.0+n.i*0.15,2.2+n.i*0.15)); if(n.r5!==null){const x=n.r5*k; n.nv.textContent=(x>0?'+':x<0?'−':'')+Math.abs(x*100).toFixed(1)+'%';} else n.nv.textContent=(n.v*k).toFixed(2);}
      if(n.glow){const pul=t>2.6?0.5+0.5*Math.sin((t-2.6)*Math.PI*2/RP):0;n.glow.setAttribute('r',(70+pul*16).toFixed(1));n.glow.setAttribute('fill-opacity',(0.12+pul*0.18).toFixed(3));}
    });
    // 連線：淡線先、亮線後
    lines.forEach((L,i)=>{const st=L.hot===2?2.4:L.hot===1?2.0:1.8;const q=eo(seg(t,st+(i%6)*0.05,st+0.7+(i%6)*0.05));
      L.l.setAttribute('stroke-dashoffset',(L.len*(1-q)).toFixed(1));
      if(L.hot===2){const f=seg(t,3.1,3.5)-seg(t,3.5,4.0);L.l.setAttribute('stroke-width',(7+f*6).toFixed(1));}
    });
    // 中心波紋（2.2 秒後，每 1.8 秒一圈）
    rings.forEach((r,i)=>{const tt=t-2.2-i*RP/3; if(tt<0){r.setAttribute('r',0);r.setAttribute('stroke-opacity',0);return;}
      const ph=(tt%RP)/RP; r.setAttribute('r',(150+ph*170).toFixed(1)); r.setAttribute('stroke-opacity',((1-ph)*0.35).toFixed(3));});
    // 文字區塊依序進場
    fade('#s-lab',3.2,3.9,t);
    $$('#s-ladder .step').forEach((s,i)=>{const on=ladderOn[i]&&seg(t,3.7,4.1)>0; s.setAttribute('style',on?ladderOn[i]:'');});
    fade('#s-note',4.1,4.8,t);
    fade('#s-cta',4.7,5.4,t);
    fade('#s-foot',5.1,5.8,t,10);
    // 高度共振：第 5 秒一聲警鐘，頂部色條與背景同步閃一下，再跟著尾音慢慢退
    if(FAST){const dt=t-5.0; const f=dt<0?0:Math.exp(-dt/0.9);
      const bar=$('.bar'); bar.style.height=(12+f*28)+'px'; bar.style.boxShadow='0 0 '+(f*60)+'px '+C;
      $('#glowlayer').style.opacity=Math.min(1,bgp+f*0.6);}
  };
  window.setT(0);
})();
</script>`;
}

// =====================================================================
// 週日版：MRI 本週回顧（d.type === 'weekly'）
// d = { type:'weekly', postDate, weekday, range, days:[{label:'一', date, mri|null, level}], avg, prevAvg,
//       max:{mri,label}, min:{mri,label}, level, label, note, assets:[{name, r5, d}] }
// =====================================================================
export function renderWeeklyHtml(d, opts = {}) {
  const lv = LEVELS[d.level] || LEVELS.mid;
  const c = lv.color, bg = lv.bg;
  const [y, m, day] = String(d.postDate).split('-');
  const f1 = (x) => (Number(x) || 0).toFixed(1);
  const diff = (Number(d.avg) || 0) - (Number(d.prevAvg) || 0);
  const diffTxt = (diff > 0 ? '+' : diff < 0 ? '−' : '±') + Math.abs(diff).toFixed(1);

  // ---- 本週走勢圖 ----
  const W = 888, H = 470, L = 90, R = 64, T = 60, B = 70;
  const days = (d.days || []).slice(0, 5);
  const xs = (i) => L + (W - L - R) * (i / 4);
  const ys = (v) => T + (H - T - B) * (1 - v / 100);
  // p.idx＝基金淨值還沒公布、改用指數版數據公開的日子（週日版）：不畫進主線，另外用金框標示
  const pts = days.map((p, i) => (p.mri == null || p.idx) ? null : { x: xs(i), y: ys(p.mri), v: p.mri, lv: LEVELS[p.level] || LEVELS.mid });
  const real = pts.filter(Boolean);
  const lastReal = pts.reduce((a, p, i) => (p ? i : a), -1);
  const path = real.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  const area = real.length ? path + ` L${real[real.length - 1].x.toFixed(1)} ${ys(0)} L${real[0].x.toFixed(1)} ${ys(0)} Z` : '';
  let grid = '';
  for (const g of [0, 25, 50, 75, 100]) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${ys(g)}" y2="${ys(g)}" stroke="#ffffff" stroke-opacity="${g === 0 ? 0.25 : 0.07}" stroke-width="2"/>
      ${g % 50 === 0 ? `<text x="${L - 40}" y="${ys(g) + 8}" text-anchor="end" class="m" font-size="20" fill="#6b717b">${g}</text>` : ''}`;
  }
  if (d.prevAvg != null) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${ys(d.prevAvg)}" y2="${ys(d.prevAvg)}" stroke="#a3a8b0" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="8 8"/>
      <text x="${L + 24}" y="${ys(d.prevAvg) + 30}" text-anchor="start" class="t" font-size="20" fill="#a3a8b0">上週平均 ${f1(d.prevAvg)}</text>`;
  }
  let dots = '', xl = '';
  days.forEach((p, i) => {
    xl += `<text x="${xs(i)}" y="${H - 22}" text-anchor="middle" class="t" font-size="26" font-weight="700" fill="${p.idx ? '#a88a3d' : p.mri != null ? '#f2efe8' : (i > lastReal ? '#a88a3d' : '#4a4f57')}">週${esc(p.label)}</text>`;
    const q = pts[i];
    if (p.idx && p.mri != null) {
      // 指數版公開：金框圓點＋數值＋「指數版」標籤（沿用鎖頭的彈出與光暈動畫）
      const lx = xs(i), ly = ys(p.mri), G = '#a88a3d', ilv = LEVELS[p.level] || LEVELS.mid, tx = Math.min(lx, W - 72);
      if (i === lastReal + 1 && lastReal >= 0) dots += `<line class="lk-line" x1="${pts[lastReal].x.toFixed(1)}" y1="${pts[lastReal].y.toFixed(1)}" x2="${lx}" y2="${ly.toFixed(1)}" stroke="${G}" stroke-opacity="0.8" stroke-width="4" stroke-dasharray="6 8"/>`;
      dots += `<g class="lk" data-x="${lx}" data-y="${ly.toFixed(1)}">
          <circle class="lk-glow" cx="${lx}" cy="${ly.toFixed(1)}" r="46" fill="${G}" fill-opacity="0.12"/>
          <circle cx="${lx}" cy="${ly.toFixed(1)}" r="20" fill="${ilv.color}" stroke="${G}" stroke-width="5"/>
          <text x="${tx}" y="${(ly - 34).toFixed(1)}" text-anchor="middle" class="m" font-weight="800" font-size="30" fill="${G}">${f1(p.mri)}</text>
          <text x="${tx}" y="${(ly + 52).toFixed(1)}" text-anchor="middle" class="t" font-weight="700" font-size="20" fill="${G}">指數版</text></g>`;
      return;
    }
    if (!q) {
      if (i > lastReal) {
        // 基金淨值還沒公布的日子：指數版已有數據，但不公開（鎖頭）
        const lx = xs(i), ly = ys(50), G = '#a88a3d', tx = Math.min(lx, W - 72);
        if (i === lastReal + 1 && lastReal >= 0) dots += `<line class="lk-line" x1="${pts[lastReal].x.toFixed(1)}" y1="${pts[lastReal].y.toFixed(1)}" x2="${lx}" y2="${ly}" stroke="${G}" stroke-opacity="0.6" stroke-width="3" stroke-dasharray="6 8"/>`;
        dots += `<g class="lk" data-x="${lx}" data-y="${ly}">
          <circle class="lk-glow" cx="${lx}" cy="${ly}" r="46" fill="${G}" fill-opacity="0.12"/>
          <circle cx="${lx}" cy="${ly}" r="32" fill="${bg}" stroke="${G}" stroke-width="3" stroke-dasharray="7 5"/>
          <path d="M${lx - 8} ${ly - 3} v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round"/>
          <rect x="${lx - 13}" y="${ly - 4}" width="26" height="19" rx="4" fill="${G}"/>
          <circle cx="${lx}" cy="${ly + 4}" r="3" fill="${bg}"/>
          <text x="${tx}" y="${ly - 50}" text-anchor="middle" class="t" font-weight="700" font-size="22" fill="${G}">指數版已更新</text>
          <text x="${tx}" y="${ly + 60}" text-anchor="middle" class="t" font-size="19" fill="#8a8f98">暫不公開</text></g>`;
      } else {
        dots += `<text x="${xs(i)}" y="${ys(50)}" text-anchor="middle" class="t" font-size="24" fill="#4a4f57">休市</text>`;
      }
      return;
    }
    dots += `<g class="wd" data-i="${i}" data-x="${q.x.toFixed(1)}" data-y="${q.y.toFixed(1)}">
      <circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="16" fill="${q.lv.color}" stroke="${bg}" stroke-width="5"/>
      <text x="${q.x.toFixed(1)}" y="${(q.y - 30).toFixed(1)}" text-anchor="middle" class="m" font-weight="800" font-size="30" fill="${q.lv.color}">${f1(q.v)}</text></g>`;
  });
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0.35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>
    <clipPath id="reveal"><rect id="rv" x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
    ${grid}<g clip-path="url(#reveal)"><path d="${area}" fill="url(#ag)"/><path id="wl" d="${path}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></g>
    ${dots}${xl}</svg>`;

  const locked = days.some((p, i) => p.mri == null && i > lastReal);
  const unlocked = days.some(p => p.idx && p.mri != null);

  // ---- 六大資產本週漲跌（橫條） ----
  const rs = (d.assets || []).map(a => (typeof a.r5 === 'number' ? a.r5 : 0));
  const maxAbs = Math.max(0.01, ...rs.map(Math.abs));
  const bars = (d.assets || []).map((a, i) => {
    const r = rs[i], w = Math.abs(r) / maxAbs * 300, neg = r < 0;
    const col = neg ? c : '#f2efe8';
    const txt = (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r * 100).toFixed(1) + '%';
    return `<div class="br"><div class="bn">${esc(a.name)}</div>
      <div class="bt"><div class="bz"></div><div class="bb" data-w="${w.toFixed(1)}" style="${neg ? 'right:50%' : 'left:50%'};width:${w.toFixed(1)}px;background:${col}"></div></div>
      <div class="bv mono" style="color:${col}">${txt}</div></div>`;
  }).join('');

  const html = `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700;800&family=Noto+Sans+TC:wght@400;500;700;900&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1920px;background:${bg};color:#f2efe8;font-family:'Noto Sans TC',sans-serif;overflow:hidden}
.mono{font-family:'JetBrains Mono',monospace}
svg .m{font-family:'JetBrains Mono',monospace} svg .t{font-family:'Noto Sans TC',sans-serif}
.wrap{position:relative;width:1080px;height:1920px;padding:240px 96px 260px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(180deg, ${bg} 0%, #0b0d10 100%)}
#glowlayer{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%, ${c}30 0%, ${c}10 35%, transparent 65%);pointer-events:none}
.wrap>*:not(#glowlayer):not(.bar){position:relative}
.bar{position:absolute;left:0;right:0;top:0;height:12px;background:${c}}
.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #ffffff1a;padding-bottom:28px}
.brand{font-size:26px;letter-spacing:6px;color:#a88a3d;font-weight:700}
.sub{font-size:30px;color:#a3a8b0;font-weight:500;margin-top:8px}
.date{font-size:72px;font-weight:800;line-height:1;text-align:right}
.week{font-size:26px;color:#a3a8b0;letter-spacing:4px;text-align:right;margin-top:4px}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.tile{background:#ffffff0d;border-radius:20px;padding:18px 22px}
.tk{font-size:24px;color:#a3a8b0}
.tv{font-size:56px;font-weight:800;line-height:1.1;margin-top:4px}
.ts{font-size:22px;color:#8a8f98;margin-top:2px}
.sec{font-size:24px;letter-spacing:6px;color:#a3a8b0;margin-bottom:14px}
.br{display:grid;grid-template-columns:120px 1fr 130px;align-items:center;gap:14px;height:40px}
.bn{font-size:28px;font-weight:700}
.bt{position:relative;height:22px}
.bz{position:absolute;left:50%;top:-6px;bottom:-6px;width:2px;background:#ffffff33}
.bb{position:absolute;top:0;height:22px;border-radius:6px}
.bv{font-size:26px;font-weight:700;text-align:right}
.note{font-size:44px;font-weight:700;line-height:1.4}
.cta{display:flex;justify-content:space-between;align-items:center;border:2px solid #a88a3d;border-radius:24px;padding:20px 30px;background:#0b0d10b3}
.cta-main{font-size:36px;font-weight:900}
.cta-main b{color:#a88a3d}
.cta-sub{font-size:22px;color:#8a8f98;margin-top:6px}
.cta-arrow{font-size:44px;color:#a88a3d;font-weight:800}
.foot{display:flex;justify-content:space-between;align-items:flex-end;font-size:24px;color:#6b717b;line-height:1.5}
</style></head>
<body><div class="wrap" id="wrap">
  <div id="glowlayer"></div>
  <div class="bar"></div>
  <div class="head" id="s-head">
    <div><div class="brand mono">MOMO · MRI WEEKLY</div><div class="sub">本週市場共振回顧　${esc(d.range)}</div></div>
    <div><div class="date mono">${esc(m)}.${esc(day)}</div><div class="week mono">${esc(y)} · ${esc(d.weekday)}</div></div>
  </div>
  <div id="s-chart">${svg}</div>
  <div class="tiles" id="s-tiles">
    <div class="tile"><div class="tk">本週平均</div><div class="tv mono" style="color:${c}" data-n="${d.avg}">${f1(d.avg)}</div><div class="ts mono">較上週 ${diffTxt}</div></div>
    <div class="tile"><div class="tk">本週最高</div><div class="tv mono" data-n="${d.max && d.max.mri}">${f1(d.max && d.max.mri)}</div><div class="ts">${esc(d.max && d.max.label)}</div></div>
    <div class="tile"><div class="tk">本週最低</div><div class="tv mono" data-n="${d.min && d.min.mri}">${f1(d.min && d.min.mri)}</div><div class="ts">${esc(d.min && d.min.label)}</div></div>
  </div>
  <div id="s-bars"><div class="sec mono">— 六大資產近 5 日漲跌</div>${bars}</div>
  <div id="s-note"><div class="note">${esc(d.note)}</div></div>
  <div class="cta" id="s-cta">
    <div><div class="cta-main">看完整指數 → 回覆<b>「MRI」</b></div><div class="cta-sub mono">momowinwin.com/MOMO_FinSphere</div></div>
    <div class="cta-arrow mono">↗</div>
  </div>
  <div class="foot" id="s-foot">
    <div>明哲MOMO｜MOMO雙贏策略<br>數據至 ${esc(d.dataDate)}</div>
    <div style="text-align:right">${locked ? '鎖頭＝指數版已更新・' : ''}${unlocked ? '金框＝指數版（基金淨值未公布）<br>' : ''}點的顏色＝當天燈號<br>市場觀察，非投資建議</div>
  </div>
</div>${opts.anim ? weeklyAnim(d) : ''}</body></html>`;
  return html;
}

function weeklyAnim(d) {
  return `<script>
(function(){
  const clamp=(x)=>Math.max(0,Math.min(1,x)), seg=(t,a,b)=>clamp((t-a)/(b-a)), eo=(x)=>1-Math.pow(1-x,3);
  const back=(x)=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);};
  const $=(q)=>document.querySelector(q), $$=(q)=>[...document.querySelectorAll(q)];
  const FAST=${['high','extreme'].includes(d.level)};
  const rv=$('#rv'), W=+rv.getAttribute('width');
  const dots=$$('.wd').map(g=>({g,i:+g.dataset.i,x:+g.dataset.x,y:+g.dataset.y}));
  const tv=$$('.tv').map(e=>({e,n:+e.dataset.n}));
  const bb=$$('.bb').map(e=>({e,w:+e.dataset.w}));
  const fade=(id,a,b,t,dy)=>{const e=$(id);if(!e)return;const p=eo(seg(t,a,b));e.style.opacity=p;e.style.transform='translateY('+((1-p)*(dy||30))+'px)';};
  window.setT=function(t){
    $('#glowlayer').style.opacity=eo(seg(t,0,1.0));
    fade('#s-head',0.1,0.6,t,-20);
    // 走勢線由左往右畫出，點依序彈出
    const p=eo(seg(t,0.5,2.3)); rv.setAttribute('width',(W*p).toFixed(1));
    dots.forEach(o=>{const st=0.5+1.8*(o.x/W)-0.1; const q=seg(t,st,st+0.4); const s=q<=0?0:back(q);
      o.g.setAttribute('transform','translate('+o.x+' '+o.y+') scale('+s.toFixed(3)+') translate('+(-o.x)+' '+(-o.y)+')');});
    $$('.lk').forEach(g=>{const x=+g.dataset.x,y=+g.dataset.y,q=seg(t,2.2,2.7),s=q<=0?0:back(q);
      g.setAttribute('transform','translate('+x+' '+y+') scale('+s.toFixed(3)+') translate('+(-x)+' '+(-y)+')');
      const gl=g.querySelector('.lk-glow'); const pul=t>2.7?0.5+0.5*Math.sin((t-2.7)*Math.PI*1.4):0; gl.setAttribute('r',(42+pul*10).toFixed(1)); gl.setAttribute('fill-opacity',(0.08+pul*0.14).toFixed(3));});
    $$('.lk-line').forEach(l=>{l.style.opacity=seg(t,2.0,2.4);});
    fade('#s-tiles',2.2,2.8,t);
    tv.forEach(o=>{o.e.textContent=(o.n*eo(seg(t,2.2,3.2))).toFixed(1);});
    fade('#s-bars',2.9,3.4,t);
    bb.forEach((o,i)=>{o.e.style.width=(o.w*eo(seg(t,3.0+i*0.08,3.7+i*0.08))).toFixed(1)+'px';});
    fade('#s-note',3.8,4.4,t);
    fade('#s-cta',4.3,4.9,t);
    fade('#s-foot',4.6,5.2,t,10);
    if(FAST){const dt=t-5.0; const f=dt<0?0:Math.exp(-dt/0.9); const bar=$('.bar'); bar.style.height=(12+f*28)+'px'; bar.style.boxShadow='0 0 '+(f*60)+'px ${(LEVELS[d.level]||LEVELS.mid).color}';}
  };
  window.setT(0);
})();
</script>`;
}

export const SAMPLE_WEEKLY = {
  type: 'weekly', postDate: '2026-12-13', weekday: 'SUN', dataDate: '2026-12-10', range: '12/07–12/10',
  days: [
    { label: '一', date: '2026-12-07', mri: 68.3, level: 'elevated' },
    { label: '二', date: '2026-12-08', mri: 63.4, level: 'elevated' },
    { label: '三', date: '2026-12-09', mri: 63.4, level: 'elevated' },
    { label: '四', date: '2026-12-10', mri: 83.8, level: 'high' },
    { label: '五', date: '2026-12-11', mri: null, level: null }
  ],
  avg: 69.7, prevAvg: 17.3, max: { mri: 83.8, label: '週四・高度共振' }, min: { mri: 63.4, label: '週二・共振升高' },
  level: 'high', label: '高度共振', note: '共振比上週大幅升溫，週四高點 83.8。',
  assets: SAMPLE.assets
};

export const SAMPLE_WEEKLY_REVEAL = {
  ...SAMPLE_WEEKLY, postDate: '2026-12-20', weekday: 'SUN', reveal: true, dataDate: '2026-12-17', range: '12/14–12/18',
  days: [
    { label: '一', date: '2026-12-14', mri: 90.1, level: 'high' },
    { label: '二', date: '2026-12-15', mri: 93.8, level: 'high' },
    { label: '三', date: '2026-12-16', mri: 94.9, level: 'high' },
    { label: '四', date: '2026-12-17', mri: 75.2, level: 'elevated' },
    { label: '五', date: '2026-12-18', mri: 59.4, level: 'mid', idx: true }
  ],
  avg: 88.5, prevAvg: 74.2, max: { mri: 94.9, label: '週三・高度共振' }, min: { mri: 75.2, label: '週四・共振升高' },
  level: 'elevated', label: '共振升高', note: '週五指數版 59.4，共振降溫到一般波動。'
};
