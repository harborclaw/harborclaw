// Final coffee page = B (roaster lab) base + A hand-drawn cups. Run: node build.mjs  (copy lives in copy.mjs)
import { COPY } from './copy.mjs';
import { writeFileSync } from 'node:fs';
const L = o => `<span lang="en">${o.en}</span><span lang="zh-Hant">${o.zh}</span>`;
const T = k => L(COPY[k]);

const SHAPES = {
  drip: { empty: 72, full: 12, steamY: 40, clip: 'M52 94 L108 94 L103 168 Q80 176 57 168 Z', ly: 94,
    art: '<path class="ol" d="M36 44 H124 L100 84 H60 Z"/><path class="ol" d="M62 84 V92 M98 84 V92"/><path class="ol" d="M52 94 L108 94 L103 168 Q80 176 57 168 Z"/>' },
  americano: { empty: 92, full: 10, steamY: 68, clip: 'M34 80 H116 V134 Q116 172 75 172 Q34 172 34 134 Z', ly: 80,
    art: '<path class="ol" d="M34 80 H116 V134 Q116 172 75 172 Q34 172 34 134 Z"/><path class="ol" d="M116 94 h12 q14 0 14 20 q0 20 -14 20 h-12"/>' },
  pourover: { empty: 68, full: 22, steamY: 38, clip: 'M40 42 H120 L90 102 V108 L120 170 H40 L70 108 V102 Z', ly: 100,
    art: '<path class="ol" d="M40 42 H120 L90 102 V108 L120 170 H40 L70 108 V102 Z"/><path class="ol" d="M66 100 H94"/>' }
};
function cup(t, rl) {
  const s = SHAPES[t.id], id = t.id;
  const steam = [62, 80, 98].map(x => `<path d="M${x} ${s.steamY} q-7 -9 0 -18 q7 -9 0 -18"/>`).join('');
  return `<svg class="cupsvg ${rl}" viewBox="0 0 160 190" aria-hidden="true" style="--empty:${s.empty}px;--full:${s.full}px"><title>${t.name.en}</title>
<defs><clipPath id="clip-${id}"><path d="${s.clip}"/></clipPath></defs>
<circle class="halo" cx="80" cy="110" r="72"/>
<g class="steam">${steam}</g>
<g class="art"><path class="glass" d="${s.clip}"/><g clip-path="url(#clip-${id})"><rect class="liquid" x="20" y="${s.ly}" width="130" height="100"/></g>${s.art}</g></svg>`;
}
// small cup icons for the Coffee Pass
const icons = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
<symbol id="mug" viewBox="0 0 32 32"><path class="mi" d="M4 9h18v9q0 8-9 8T4 18z"/><path class="mi" d="M22 12h2.5q3.5 0 3.5 4t-3.5 4H21" fill="none"/></symbol>
<symbol id="gift" viewBox="0 0 32 32"><path class="mi" d="M4 11h18v8q0 8-9 8T4 19z"/><path class="mi" d="M22 14h2.5q3.5 0 3.5 4t-3.5 4H21" fill="none"/><path class="mi bow" d="M13 11C9 5 5 7 7 9.5S13 11 13 11C13 11 19 11.5 19 9.5S17 5 13 11z"/></symbol></defs></svg>`;
const mugs = n => Array.from({ length: n }, () => '<svg class="mg"><use href="#mug"/></svg>').join('');
const gifts = n => Array.from({ length: n }, () => '<svg class="mg gf"><use href="#gift"/></svg>').join('');

const tierCard = (t, i) => `<article class="tier t-${t.id}" data-i="0${i + 1}">
<label class="cup">${cup(t, 'r' + (i + 1))}<span class="pick"><input type="radio" name="size" id="s-${t.id}"${i === 0 ? ' checked' : ''}><span class="nm">${L(t.name)}</span><span class="sz">${L(t.size)}</span></span></label>
<div class="info"><span class="badge">${T('selected')}</span>
<p class="roast"><i class="dot"></i>${T(t.roast)}</p>
<h2 class="tag">${L(t.tag)}</h2>
<p class="price"><span class="amt"><span class="pm">${t.price}</span><span class="pa">${t.annual}</span></span> <span class="per"><span class="pm">${T('perMo')}</span><span class="pa">${T('perYear')} · <em class="prop">${T('proposed')}</em></span></span></p>
<div class="pass"><p class="pt">${T('passTitle')}</p><div class="cups" role="img" aria-label="10 + 2"><span class="row">${mugs(10)}</span><span class="row gifts">${gifts(2)}</span></div><p class="ps">${T('passSub')} <span class="giftchip"><svg class="mg"><use href="#gift"/></svg>${T('passFree')}</span></p></div>
<p class="lead">${T('whatsIn')}</p>
<ul>${t.features.map(f => `<li>${L(f)}</li>`).join('')}</ul></div></article>`;
const tiers = () => `<div class="tiers" role="radiogroup" aria-label="${COPY.title.en}">${COPY.tiers.map(tierCard).join('')}</div>`;
const seg = (cls, label, name, items) => `<fieldset class="seg ${cls}"><legend class="sr">${label}</legend>${items.map(([id, txt, chk]) => `<label><input type="radio" name="${name}" id="${id}"${chk ? ' checked' : ''}>${txt}</label>`).join('')}</fieldset>`;
const langSw = () => seg('lang', T('language'), 'lang', [['l-en', 'EN', 1], ['l-zh', '中文']]);
const billSw = () => seg('bill', T('billing'), 'bill', [['b-monthly', T('monthly'), 1], ['b-annual', T('annual')]]);
// single checkout action: the bar holds the only CTA; cards only select
const summary = () => `<div class="sum" role="status">${COPY.tiers.map(t => `<div class="sum-item sum-${t.id}"><span class="sl">${T('yourCup')}:</span> <b>${L(t.name)}</b> <span class="sp"><span class="pm">${t.price}${L(COPY.perMo)}</span><span class="pa">${t.annual}${L(COPY.perYear)} · ${T('proposed')}</span></span> <a class="cta" href="#checkout-${t.id}">${T('checkout')}</a></div>`).join('')}</div>`;
const roastBar = () => `<div class="roastbar"><ul>${[['r1', 'roast1', 0], ['r2', 'roast2', 1], ['r3', 'roast3', 2]].map(([c, k, i]) => `<li><i class="dot ${c}"></i>${T(k)} · ${COPY.tiers[i].name.en}</li>`).join('')}</ul></div>`;
const roaster = () => `<section class="roaster"><h2>${T('roasterTitle')}</h2><div><p>${T('roasterText')}</p><p><a class="mail" href="mailto:hello@harborclaw.ai">${T('roasterCta')}</a></p></div></section>`;

const CSS = `
:root{
 /* color */
 --c-bg:#faf9f6;--c-surface:#fff;--c-warm:#f6ecd9;--c-ink:#1b1b1b;--c-muted:#5b5b57;--c-line:#d9d6cf;
 --c-accent:#b0401a;--c-on-accent:#fff;--c-focus:#0b57d0;
 --c-roast-1:#d9a54f;--c-roast-2:#9c592a;--c-roast-3:#4a2a1a;
 /* type */
 --font-sans:-apple-system,BlinkMacSystemFont,"Helvetica Neue","Segoe UI",Arial,sans-serif;
 --font-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
 --font-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;
 --fs-xs:.75rem;--fs-sm:.875rem;--fs-md:1rem;--fs-lg:1.15rem;--fs-xl:1.5rem;--fs-2xl:2.8rem;--fs-3xl:clamp(2.2rem,6vw,4.4rem);
 --lh:1.55;--track-label:.14em;
 /* space & shape */
 --sp-1:.25rem;--sp-2:.5rem;--sp-3:.75rem;--sp-4:1rem;--sp-5:1.5rem;--sp-6:2rem;--sp-7:3rem;
 --radius:0;--bw:1px;--page-max:1240px;--stroke:2.4;
}
*{box-sizing:border-box}
body{margin:0;background:var(--c-bg);color:var(--c-ink);font:var(--fs-md)/var(--lh) var(--font-sans);-webkit-text-size-adjust:100%}
a{color:inherit}a:focus-visible{outline:3px solid var(--c-focus);outline-offset:3px}
h1,h2,h3{margin:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
[lang="zh-Hant"]{display:none}
:root:has(#l-zh:checked) [lang="en"]{display:none}
:root:has(#l-zh:checked) [lang="zh-Hant"]{display:inline}
.pa{display:none}
:root:has(#b-annual:checked) .pm{display:none}
:root:has(#b-annual:checked) .pa{display:inline}
.sum-item{display:none}
:root:has(#s-drip:checked) .sum-drip,:root:has(#s-americano:checked) .sum-americano,:root:has(#s-pourover:checked) .sum-pourover{display:flex}
.app{max-width:var(--page-max);margin:0 auto;padding:0 var(--sp-5)}
.top{display:flex;justify-content:space-between;align-items:center;padding:var(--sp-4) 0;border-bottom:var(--bw) solid var(--c-line);gap:var(--sp-4);flex-wrap:wrap}
.brand{font:600 var(--fs-sm) var(--font-mono);letter-spacing:var(--track-label);text-transform:uppercase}
.seg{display:inline-flex;border:0;margin:0;padding:0}
.seg label{position:relative;cursor:pointer;padding:var(--sp-2) var(--sp-4);border:var(--bw) solid var(--c-line);margin-left:-1px;font-size:var(--fs-sm);display:inline-block;background:var(--c-surface)}
.seg label:first-of-type{margin-left:0}
.seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.seg label:has(:checked){background:var(--c-accent);color:var(--c-on-accent);border-color:var(--c-accent)}
.seg label:has(:focus-visible){outline:3px solid var(--c-focus);outline-offset:2px;z-index:2}
.hero{display:grid;gap:var(--sp-4) var(--sp-7);padding:var(--sp-6) 0 var(--sp-4);grid-template-columns:1fr;align-items:end}
@media(min-width:900px){.hero{grid-template-columns:1.2fr 1fr}}
.kicker{font:500 var(--fs-xs) var(--font-mono);letter-spacing:var(--track-label);text-transform:uppercase;color:var(--c-accent);margin:0 0 var(--sp-2)}
h1{font-size:var(--fs-3xl);font-weight:300;letter-spacing:-.03em;line-height:1.02}
.sub{color:var(--c-muted);max-width:46ch;margin:0 0 var(--sp-3)}
.chart{margin:var(--sp-4) 0 var(--sp-1)}
.chart svg{width:100%;height:150px;display:block;border-bottom:var(--bw) solid var(--c-ink)}
.chart .grid{stroke:var(--c-line);stroke-width:1;vector-effect:non-scaling-stroke}
.chart .curve{fill:none;stroke:url(#curveg);stroke-width:3;vector-effect:non-scaling-stroke}
.chart .mk{stroke:var(--c-ink);stroke-width:1;stroke-dasharray:3 4;vector-effect:non-scaling-stroke}
.roastbar ul{list-style:none;padding:0;margin:var(--sp-1) 0 0;display:grid;grid-template-columns:repeat(3,1fr);font:500 var(--fs-xs) var(--font-mono)}
.roastbar li{display:flex;flex-direction:column;gap:var(--sp-1);padding-left:var(--sp-2);border-left:var(--bw) solid var(--c-ink);margin:0}
.dot{display:inline-block;width:.8rem;height:.8rem;border-radius:50%;background:var(--roast);border:1px solid var(--c-ink)}
.dot.r1,.t-drip{--roast:var(--c-roast-1)}.dot.r2,.t-americano{--roast:var(--c-roast-2)}.dot.r3,.t-pourover{--roast:var(--c-roast-3)}
.tiers{display:grid;grid-template-columns:1fr;border-top:var(--bw) solid var(--c-ink);margin-top:var(--sp-5)}
@media(min-width:900px){.tiers{grid-template-columns:repeat(3,1fr)}.tier{border-right:var(--bw) solid var(--c-line);border-bottom:0!important}.tier:last-child{border-right:0}}
.tier{position:relative;display:flex;flex-direction:column;border-bottom:var(--bw) solid var(--c-line)}
.tier::before{content:attr(data-i);position:absolute;top:var(--sp-3);left:var(--sp-4);font:500 var(--fs-xs) var(--font-mono);color:var(--c-muted)}
.tier:has(input:checked){background:var(--c-surface);box-shadow:inset 0 3px 0 var(--c-accent)}
.cup{display:block;cursor:pointer;padding:var(--sp-4) var(--sp-2) var(--sp-1)}
.cup:has(:focus-visible){outline:3px solid var(--c-focus);outline-offset:-3px}
.cupsvg{width:100%;max-width:190px;height:auto;display:block;margin:0 auto;overflow:visible}
.halo{fill:var(--c-warm)}
.ol{fill:none;stroke:var(--c-ink);stroke-width:var(--stroke);stroke-linecap:round;stroke-linejoin:round}
.art{filter:url(#rough)}
.glass{fill:rgba(255,255,255,.55)}
.r1{--roast:var(--c-roast-1)}.r2{--roast:var(--c-roast-2)}.r3{--roast:var(--c-roast-3)}
.liquid{fill:var(--roast);transform:translateY(var(--empty));transition:transform 600ms cubic-bezier(.2,.7,.3,1)}
.cup:has(:checked) .liquid{transform:translateY(var(--full))}
.steam path{fill:none;stroke:var(--c-muted);stroke-width:2.4;stroke-linecap:round;stroke-dasharray:14 26;opacity:0;transition:opacity .3s}
.steam path:nth-child(2){animation-delay:-.8s!important}.steam path:nth-child(3){animation-delay:-1.6s!important}
.cup:hover .steam path,.cup:has(:checked) .steam path{opacity:.85;animation:steam 2.4s linear infinite}
@keyframes steam{to{stroke-dashoffset:-80}}
.pick{display:flex;gap:var(--sp-2);align-items:center;justify-content:center;flex-wrap:wrap;margin-top:var(--sp-2)}
.pick input{accent-color:var(--c-accent);width:1.25rem;height:1.25rem;margin:0}
.nm{font-weight:700;font-size:var(--fs-lg)}.sz{color:var(--c-muted);font-size:var(--fs-sm)}
.info{padding:0 var(--sp-4) var(--sp-5);display:flex;flex-direction:column;flex:1}
.badge{display:none;align-self:flex-start;font:700 var(--fs-xs) var(--font-mono);padding:.1rem var(--sp-2);background:var(--c-accent);color:var(--c-on-accent);margin-bottom:var(--sp-2)}
.tier:has(input:checked) .badge{display:inline-block}
.roast{display:flex;align-items:center;gap:var(--sp-2);margin:0;font:var(--fs-sm) var(--font-mono);color:var(--c-muted)}
.tag{margin:var(--sp-1) 0;font:italic 400 var(--fs-xl)/1.2 var(--font-serif)}
:root:has(#l-zh:checked) .tag{font-style:normal;font-family:var(--font-sans);font-weight:600;font-size:var(--fs-lg)}
.price{margin:var(--sp-1) 0 var(--sp-3)}.amt{font-size:var(--fs-2xl);font-weight:300;letter-spacing:-.03em;line-height:1;font-feature-settings:"tnum"}
.per{color:var(--c-muted);font-size:var(--fs-sm)}
.prop{font-style:normal;font-size:var(--fs-xs);border:1px solid var(--c-muted);border-radius:99px;padding:0 var(--sp-2)}
.pass{display:none;margin:0 0 var(--sp-3);padding:var(--sp-3);background:var(--c-warm);border:1px dashed var(--c-roast-2)}
:root:has(#b-annual:checked) .pass{display:block}
.pass p{margin:0}.pt{font-weight:700;font-size:var(--fs-sm)}
.cups{display:flex;flex-direction:column;gap:var(--sp-1);margin:var(--sp-2) 0}
.row{display:grid;grid-template-columns:repeat(10,1fr);gap:2px}
.row.gifts{grid-template-columns:repeat(2,minmax(0,1fr)) 3fr;gap:var(--sp-2)}
.cups{display:grid;grid-template-columns:1fr;gap:var(--sp-2)}
.mg{width:100%;max-width:2.1rem;aspect-ratio:1;display:block}
.mi{fill:var(--mf,var(--roast));stroke:var(--ms,var(--c-ink));stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.gf{max-width:2.6rem;--mf:#fff;--ms:var(--c-accent);--bf:var(--c-accent)}.bow{fill:var(--bf,var(--c-accent))}
.gifts{justify-items:start}
.ps{font-size:var(--fs-sm);color:var(--c-ink);display:flex;gap:var(--sp-2);align-items:center;flex-wrap:wrap}
.giftchip{display:inline-flex;align-items:center;gap:var(--sp-1);background:var(--c-accent);color:var(--c-on-accent);font-weight:700;padding:.1rem var(--sp-2) .1rem .2rem}
.giftchip .mg{width:1.3rem;max-width:1.3rem;--mf:var(--c-accent);--ms:#fff;--bf:#fff}
.lead{margin:var(--sp-1) 0;font:var(--fs-xs) var(--font-mono);text-transform:uppercase;letter-spacing:.08em;color:var(--c-muted)}
ul{margin:var(--sp-1) 0 0;padding-left:1.1rem}li{margin:var(--sp-1) 0}
.note{color:var(--c-muted);font-size:var(--fs-sm);margin:var(--sp-2) 0}
.note .pm,.note .pa{display:inline}
:root:has(#b-annual:checked) .note .pm{display:none}
.sum{position:sticky;bottom:0;z-index:5;margin:var(--sp-4) calc(var(--sp-5)*-1) 0;padding:var(--sp-3) var(--sp-5);background:var(--c-surface);border-top:var(--bw) solid var(--c-ink);min-height:4rem}
.sum-item{align-items:center;gap:var(--sp-2) var(--sp-4);flex-wrap:wrap}
.sum b{font-size:var(--fs-lg)}.sp{color:var(--c-muted)}
.cta{display:inline-block;margin-left:auto;text-align:center;padding:var(--sp-3) var(--sp-5);background:var(--c-accent);color:var(--c-on-accent);text-decoration:none;font-weight:700}
.cta:hover{background:#8f3314}
.roaster{margin:var(--sp-6) 0 0;padding:var(--sp-5) 0;border-top:var(--bw) solid var(--c-ink);display:grid;gap:var(--sp-1) var(--sp-7);grid-template-columns:1fr}
@media(min-width:900px){.roaster{grid-template-columns:1fr 2fr}}
.roaster h2{font:600 var(--fs-sm) var(--font-mono);letter-spacing:var(--track-label);text-transform:uppercase}
.roaster p{margin:0 0 var(--sp-2);max-width:60ch}.mail{font-weight:700}
.foot{padding:var(--sp-5) 0;text-align:center;font-size:var(--fs-xs);color:var(--c-muted)}
@media(prefers-reduced-motion:reduce){
 *{animation:none!important;transition:none!important}
 .steam path{stroke-dasharray:none}
 .cup:has(:checked) .steam path{opacity:.7}
 .cup:hover:not(:has(:checked)) .steam path{opacity:0}
}`;

const body = `<div class="app">${icons}
<header class="top"><span class="brand">${T('brand')} / lab</span>${langSw()}</header>
<main><section class="hero"><div><p class="kicker">${T('kicker')}</p><h1>${T('title')}</h1></div><div><p class="sub">${T('sub')}</p>${billSw()}</div></section>
<section class="chart"><svg viewBox="0 0 900 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="curveg"><stop offset="0" stop-color="#d9a54f"/><stop offset=".5" stop-color="#9c592a"/><stop offset="1" stop-color="#4a2a1a"/></linearGradient></defs>
<path class="grid" d="M0 37H900M0 75H900M0 112H900"/><path class="mk" d="M150 0V150M450 0V150M750 0V150"/><path class="curve" d="M0 140C120 130 160 60 250 48S480 30 560 40 760 70 900 20"/></svg>${roastBar()}</section>
${tiers()}<p class="note"><span class="pm">${T('note')}</span><span class="pa">${T('passNote')}</span></p>${summary()}${roaster()}</main>
<footer class="foot">${T('mock')}</footer></div>`;
writeFileSync('index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HarborClaw · Coffee</title><style>${CSS}</style></head>
<body>${body}</body></html>
`);
console.log('built');
