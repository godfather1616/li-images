// Premium full-bleed LinkedIn card renderer.
// One fresh photo per post, cinematic gradient scrim, editorial serif headline.
// Usage: node premium.js <specs.json> <out_dir_abs>
// specs.json: [{ out, photo, kind:"post"|"holiday", accent, pos, eyebrow, headline, sub, foot }]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FONT_DIR = path.join(__dirname, 'node_modules/@fontsource');
const ASSET_DIR = path.join(__dirname, 'assets');

const specsPath = process.argv[2];
const outDir = process.argv[3];
const specs = JSON.parse(fs.readFileSync(specsPath, 'utf8'));

function b64(p){ return fs.readFileSync(p).toString('base64'); }
const F = {
  lora600: b64(path.join(FONT_DIR,'lora/files/lora-latin-600-normal.woff2')),
  lora700: b64(path.join(FONT_DIR,'lora/files/lora-latin-700-normal.woff2')),
  nun400:  b64(path.join(FONT_DIR,'nunito-sans/files/nunito-sans-latin-400-normal.woff2')),
  nun700:  b64(path.join(FONT_DIR,'nunito-sans/files/nunito-sans-latin-700-normal.woff2')),
  nun800:  b64(path.join(FONT_DIR,'nunito-sans/files/nunito-sans-latin-800-normal.woff2')),
};
const fontCss = `
@font-face{font-family:'Lora';font-weight:600;src:url(data:font/woff2;base64,${F.lora600}) format('woff2');}
@font-face{font-family:'Lora';font-weight:700;src:url(data:font/woff2;base64,${F.lora700}) format('woff2');}
@font-face{font-family:'Nun';font-weight:400;src:url(data:font/woff2;base64,${F.nun400}) format('woff2');}
@font-face{font-family:'Nun';font-weight:700;src:url(data:font/woff2;base64,${F.nun700}) format('woff2');}
@font-face{font-family:'Nun';font-weight:800;src:url(data:font/woff2;base64,${F.nun800}) format('woff2');}
`;

// accent palettes: [tick bg, eyebrow text]
const ACCENT = {
  teal:  ['#36c9ad', '#7fe3d0'],
  amber: ['#f0b24a', '#f5c56b'],
  sky:   ['#5aa9e6', '#a6d2f5'],
  gold:  ['#e8b86a', '#f3d08a'],
  rose:  ['#e08aa0', '#f2b9c6'],
};

function photoData(p){ return 'data:image/jpeg;base64,'+b64(path.join(ASSET_DIR, p)); }

function scrimFor(pos){
  if (pos === 'bottom') return 'linear-gradient(to top, rgba(6,18,22,.96) 0%, rgba(6,18,22,.9) 20%, rgba(6,18,22,.5) 46%, rgba(6,18,22,0) 70%)';
  if (pos === 'left')   return 'linear-gradient(105deg, rgba(9,13,18,.95) 0%, rgba(9,13,18,.9) 32%, rgba(9,13,18,.45) 60%, rgba(9,13,18,0) 82%)';
  if (pos === 'top')    return 'linear-gradient(to bottom, rgba(6,16,22,.95) 0%, rgba(6,16,22,.86) 22%, rgba(6,16,22,.4) 48%, rgba(6,16,22,0) 72%)';
  // holiday: darken top (for heading) and bottom (for footer), keep the scene's middle glow
  return 'linear-gradient(to bottom, rgba(5,12,14,.82) 0%, rgba(5,12,14,.5) 24%, rgba(5,12,14,.12) 44%, rgba(5,12,14,.12) 66%, rgba(5,12,14,.5) 84%, rgba(5,12,14,.8) 100%)';
}

function cardHtml(s){
  const [tick, etext] = ACCENT[s.accent] || ACCENT.teal;
  const posClass = 'pos-' + s.pos;
  const darken = s.pos === 'center' ? '<div class="darken"></div>' : '';
  const eyebrow = s.kind === 'holiday' || !s.eyebrow ? '' :
    `<div class="eyebrow" style="color:${etext}"><span class="tick" style="background:${tick}"></span>${s.eyebrow}</div>`;
  const headline = s.headline.split('\n').map(l=>`<span>${l}</span>`).join('');
  const sub = s.sub ? `<p class="sub">${s.sub}</p>` : '';
  const foot = s.foot ? `<div class="foot">${s.foot}</div>` : '';
  if (s.kind === 'holiday') {
    return `
  <div class="card holiday ${posClass}">
    <img class="bg" src="${photoData(s.photo)}"/>
    ${darken}
    <div class="scrim" style="background:${scrimFor(s.pos)}"></div>
    <div class="content">
      <h1>${headline}</h1>
      ${sub}
    </div>
    <div class="holiday-foot">${s.foot || ''}</div>
  </div>`;
  }
  return `
  <div class="card ${s.kind} ${posClass}">
    <img class="bg" src="${photoData(s.photo)}"/>
    ${darken}
    <div class="scrim" style="background:${scrimFor(s.pos)}"></div>
    <div class="content">
      ${eyebrow}
      <h1>${headline}</h1>
      ${sub}
      ${foot}
    </div>
  </div>`;
}

const pageCss = `
*{margin:0;padding:0;box-sizing:border-box;}
.card{position:relative;width:1200px;height:1200px;overflow:hidden;background:#0b1f24;}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.97);}
.darken{position:absolute;inset:0;background:rgba(4,10,12,.30);}
.scrim{position:absolute;inset:0;}
.content{position:absolute;color:#fff;}
.pos-bottom .content{left:86px;right:86px;bottom:92px;}
.pos-left .content{left:88px;top:50%;transform:translateY(-50%);max-width:660px;}
.pos-top .content{left:86px;right:86px;top:92px;}
.holiday.pos-center .content{left:0;right:0;top:16%;text-align:center;padding:0 120px;}
.holiday-foot{position:absolute;left:0;right:0;bottom:70px;text-align:center;font-family:'Nun';font-weight:700;font-size:26px;letter-spacing:.04em;color:rgba(255,255,255,.88);}
.eyebrow{font-family:'Nun';font-weight:800;font-size:25px;letter-spacing:.22em;display:flex;align-items:center;margin-bottom:30px;text-transform:uppercase;}
.tick{display:inline-block;width:44px;height:4px;border-radius:2px;margin-right:20px;}
h1{font-family:'Lora';font-weight:700;line-height:1.05;letter-spacing:-.01em;text-shadow:0 2px 34px rgba(0,0,0,.4);}
h1 span{display:block;}
.pos-bottom h1,.pos-top h1{font-size:94px;}
.pos-left h1{font-size:86px;}
.holiday.pos-center h1{font-size:118px;line-height:1.02;}
.sub{font-family:'Nun';font-weight:400;line-height:1.42;color:rgba(255,255,255,.92);margin-top:34px;}
.pos-bottom .sub,.pos-top .sub{font-size:33px;max-width:880px;}
.pos-left .sub{font-size:32px;max-width:560px;}
.holiday .sub{font-size:36px;margin-top:28px;color:rgba(255,255,255,.95);max-width:820px;margin-left:auto;margin-right:auto;}
.foot{font-family:'Nun';font-weight:700;font-size:25px;letter-spacing:.04em;color:rgba(255,255,255,.8);margin-top:44px;}
.holiday .foot{margin-top:40px;}
`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 2 });
  for (const s of specs) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss}${pageCss}</style></head><body>${cardHtml(s)}</body></html>`;
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    await page.locator('.card').screenshot({ path: path.join(outDir, s.out) });
    console.log('rendered', s.out);
  }
  await browser.close();
})();
