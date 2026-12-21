// Generates a/b/c index.html from copy.mjs. Run: node build.mjs
import { COPY } from './copy.mjs';
import { writeFileSync } from 'node:fs';
const L = o => `<span lang="en">${o.en}</span><span lang="zh-Hant">${o.zh}</span>`;
const T = k => L(COPY[k]);

// ---------- cups ----------
const SHAPES = {
  drip: { empty: 72, full: 12, steamY: 40, clip: 'M52 94 L108 94 L103 168 Q80 176 57 168 Z', ly: 94,
    art: '<path class="ol" d="M36 44 H124 L100 84 H60 Z"/><path class="ol" d="M62 84 V92 M98 84 V92"/><path class="ol" d="M52 94 L108 94 L103 168 Q80 176 57 168 Z"/>' },
  americano: { empty: 92, full: 10, steamY: 68, clip: 'M34 80 H116 V134 Q116 172 75 172 Q34 172 34 134 Z', ly: 80,
    art: '<path class="ol" d="M34 80 H116 V134 Q116 172 75 172 Q34 172 34 134 Z"/><path class="ol" d="M116 94 h12 q14 0 14 20 q0 20 -14 20 h-12"/>' },
  specialty: { empty: 68, full: 22, steamY: 38, clip: 'M40 42 H120 L90 102 V108 L120 170 H40 L70 108 V102 Z', ly: 100,
    art: '<path class="ol" d="M40 42 H120 L90 102 V108 L120 170 H40 L70 108 V102 Z"/><path class="ol" d="M66 100 H94"/>' }
};
function cup(id, rl) {
  const s = SHAPES[id];
  const steam = [62, 80, 98].map(x => `<path d="M${x} ${s.steamY} q-7 -9 0 -18 q7 -9 0 -18"/>`).join('');
  return `<svg class="cupsvg ${rl}" viewBox="0 0 160 190" aria-hidden="true" style="--empty:${s.empty}px;--full:${s.full}px">
<defs><clipPath id="clip-${id}"><path d="${s.clip}"/></clipPath></defs>
<g class="steam">${steam}</g>
<g class="art"><path class="glass" d="${s.clip}"/><g clip-path="url(#clip-${id})"><rect class="liquid" x="20" y="${s.ly}" width="130" height="100"/></g>${s.art}</g></svg>`;
}

// ---------- shared parts ----------
const tierCard = (t, i) => `<article class="tier t-${t.id}">
<label class="cup">${cup(t.id, 'r' + (i + 1))}<span class="pick"><input type="radio" name="size" id="s-${t.id}"${i === 0 ? ' checked' : ''}><span class="nm">${L(t.name)}</span><span class="sz">${L(t.size)}</span></span></label>
<div class="info"><span class="badge">${T('selected')}</span>
<p class="roast"><i class="dot"></i>${T(t.roast)}</p>
<h3 class="tag">${L(t.tag)}</h3>
<p class="price"><span class="amt"><span class="pm">${t.price}</span><span class="pa">${t.annual}</span></span> <span class="per"><span class="pm">${T('perMo')}</span><span class="pa">${T('perYear')} · <em class="prop">${T('proposed')}</em></span></span></p>
<div class="pass"><p class="pt">${T('passTitle')}</p><p class="stamps" aria-hidden="true">${'<i class="st"></i>'.repeat(10)}${'<i class="st free"></i>'.repeat(2)}</p><p class="ps">${T('passSub')} <b>${T('passFree')}</b></p></div>
<p class="lead">${T('whatsIn')}</p>
<ul>${t.features.map(f => `<li>${L(f)}</li>`).join('')}</ul>
<a class="cta" href="#checkout-${t.id}">${T('cta')}<span class="sr"> – ${COPY.tiers[i].name.en}</span></a></div></article>`;
const tiers = () => `<div class="tiers" role="radiogroup">${COPY.tiers.map(tierCard).join('')}</div>`;
const seg = (cls, label, name, items) => `<fieldset class="seg ${cls}"><legend class="sr">${label}</legend>${items.map(([id, txt, chk]) => `<label><input type="radio" name="${name}" id="${id}"${chk ? ' checked' : ''}>${txt}</label>`).join('')}</fieldset>`;
const langSw = () => seg('lang', T('language'), 'lang', [['l-en', 'EN', 1], ['l-zh', '中文']]);
const billSw = () => seg('bill', T('billing'), 'bill', [['b-monthly', T('monthly'), 1], ['b-annual', T('annual')]]);
const summary = () => `<div class="sum" role="status">${COPY.tiers.map(t => `<div class="sum-item sum-${t.id}"><span class="sl">${T('yourCup')}:</span> <b>${L(t.name)}</b> <span class="sp"><span class="pm">${t.price}${L(COPY.perMo)}</span><span class="pa">${t.annual}${L(COPY.perYear)} · ${T('proposed')}</span></span> <a class="cta" href="#checkout-${t.id}">${T('checkout')}</a></div>`).join('')}</div>`;
const roastBar = () => `<div class="roastbar"><p class="rl">${T('roastScale')}</p><div class="bar" aria-hidden="true"></div><ul><li><i class="dot r1"></i>${T('roast1')} · Drip</li><li><i class="dot r2"></i>${T('roast2')} · Americano</li><li><i class="dot r3"></i>${T('roast3')} · Specialty</li></ul></div>`;
const roaster = () => `<section class="roaster"><h2>${T('roasterTitle')}</h2><p>${T('roasterText')}</p><p><a class="mail" href="mailto:hello@harborclaw.ai">${T('roasterCta')}</a></p></section>`;
const note = () => `<p class="note"><span class="pm">${T('note')}</span><span class="pa">${T('passNote')}</span></p>`;
const foot = () => `<footer class="foot">${T('mock')}</footer>`;
const roughFilter = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter></svg>`;
const glowFilter = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>`;

// ---------- base CSS ----------
const BASE = `
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 var(--body);-webkit-text-size-adjust:100%}
a{color:inherit}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
[lang="zh-Hant"]{display:none}
:root:has(#l-zh:checked) [lang="en"]{display:none}
:root:has(#l-zh:checked) [lang="zh-Hant"]{display:inline}
.pa{display:none}
:root:has(#b-annual:checked) .pm{display:none}
:root:has(#b-annual:checked) .pa{display:inline}
.sum-item{display:none}
:root:has(#s-drip:checked) .sum-drip,:root:has(#s-americano:checked) .sum-americano,:root:has(#s-specialty:checked) .sum-specialty{display:flex}
.seg{display:inline-flex;border:0;margin:0;padding:0;border-radius:var(--r)}
.seg label{position:relative;cursor:pointer;padding:.35rem .9rem;border:1px solid var(--line);margin-left:-1px;font-size:.9rem;display:inline-block}
.seg label:first-of-type{margin-left:0}
.seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.seg label:has(:checked){background:var(--accent);color:var(--onaccent);border-color:var(--accent)}
.seg label:has(:focus-visible){outline:3px solid var(--focus);outline-offset:2px;z-index:2}
.tiers{display:grid;gap:1.25rem;grid-template-columns:1fr}
@media(min-width:900px){.tiers{grid-template-columns:repeat(3,1fr)}}
.tier{position:relative;display:flex;flex-direction:column}
.cupsvg{width:100%;max-width:190px;height:auto;display:block;margin:0 auto;overflow:visible}
.ol{fill:none;stroke:var(--ink);stroke-width:var(--sw);stroke-linecap:round;stroke-linejoin:round}
.glass{fill:var(--glass)}
.r1{--roast:var(--roast-1)}.r2{--roast:var(--roast-2)}.r3{--roast:var(--roast-3)}
.liquid{fill:var(--roast);transform:translateY(var(--empty));transition:transform 600ms cubic-bezier(.2,.7,.3,1)}
.cup:has(:checked) .liquid{transform:translateY(var(--full))}
.steam path{fill:none;stroke:var(--steam);stroke-width:2.4;stroke-linecap:round;stroke-dasharray:14 26;opacity:0;transition:opacity .3s}
.steam path:nth-child(2){animation-delay:-.8s!important}.steam path:nth-child(3){animation-delay:-1.6s!important}
.cup:hover .steam path,.cup:has(:checked) .steam path{opacity:.85;animation:steam 2.4s linear infinite}
@keyframes steam{to{stroke-dashoffset:-80}}
.cup{display:block;cursor:pointer;padding:.75rem .5rem .25rem}
.cup:has(:focus-visible){outline:3px solid var(--focus);outline-offset:3px}
.pick{display:flex;gap:.5rem;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:.4rem}
.pick input{accent-color:var(--accent);width:1.25rem;height:1.25rem;margin:0}
.nm{font-weight:700;font-size:1.15rem}.sz{color:var(--muted);font-size:.9rem}
.info{padding:0 1.1rem 1.25rem;display:flex;flex-direction:column;flex:1}
.badge{display:none;align-self:flex-start;font-size:.78rem;font-weight:700;padding:.1rem .6rem;border-radius:99px;background:var(--accent);color:var(--onaccent);margin-bottom:.4rem}
.tier:has(input:checked) .badge{display:inline-block}
.roast{display:flex;align-items:center;gap:.5rem;margin:0;font-size:.85rem;color:var(--muted)}
.dot{display:inline-block;width:.8rem;height:.8rem;border-radius:50%;background:var(--roast);border:1px solid var(--ink)}
.tag{margin:.2rem 0 .3rem;font-size:1.1rem}
.price{margin:.1rem 0 .6rem}.amt{font-size:2.3rem;font-weight:700;line-height:1}.per{color:var(--muted);font-size:.9rem}
.lead{margin:.2rem 0;font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
ul{margin:.2rem 0 1rem;padding-left:1.1rem}li{margin:.25rem 0}
.cta{display:inline-block;margin-top:auto;text-align:center;padding:.6rem 1.1rem;border:2px solid var(--accent);color:var(--accent);background:transparent;text-decoration:none;font-weight:700;border-radius:var(--r)}
.cta:hover{background:var(--accent);color:var(--onaccent)}
.tier:has(input:checked) .tier .cta,.tier:has(input:checked) .cta{background:var(--accent);color:var(--onaccent)}
.cta:focus-visible,.mail:focus-visible,a:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.sum{margin:1.25rem 0;min-height:3.2rem}
.sum-item{align-items:center;gap:.6rem 1rem;flex-wrap:wrap;padding:.7rem 1rem;border:1px solid var(--line);border-radius:var(--r)}
.sum-item .cta{margin:0 0 0 auto}
.roastbar .bar{height:.7rem;border-radius:99px;background:linear-gradient(90deg,var(--roast-1),var(--roast-2),var(--roast-3));border:1px solid var(--ink)}
.roastbar ul{list-style:none;padding:0;margin:.5rem 0 0;display:flex;justify-content:space-between;gap:.5rem 1rem;flex-wrap:wrap;font-size:.85rem}
.roastbar li{display:flex;align-items:center;gap:.4rem;margin:0}.roastbar .dot{background:var(--roast)}
.rl{margin:0 0 .4rem;font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.dot.r1,.t-drip .dot{--roast:var(--roast-1)}.dot.r2,.t-americano .dot{--roast:var(--roast-2)}.dot.r3,.t-specialty .dot{--roast:var(--roast-3)}
.pass{display:none;margin:0 0 .6rem;padding:.5rem .6rem;border:1px dashed var(--accent);border-radius:var(--r)}
:root:has(#b-annual:checked) .pass{display:block}
.pass p{margin:0}.pt{font-weight:700;font-size:.9rem}.ps{font-size:.8rem;color:var(--muted)}.ps b{color:var(--fg)}
.stamps{display:flex;gap:.25rem;flex-wrap:wrap;margin:.4rem 0!important}
.t-drip{--roast:var(--roast-1)}.t-americano{--roast:var(--roast-2)}.t-specialty{--roast:var(--roast-3)}
.st{width:1.05rem;height:1.05rem;border-radius:50%;background:var(--roast);border:1px solid var(--ink)}
.st.free{background:transparent;border:2px dashed var(--accent)}
.prop{font-style:normal;font-size:.75rem;border:1px solid var(--muted);border-radius:99px;padding:0 .45rem}
.note{color:var(--muted);font-size:.9rem;margin:.5rem 0}
.roaster h2{margin:0 0 .4rem}.roaster p{margin:.3rem 0;max-width:60ch}
.mail{font-weight:700}
.foot{padding:1.5rem 1rem;text-align:center;font-size:.8rem;color:var(--muted)}
h1,h2,h3{font-family:var(--display);margin:0}
@media(prefers-reduced-motion:reduce){
 *{animation:none!important;transition:none!important}
 .steam path{stroke-dasharray:none}
 .cup:has(:checked) .steam path{opacity:.7}
 .cup:hover:not(:has(:checked)) .steam path{opacity:0}
}`;

// ---------- A: Cafe menu board ----------
const CSS_A = `
:root{--bg:#c9a773;--fg:#2e1d10;--muted:#5a4330;--display:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;--body:Georgia,"Iowan Old Style",serif;--accent:#f4c95d;--onaccent:#231709;--line:#8a6a46;--focus:#fff3b0;--r:4px;--sw:2.6;--ink:#f3eddc;--glass:rgba(255,255,255,.07);--steam:#f3eddc;--roast-1:#e0aa63;--roast-2:#a8622f;--roast-3:#6a3a1f}
body{background:var(--bg) repeating-linear-gradient(97deg,rgba(90,60,25,.07) 0 2px,transparent 2px 7px)}
.app{max-width:1180px;margin:0 auto;padding:1rem}
.top{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;padding:.25rem .25rem 1rem}
.brand{font:700 1.3rem var(--display);letter-spacing:.04em}
.top .seg label{border-color:#2e1d10;color:#2e1d10}.top .seg label:has(:checked){background:#2e1d10;color:#f3eddc;border-color:#2e1d10}
.top .seg{--focus:#2e1d10}
.board{background:#1f2a26;color:#f3eddc;border:14px solid #6b4a2b;border-radius:6px;box-shadow:inset 0 0 60px rgba(0,0,0,.45),0 8px 0 #4a3219;padding:1.5rem 1.25rem 1rem;--muted:#cfc7b0;--line:#6e7a72}
.board h1{font-size:clamp(2.1rem,6vw,3.6rem);text-align:center;font-weight:700;color:#f3eddc}
.board .sub{text-align:center;max-width:56ch;margin:.5rem auto 1rem;color:#e6dfc9}
.kicker{text-align:center;color:var(--accent);letter-spacing:.2em;text-transform:uppercase;font-size:.8rem;margin:0 0 .4rem}
.ctr{text-align:center;margin:.75rem 0 1.25rem}
.board .tier{border:2px dashed rgba(243,237,220,.5);border-radius:10px;background:rgba(255,255,255,.025);transition:background .3s}
.board .tier:has(input:checked){border:2px solid var(--accent);background:rgba(244,201,93,.08)}
.board .cupsvg .art{filter:url(#rough)}
.board .price{display:flex;align-items:baseline;gap:.5rem;border-bottom:3px dotted rgba(243,237,220,.45);padding-bottom:.4rem}
.board .amt{color:var(--accent);margin-left:auto;order:2}.board .per{order:3}
.board .price::before{content:"";}
.board .tag{font-style:italic;font-weight:400}
.board .lead{color:var(--accent)}
.board .sum-item{border:2px dashed rgba(243,237,220,.5)}
.board .roastbar{margin-top:1.25rem}
.board .roastbar .bar{border-color:#f3eddc}
.board .roastbar .dot{border-color:#f3eddc}
.meter{display:flex;gap:.6rem;align-items:center;justify-content:center;flex-wrap:wrap;margin:1rem 0 .25rem;font-size:.95rem;color:#e6dfc9}
.meter b{font:700 1.6rem var(--display);color:var(--accent)}
.meter .demo{border:1px dashed #cfc7b0;border-radius:99px;padding:0 .6rem;font-size:.75rem;text-transform:uppercase;letter-spacing:.1em}
.kraft{margin:1.5rem .25rem 0;padding:1.25rem 1.5rem;border:2px dashed #5a4330;border-radius:6px;background:rgba(255,240,205,.28)}
.kraft .mail{color:#2e1d10}
.foot{color:#4a3622}
.note{text-align:center;color:#cfc7b0}`;
const pageA = () => `<div class="app">${roughFilter}
<header class="top"><span class="brand">${T('brand')} ☕</span>${langSw()}</header>
<main><section class="board"><p class="kicker">${T('kicker')}</p><h1>${T('title')}</h1><p class="sub">${T('sub')}</p>
<div class="ctr">${billSw()}</div>${tiers()}${note()}${summary()}${roastBar()}
<div class="meter"><span>${T('meterA')}</span><b>128</b><span class="demo">${T('demoLabel')}</span></div></section>
${roaster().replace('<section class="roaster">', '<section class="roaster kraft">')}</main>${foot()}</div>`;

// ---------- B: Specialty roaster lab ----------
const CSS_B = `
:root{--bg:#faf9f6;--fg:#1b1b1b;--muted:#5b5b57;--display:-apple-system,BlinkMacSystemFont,"Helvetica Neue","Segoe UI",Arial,sans-serif;--body:-apple-system,BlinkMacSystemFont,"Helvetica Neue","Segoe UI",Arial,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--accent:#b0401a;--onaccent:#fff;--line:#d9d6cf;--focus:#0b57d0;--r:0;--sw:1.4;--ink:#1b1b1b;--glass:rgba(27,27,27,.03);--steam:#6b6b66;--roast-1:#d9a54f;--roast-2:#9c592a;--roast-3:#4a2a1a}
.app{max-width:1240px;margin:0 auto;padding:0 1.25rem}
.top{display:flex;justify-content:space-between;align-items:center;padding:1rem 0;border-bottom:1px solid var(--line);gap:1rem;flex-wrap:wrap}
.brand{font:600 .9rem var(--mono);letter-spacing:.14em;text-transform:uppercase}
.hero{display:grid;gap:1rem 3rem;padding:2.5rem 0 1rem;grid-template-columns:1fr;align-items:end}
@media(min-width:900px){.hero{grid-template-columns:1.2fr 1fr}}
.kicker{font:500 .78rem var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin:0 0 .6rem}
h1{font-size:clamp(2.2rem,6vw,4.4rem);font-weight:300;letter-spacing:-.03em;line-height:1.02}
.sub{color:var(--muted);max-width:46ch;margin:0 0 .75rem}
.chart{margin:1rem 0 .25rem}
.chart svg{width:100%;height:150px;display:block;border-bottom:1px solid var(--fg)}
.chart .grid{stroke:var(--line);stroke-width:1;vector-effect:non-scaling-stroke}
.chart .curve{fill:none;stroke:url(#curveg);stroke-width:3;vector-effect:non-scaling-stroke}
.chart .mk{stroke:var(--fg);stroke-width:1;stroke-dasharray:3 4;vector-effect:non-scaling-stroke}
.chart .roastbar ul{display:grid;grid-template-columns:repeat(3,1fr);font:500 .78rem var(--mono);margin-top:.35rem}
.chart .roastbar .bar,.chart .rl{display:none}
.chart .roastbar li{align-items:flex-start;flex-direction:column;gap:.15rem;padding-left:.5rem;border-left:1px solid var(--fg)}
.chart .roastbar li:nth-child(2),.chart .roastbar li:nth-child(3){}
.tiers{gap:0;border-top:1px solid var(--fg);margin-top:1.5rem}
.tier{border-bottom:1px solid var(--line);background:transparent}
@media(min-width:900px){.tier{border-right:1px solid var(--line);border-bottom:0}.tier:last-child{border-right:0}}
.tier::before{content:attr(data-i);position:absolute;top:.8rem;left:1rem;font:500 .75rem var(--mono);color:var(--muted)}
.tier:has(input:checked){background:#fff;box-shadow:inset 0 3px 0 var(--accent)}
.tier .price{font-feature-settings:"tnum"}.amt{font-weight:300;font-size:2.8rem;letter-spacing:-.03em}
.lead,.rl,.roast{font-family:var(--mono)}
.cta{border-width:1px}
.badge{font-family:var(--mono);border-radius:0}
.sum-item{background:#fff}
.notebar{display:flex;gap:1rem;justify-content:space-between;align-items:center;flex-wrap:wrap}
.roaster{margin:2rem 0 0;padding:1.25rem 0;border-top:1px solid var(--fg);display:grid;gap:.25rem 3rem;grid-template-columns:1fr}
@media(min-width:900px){.roaster{grid-template-columns:1fr 2fr}}
.roaster h2{font:600 .9rem var(--mono);letter-spacing:.14em;text-transform:uppercase}`;
const pageB = () => {
  const ti = tiers().replace(/<article class="tier t-(\w+)">/g, (m, id) => `<article class="tier t-${id}" data-i="0${COPY.tiers.findIndex(t => t.id === id) + 1}">`);
  return `<div class="app"><header class="top"><span class="brand">${T('brand')} / lab</span>${langSw()}</header>
<main><section class="hero"><div><p class="kicker">${T('kicker')}</p><h1>${T('title')}</h1></div><div><p class="sub">${T('sub')}</p>${billSw()}</div></section>
<section class="chart"><svg viewBox="0 0 900 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="curveg"><stop offset="0" stop-color="#d9a54f"/><stop offset=".5" stop-color="#9c592a"/><stop offset="1" stop-color="#4a2a1a"/></linearGradient></defs>
<path class="grid" d="M0 37H900M0 75H900M0 112H900"/><path class="mk" d="M150 0V150M450 0V150M750 0V150"/><path class="curve" d="M0 140C120 130 160 60 250 48S480 30 560 40 760 70 900 20"/></svg>${roastBar()}</section>
${ti}${note()}${summary()}${roaster()}</main>${foot()}</div>`;
};

// ---------- C: Night shift radar ----------
const CSS_C = `
:root{--bg:#090c10;--fg:#d7dee7;--muted:#97a5b5;--display:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--body:ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;--accent:#ffb347;--onaccent:#1a1005;--line:#26323f;--focus:#7fd4ff;--r:2px;--sw:2;--ink:#ffcf8a;--glass:rgba(255,179,71,.06);--steam:#ffd9a0;--roast-1:#f0b25a;--roast-2:#c0702f;--roast-3:#8c4a22}
body{background:var(--bg);font-size:15px}
body::after{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 4px)}
.app{max-width:1200px;margin:0 auto;padding:1rem 1.25rem;position:relative}
.top{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.brand{color:var(--accent);font-weight:700;letter-spacing:.08em}
.brand::before{content:"// ";color:var(--muted)}
.hero{position:relative;padding:3rem 0 1.5rem;overflow:hidden;isolation:isolate}
.radar{position:absolute;right:-8%;top:-30%;width:min(640px,120vw);aspect-ratio:1;border-radius:50%;z-index:-1;opacity:.5;
 background:repeating-radial-gradient(circle,transparent 0 56px,rgba(255,179,71,.18) 56px 57px);-webkit-mask-image:linear-gradient(#000 55%,transparent 92%);mask-image:linear-gradient(#000 55%,transparent 92%)}
.radar::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,179,71,.35),transparent 28%);animation:sweep 9s linear infinite}
.radar::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 49.8%,rgba(255,179,71,.2) 50%,transparent 50.2%),linear-gradient(0deg,transparent 49.8%,rgba(255,179,71,.2) 50%,transparent 50.2%)}
@keyframes sweep{to{transform:rotate(360deg)}}
.kicker{color:var(--accent);margin:0 0 .5rem;font-size:.85rem;letter-spacing:.14em;text-transform:uppercase}
h1{font-size:clamp(2rem,6vw,3.8rem);line-height:1.05;text-shadow:0 0 28px rgba(255,179,71,.35);max-width:14ch}
.sub{color:var(--muted);max-width:50ch}
.meter{display:inline-flex;gap:.6rem;align-items:baseline;flex-wrap:wrap;border:1px solid var(--line);padding:.4rem .8rem;margin:.5rem 0 1rem;background:rgba(9,12,16,.8)}
.meter b{color:var(--accent);font-size:1.2rem}.meter .demo{color:var(--onaccent);background:var(--accent);padding:0 .4rem;font-size:.72rem;text-transform:uppercase}
.tier{background:#0f141a;border:1px solid var(--line);transition:border-color .3s,box-shadow .3s}
.tier::before,.tier::after{content:"";position:absolute;width:14px;height:14px;border:2px solid var(--accent);opacity:.5}
.tier::before{top:-1px;left:-1px;border-right:0;border-bottom:0}.tier::after{bottom:-1px;right:-1px;border-left:0;border-top:0}
.tier:has(input:checked){border-color:var(--accent);box-shadow:0 0 0 1px var(--accent),0 0 32px rgba(255,179,71,.18)}
.tier:has(input:checked)::before,.tier:has(input:checked)::after{opacity:1}
.cupsvg .art{filter:url(#glow)}
.amt{color:var(--accent);text-shadow:0 0 14px rgba(255,179,71,.4)}
.badge{border-radius:0;font-weight:700}
.badge::before{content:"[ "}.badge::after{content:" ]"}
.sum-item{background:#0f141a}
.roastbar{margin:1.5rem 0}
.note{color:var(--muted)}
.roaster{margin-top:1.5rem;padding:1rem 1.25rem;border:1px dashed var(--line)}
.roaster h2{font-size:1rem;color:var(--accent)}
.roaster h2::before{content:"> "}
.mail{color:var(--accent)}
@media(prefers-reduced-motion:reduce){.radar::before{animation:none}}`;
const pageC = () => `<div class="app">${glowFilter}
<header class="top"><span class="brand">${T('brand')}</span>${langSw()}</header>
<main><section class="hero"><div class="radar" aria-hidden="true"></div><p class="kicker">${T('kicker')}</p><h1>${T('title')}</h1><p class="sub">${T('sub')}</p>
<div class="meter"><span>${T('meterC')}</span><b>${T('meterCval')}</b><span class="demo">${T('demoLabel')}</span></div><div>${billSw()}</div></section>
${tiers()}${note()}${summary()}${roastBar()}${roaster()}</main>${foot()}</div>`;

const doc = (title, css, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>${BASE}${css}</style></head>
<body>${body}</body></html>
`;
writeFileSync('a/index.html', doc('HarborClaw · A Café menu board', CSS_A, pageA()));
writeFileSync('b/index.html', doc('HarborClaw · B Roaster lab', CSS_B, pageB()));
writeFileSync('c/index.html', doc('HarborClaw · C Night shift radar', CSS_C, pageC()));
console.log('built');
