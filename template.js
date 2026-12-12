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
