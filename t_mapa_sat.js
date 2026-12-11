// Teste do mapa de satélite ao vivo (v0.19.0), no modo local e sem internet: os tiles são simulados (tools/testes/dados/mapa).
// Fundo Imagem/Satélite, provedor sem chave (Sentinel-2 2016) e Esri com chave, zoom, arrastar, posicionar pivôs, alinhar pela imagem,
// raio em metros, camada de umidade, aba Mapa na Umidade do solo, aviso de vencimento da chave e satélite bloqueado.
// Uso: TZ=America/Sao_Paulo node tools/testes/t_mapa_sat.js   (com SHOTS=pasta salva as telas)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SH = process.env.SHOTS || '';
const TL = [0, 1, 2, 3].map(i => fs.readFileSync(path.join(__dirname, 'dados', 'mapa', 'tile' + i + '.jpg')));
const HOSTS = /ibasemaps-api\.arcgis\.com|tiles\.maps\.eox\.at|api\.mapbox\.com|tile\.googleapis\.com/;
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }

(async () => {
  const nav = await chromium.launch(); const erros = []; const urls = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo' });
  await ctx.route(HOSTS, r => { const u = r.request().url(); urls.push(u); let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0; r.fulfill({ status: 200, contentType: 'image/jpeg', body: TL[h % 4] }); });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  await vai(pg, 'mapa').catch(() => {}); await pg.waitForTimeout(150);
  confere('mapa abre na imagem fixa, com o botão Imagem / Satélite', !!(await pg.$('#mapbox')) && !!(await pg.$('[data-gmf="sat"]')));
  await pg.click('[data-gmf="sat"]'); await pg.waitForTimeout(500);
  confere('Satélite: mapa ao vivo com tiles do Sentinel-2 2016 (sem chave) e a atribuição da EOX', !!(await pg.$('#gmbox .gm')) && urls.some(u => u.includes('tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857')) && (await pg.textContent('.gma')).includes('Sentinel-2 cloudless - https://s2maps.eu by EOX'), urls.length + ' tiles');
  const z0 = await pg.evaluate(() => window.__im.GMS.z);
  await pg.click('[data-gmz="1"]'); await pg.waitForTimeout(150);
  const z1 = await pg.evaluate(() => window.__im.GMS.z);
  const bx = await pg.locator('#gmbox').boundingBox();
  await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(150);
  const z2 = await pg.evaluate(() => window.__im.GMS.z);
  confere('zoom pelo botão + e pela roda do mouse', z1 === z0 + 1 && z2 > z1, z0 + ' → ' + z1 + ' → ' + z2.toFixed(2));
  const c0 = await pg.evaluate(() => [window.__im.GMS.lat, window.__im.GMS.lng]);
  await pg.mouse.move(bx.x + 300, bx.y + 300); await pg.mouse.down(); await pg.mouse.move(bx.x + 450, bx.y + 380, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(150);
  const c1 = await pg.evaluate(() => [window.__im.GMS.lat, window.__im.GMS.lng]);
  confere('arrastar move o mapa (para oeste e para o norte)', c1[1] < c0[1] && c1[0] > c0[0], JSON.stringify(c0.map(v => +v.toFixed(5))) + ' → ' + JSON.stringify(c1.map(v => +v.toFixed(5))));
  await pg.evaluate(() => { window.__im.gmSet(-5.1, -38.05, 15); window.__im.gmDraw(); }); await pg.waitForTimeout(200);

  // posicionar 2 pivôs da área RU e alinhar os demais pela imagem
  await pg.check('#edTog'); await pg.waitForTimeout(150);
  const ids = await pg.evaluate(() => { const L = window.__im.P ? [] : []; return Array.from(document.querySelectorAll('#gmSel option')).map(o => o.value); });
  const area1 = await pg.evaluate(() => Object.keys(window.__im.D.pivos).filter(k => (window.__im.D.pivos[k].area || 1) === 1 && window.__im.D.pivos[k].x != null));
  confere('ajustar pivôs no satélite: seletor de pivô e "Posicionar no mapa"', ids.length > 3 && !!(await pg.$('[data-act="gmPos"]')), ids.length + ' pivôs');
  const pA = area1[0], pB = area1[area1.length - 1];
  await pg.selectOption('#gmSel', pA); await pg.waitForTimeout(150);
  await pg.click('[data-act="gmPos"]'); await pg.waitForTimeout(150);
  confere('modo posicionar: aviso "Toque no centro do …" no mapa', (await pg.textContent('#gmo')).includes('Toque no centro do'));
  await pg.mouse.click(bx.x + bx.width * 0.3, bx.y + bx.height * 0.4); await pg.waitForTimeout(300);
  await pg.selectOption('#gmSel', pB); await pg.waitForTimeout(150);
  await pg.click('[data-act="gmPos"]'); await pg.waitForTimeout(150);
  const bx2 = await pg.locator('#gmbox').boundingBox(); await pg.mouse.click(bx2.x + bx2.width * 0.62, bx2.y + bx2.height * 0.55); await pg.waitForTimeout(300);
  const gA = await pg.evaluate(id => window.__im.D.pivos[id].g, pA);
  confere('pivô posicionado com latitude, longitude e raio em metros', gA && gA.lat < -5 && gA.lat > -5.2 && gA.lng < -38 && gA.rm > 0, JSON.stringify(gA));
  confere('botão "Alinhar os outros … pela imagem" aparece com 2 pivôs posicionados', !!(await pg.$('[data-act="gmAlinhar"]')), await pg.textContent('[data-act="gmAlinhar"]').catch(() => ''));
  await pg.click('[data-act="gmAlinhar"]'); await pg.waitForTimeout(400);
  const al = await pg.evaluate(ids => ids.map(id => window.__im.D.pivos[id].g), area1);
  confere('todos os pivôs da área RU ganharam posição no satélite', al.every(g => g && isFinite(g.lat) && g.rm > 0), al.filter(Boolean).length + ' de ' + area1.length);
  const B = await pg.evaluate(ids => { const D = window.__im.D.pivos, a = D[ids[0]], b = D[ids[ids.length - 1]], m = D[ids[2]], k = 111320 * Math.cos(a.g.lat * Math.PI / 180), dg = (p, q) => Math.hypot((p.g.lng - q.g.lng) * k, (p.g.lat - q.g.lat) * 110540), dp = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); return [dp(a, m) / dp(a, b), dg(a, m) / dg(a, b)]; }, area1);
  confere('alinhamento coerente com a imagem (distâncias proporcionais entre pivôs)', Math.abs(B[0] - B[1]) < 0.01, B.map(v => v.toFixed(3)).join(' = '));
  const np = await pg.evaluate(() => document.querySelectorAll('#gmo path[data-p]').length);
  confere('pivôs e talhões desenhados no satélite (setores clicáveis)', np >= area1.length, np + ' setores');
  // raio em metros
  await pg.evaluate(() => { const r = document.getElementById('gmR'); r.value = '520'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(300);
  confere('raio do pivô em metros (520 m)', await pg.evaluate(id => window.__im.D.pivos[id].g.rm, pB) === 520 && (await pg.textContent('#gmRo')).includes('520 m'));
  await foto(pg, 'gm_editar');
  await pg.uncheck('#edTog'); await pg.waitForTimeout(150);
  // clicar num talhão seleciona; arrastar não seleciona
  await pg.evaluate(() => window.__im.gmFit(1)); await pg.waitForTimeout(250);
  const sel0 = await pg.evaluate(() => window.__im.S.sel);
  const cp = await pg.evaluate(() => { const p = document.querySelector('#gmo path[data-p][data-t="2"]') || document.querySelector('#gmo path[data-p]'), L = p.getTotalLength(), a = p.getPointAtLength(0), m = p.getPointAtLength(L * 0.5), r = document.getElementById('gmo').getBoundingClientRect(); return [r.left + (a.x + m.x) / 2, r.top + (a.y + m.y) / 2]; });
  await pg.mouse.click(cp[0], cp[1]); await pg.waitForTimeout(250);
  const st = await pg.evaluate(() => [window.__im.S.sel, window.__im.S.selT]);
  confere('clicar num talhão do satélite seleciona pivô e talhão (painel ao lado)', st[1] >= 1 && (await pg.textContent('.side')).length > 20, JSON.stringify(st));
  // camada de umidade
  await pg.click('[data-sll="solo"]'); await pg.waitForTimeout(300);
  confere('camada Umidade do solo no satélite', (await pg.$$('#gmo path[data-p]')).length >= area1.length && (await pg.getAttribute('[data-sll="solo"]', 'aria-pressed')) === 'true');
  await foto(pg, 'gm_solo');

  // aba Mapa na Umidade do solo
  await vai(pg, 'solo'); await pg.waitForTimeout(150); await pg.click('[data-sls="mapa"]'); await pg.waitForTimeout(400);
  confere('Umidade do solo → aba Mapa com o satélite e a camada de umidade', !!(await pg.$('#gmbox .gm')) && (await pg.$$('#gmo path[data-p]')).length > 0);
  await foto(pg, 'gm_aba_solo');

  // Esri com chave + vencimento
  await vai(pg, 'cfg').catch(async () => { await pg.evaluate(() => { window.__im.S.view = 'cfg'; }); }); await pg.waitForTimeout(200);
  if (!(await pg.$('#gmProv'))) { await pg.evaluate(() => { window.__im.S.view = 'cfg'; window.__im.schedule && window.__im.schedule(); }); await pg.waitForTimeout(200); }
  confere('Configurações: cartão "Mapa de satélite" com provedor, chave e vencimento', !!(await pg.$('#gmProv')) && !!(await pg.$('#gmKey')) && !!(await pg.$('#gmVenc')));
  const venc = await pg.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 10); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  await pg.selectOption('#gmProv', 'esri'); await pg.fill('#gmKey', 'CHAVE-TESTE-123'); await pg.fill('#gmVenc', venc); await pg.click('[data-act="gmSalvar"]'); await pg.waitForTimeout(400);
  const cf = await pg.evaluate(() => window.__im.D.cfg.mapa);
  confere('chave salva no app e mostrada mascarada', cf.prov === 'esri' && cf.chave === 'CHAVE-TESTE-123' && (await pg.getAttribute('#gmKey', 'placeholder')).includes('••••-123') && !(await pg.inputValue('#gmKey')));
  const nt = await pg.evaluate(() => JSON.stringify(window.__im.notifs()));
  confere('aviso: "Chave do mapa de satélite vence em 10 dias"', nt.includes('Chave do mapa de satélite vence em 10 dias'));
  await foto(pg, 'gm_cfg', { fullPage: true });
  urls.length = 0;
  await vai(pg, 'mapa').catch(() => {}); await pg.waitForTimeout(500);
  confere('Esri: tiles do World Imagery com a chave (token) e "Powered by Esri"', urls.some(u => u.startsWith('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/') && u.includes('token=CHAVE-TESTE-123')) && (await pg.textContent('.gma')).includes('Powered by Esri'), urls[0]);
  await pg.evaluate(() => window.__im.gmFit(1)); await pg.waitForTimeout(300);
  await foto(pg, 'gm_esri');

  // satélite bloqueado (como no link do claude.ai)
  const ctx2 = await nav.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo' });
  await ctx2.route(HOSTS, r => r.abort());
  const bl = await ctx2.newPage(); bl.on('pageerror', e => erros.push(e.message));
  await bl.goto(APP); await bl.waitForTimeout(600); await vai(bl, 'mapa').catch(() => {}); await bl.waitForTimeout(150);
  await bl.click('[data-gmf="sat"]'); await bl.waitForTimeout(800);
  confere('sem acesso às imagens: aviso "O satélite não carregou aqui" com "Usar a imagem fixa"', await bl.isVisible('.gmmsg') && (await bl.textContent('.gmmsg')).includes('claude.ai'));
  await foto(bl, 'gm_bloqueado');
  await bl.click('.gmmsg [data-gmf="img"]'); await bl.waitForTimeout(250);
  confere('"Usar a imagem fixa" volta para a imagem', !!(await bl.$('#mapbox')));
  // celular
  await bl.setViewportSize({ width: 390, height: 844 }); await bl.click('[data-gmf="sat"]'); await bl.waitForTimeout(300);
  const wb = await bl.evaluate(() => document.getElementById('gmbox').getBoundingClientRect().width);
  confere('celular: mapa de satélite cabe na tela', wb > 300 && wb <= 390, Math.round(wb) + ' px');

  confere('sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
