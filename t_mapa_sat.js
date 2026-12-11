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
  confere('ajustar pivôs no satélite: seletor de pivô e "Desenhar no mapa"', ids.length > 3 && !!(await pg.$('[data-act="gmPos"]')), ids.length + ' pivôs');
  const pA = area1[0], pB = area1[area1.length - 1];
  await pg.selectOption('#gmSel', pA); await pg.waitForTimeout(150);
  await pg.click('[data-act="gmPos"]'); await pg.waitForTimeout(150);
  confere('modo posicionar: aviso "Toque no centro do …" no mapa', (await pg.textContent('#gmo')).includes('Toque no centro do'));
  const bx1 = await pg.locator('#gmbox').boundingBox(); await pg.mouse.click(bx1.x + bx1.width * 0.3, bx1.y + bx1.height * 0.4); await pg.waitForTimeout(300);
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

  // v0.19.1: talhão só com a cor (sem %), gesto leve (camada move por transform), criar pivô, fatias, giro, raio e áreas
  confere('talhão sem número de umidade em cima (só a cor)', await pg.evaluate(() => !Array.from(document.querySelectorAll('#gmo text')).some(t => /%$/.test(t.textContent))));
  const bg = await pg.locator('#gmbox').boundingBox();
  await pg.mouse.move(bg.x + 200, bg.y + 200); await pg.mouse.down(); await pg.mouse.move(bg.x + 260, bg.y + 230, { steps: 4 }); await pg.waitForTimeout(60);
  const trf = await pg.evaluate(() => document.querySelector('#gmo').style.transform);
  await pg.mouse.up(); await pg.waitForTimeout(400);
  const trf2 = await pg.evaluate(() => document.querySelector('#gmo').style.transform);
  confere('arrastar move a camada dos pivôs sem redesenhar (transform) e redesenha no fim', /translate/.test(trf) && !trf2, trf);
  await pg.check('#edTog'); await pg.waitForTimeout(150);
  await pg.click('[data-act="gmNovoPiv"]'); await pg.waitForTimeout(150);
  await pg.fill('#pN', 'Pivô 11'); await pg.fill('#pQ', 'RU60'); await pg.click('#pOk'); await pg.waitForTimeout(400);
  const nid = await pg.evaluate(() => window.__im.S.gmPos);
  confere('+ Novo pivô: depois de salvar, já entra no modo desenhar', !!nid && (await pg.textContent('#gmo')).includes('arraste até a borda'), nid);
  const b3 = await pg.locator('#gmbox').boundingBox();
  await pg.mouse.move(b3.x + b3.width * 0.5, b3.y + b3.height * 0.5); await pg.mouse.down(); await pg.mouse.move(b3.x + b3.width * 0.5 + 120, b3.y + b3.height * 0.5, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(400);
  const g11 = await pg.evaluate(id => [window.__im.D.pivos[id].g, window.__im.GMS.z, window.__im.GMS.lat], nid);
  const esper = 120 * 156543.03392 * Math.cos(g11[2] * Math.PI / 180) / Math.pow(2, g11[1]);
  confere('desenhar o pivô: toque no centro e arraste até a borda define o raio em metros', g11[0] && Math.abs(g11[0].rm - esper) / esper < 0.06, g11[0] && g11[0].rm + ' m (esperado ~' + Math.round(esper) + ')');
  await pg.click('[data-act="gmFat"][data-id="4"]'); await pg.waitForTimeout(150);
  const nf4 = await pg.$$eval('.fatN', x => x.length);
  const fills = ['RU60', 'RU61', 'RU62', 'RU63']; const ins = await pg.$$('.fatN'); for (let i = 0; i < ins.length; i++) await ins[i].fill(fills[i]);
  await pg.click('#fatOk'); await pg.waitForTimeout(400);
  confere('4 quadrantes: 4 fatias com o nome de cada talhão', nf4 === 4 && JSON.stringify(await pg.evaluate(id => window.__im.D.pivos[id].q, nid)) === JSON.stringify(fills) && (await pg.$$('#gmo path[data-p="' + nid + '"]')).length === 4);
  const o0 = await pg.evaluate(id => window.__im.D.pivos[id].o || 0, nid);
  await pg.click('[data-act="gmGiro"][data-id="15"]'); await pg.waitForTimeout(250);
  const r0 = await pg.evaluate(id => window.__im.D.pivos[id].g.rm, nid);
  await pg.click('[data-act="gmRaio"][data-id="10"]'); await pg.waitForTimeout(250);
  confere('giro +15° e raio +10 m pelos botões', await pg.evaluate(id => window.__im.D.pivos[id].o, nid) === (o0 + 15) % 360 && await pg.evaluate(id => window.__im.D.pivos[id].g.rm, nid) === r0 + 10);
  const hb = await pg.locator('[data-gmrh="' + nid + '"]').boundingBox();
  await pg.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await pg.mouse.down(); await pg.mouse.move(hb.x + hb.width / 2 + 40, hb.y + hb.height / 2, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(400);
  confere('arrastar o ponto branco da borda aumenta o raio', await pg.evaluate(id => window.__im.D.pivos[id].g.rm, nid) > r0 + 20);
  // área retangular (RU35) e área livre (RU34)
  await pg.click('[data-act="gmNovaArea"][data-id="ret"]'); await pg.waitForTimeout(150);
  const b4 = await pg.locator('#gmbox').boundingBox();
  await pg.mouse.move(b4.x + 60, b4.y + 80); await pg.mouse.down(); await pg.mouse.move(b4.x + 200, b4.y + 170, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  confere('+ Área retangular: arrastar de canto a canto abre "Nova área (talhão)" com a área em ha', (await pg.textContent('#modal')).includes('Nova área (talhão)') && /Área desenhada: [\d,]+ ha/.test(await pg.textContent('#modal')));
  await pg.fill('#arN', 'ru35'); await pg.fill('#arS', 'Áreas RU'); await pg.click('#arOk'); await pg.waitForTimeout(400);
  const A35 = await pg.evaluate(() => window.__im.arLista().find(a => a.nome === 'RU35'));
  confere('área RU35 salva com 4 cantos e entra na lista de talhões', A35 && A35.poly.length === 4 && await pg.evaluate(() => window.__im.slTals().some(t => t.tal === 'RU35' && t.sisNome === 'Áreas RU')));
  await pg.click('[data-act="gmNovaArea"][data-id="pol"]'); await pg.waitForTimeout(150);
  const b5 = await pg.locator('#gmbox').boundingBox(), P5 = [[300, 90], [380, 100], [390, 170], [310, 180]];
  for (const q of P5) { await pg.mouse.click(b5.x + q[0], b5.y + q[1]); await pg.waitForTimeout(80); }
  await pg.mouse.click(b5.x + P5[0][0] + 2, b5.y + P5[0][1] + 1); await pg.waitForTimeout(300);
  await pg.fill('#arN', 'RU34'); await pg.click('#arOk'); await pg.waitForTimeout(400);
  const A34 = await pg.evaluate(() => window.__im.arLista().find(a => a.nome === 'RU34'));
  confere('+ Área livre: tocar nos cantos e no primeiro para fechar salva a RU34 com 4 pontos', A34 && A34.poly.length === 4);
  const vh = await pg.locator('[data-gmv="' + A34.id + ':2"]').boundingBox();
  await pg.mouse.move(vh.x + vh.width / 2, vh.y + vh.height / 2); await pg.mouse.down(); await pg.mouse.move(vh.x + vh.width / 2 + 30, vh.y + vh.height / 2 + 20, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(400);
  const A34b = await pg.evaluate(id => window.__im.D.areas[id].poly[2], A34.id);
  confere('arrastar um canto da área ajusta o formato', A34b[1] > A34.poly[2][1] && A34b[0] < A34.poly[2][0], JSON.stringify([A34.poly[2], A34b, await pg.evaluate(() => window.__im.S.gmA)]));
  await foto(pg, 'gm_desenho');
  await pg.uncheck('#edTog'); await pg.waitForTimeout(150);

  // Perfil hídrico: mapa no topo como seletor (a aba Mapa separada saiu)
  await vai(pg, 'solo'); await pg.waitForTimeout(150); await pg.click('[data-sls="res"]'); await pg.waitForTimeout(400);
  confere('Umidade do solo → Perfil hídrico com o mapa no topo (sem a aba Mapa separada)', !!(await pg.$('.slmapa #gmbox .gm')) && !(await pg.$('[data-sls="mapa"]')));
  const ar35 = await pg.$('#gmo polygon[data-ar="' + A35.id + '"]');
  const pb35 = await ar35.boundingBox(); await pg.mouse.click(pb35.x + pb35.width / 2, pb35.y + pb35.height / 2); await pg.waitForTimeout(300);
  confere('tocar na área RU35 no mapa mostra o perfil dela abaixo', (await pg.evaluate(() => window.__im.S.soT || '')).endsWith('|RU35') && (await pg.textContent('.slperf')).includes('RU35'));
  const pq = await pg.evaluate(() => { const p = document.querySelector('#gmo path[data-p="p01"][data-t="2"]'), L = p.getTotalLength(), a = p.getPointAtLength(0), m = p.getPointAtLength(L * 0.5), r = document.getElementById('gmo').getBoundingClientRect(); return [r.left + (a.x + m.x) / 2, r.top + (a.y + m.y) / 2]; });
  const alvo = await pg.evaluate(q => { const e = document.elementFromPoint(q[0], q[1]); const p = e && e.closest('path[data-p]'); return p ? p.getAttribute('data-p') + '|' + window.__im.D.pivos[p.getAttribute('data-p')].q[+p.getAttribute('data-t') - 1] : null; }, pq);
  await pg.mouse.click(pq[0], pq[1]); await pg.waitForTimeout(300);
  const soT = await pg.evaluate(() => window.__im.S.soT);
  confere('tocar no talhão do pivô mostra o perfil hídrico dele abaixo', !!alvo && soT === alvo && (await pg.textContent('.slperf')).includes(soT.split('|')[1]), soT);
  await foto(pg, 'gm_perfil', { fullPage: true });
  // v0.19.2: mapa e perfil lado a lado, cabendo na tela; última irrigação; fechar; resumo recolhível
  await pg.evaluate(() => { const D = window.__im.D, hj = new Date().toISOString().slice(0, 10); (D.pivos.p01.q || []).forEach((t, i) => { const w = (0.09 + i * 0.02) / 1.6; D.solo['tst' + i] = { sis: 'p01', tal: t, data: hj, status: 'concluida', vol: 100, un: 'lim', am: [0, 1, 2].map(() => ({ pa: 100, pu: +(100 + 160 * (1 + w)).toFixed(1), ps: 260 })) }; }); window.__im.S.soT = 'p01|' + D.pivos.p01.q[1]; });
  await pg.click('[data-sls="an"]'); await pg.waitForTimeout(150); await pg.click('[data-sls="res"]'); await pg.waitForTimeout(400);
  const L = await pg.evaluate(() => { const m = document.querySelector('.slmapa').getBoundingClientRect(), p = document.querySelector('.slpanel').getBoundingClientRect(), g = document.querySelector('.slmain').getBoundingClientRect(); return { lado: p.left >= m.right - 1, cabe: g.bottom <= innerHeight + 1, top: Math.round(g.top), bot: Math.round(g.bottom), h: innerHeight }; });
  confere('computador: mapa à esquerda e perfil à direita, os dois cabendo na tela sem rolar a página', L.lado && L.cabe, JSON.stringify(L));
  confere('painel do talhão com "Última irrigação" e "Camadas, histórico e análise completa" recolhido', (await pg.textContent('.slpanel')).includes('Última irrigação') && !!(await pg.$('.slpanel details.sldet:not([open])')));
  confere('resumo por talhão aberto no computador', !!(await pg.$('details.slres[open]')));
  await pg.click('[data-act="slFecha"]'); await pg.waitForTimeout(250);
  confere('✕ fecha o perfil (painel pede para tocar num talhão)', !!(await pg.$('.slpanel.slvazio')));
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(150); await pg.click('[data-sls="res"]'); await pg.waitForTimeout(300);
  const M = await pg.evaluate(() => { const m = document.querySelector('.slmapa').getBoundingClientRect(), p = document.querySelector('.slperf').getBoundingClientRect(); return { emb: p.top >= m.bottom - 1, res: !!document.querySelector('details.slres') && !document.querySelector('details.slres[open]') }; });
  confere('celular: perfil embaixo do mapa e resumo recolhido', M.emb && M.res, JSON.stringify(M));
  await pg.setViewportSize({ width: 1280, height: 900 }); await pg.waitForTimeout(150);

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
