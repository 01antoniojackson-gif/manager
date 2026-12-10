// Teste de ponta a ponta do sino de notificações, dos ícones de tema e do seletor de paletas, no modo local.
// Uso: node tools/testes/t_notificacoes.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// abre uma aba pelo menu; no celular, as que não estão na barra ficam em "Mais"
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SAIDA = path.resolve(__dirname, 'saida');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
function dia(n) { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 860 } });
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(600);
  const painel = async () => (await pg.textContent('.npan')) || '';
  const badge = async () => { const b = await pg.$('.bell .bdg'); return b ? +(await b.textContent()) : 0; };
  const abre = async () => { if (!(await pg.$('.npan'))) await pg.click('.bell'); await pg.waitForTimeout(120); };

  // Ícones de tema
  const tb = await pg.$eval('[data-pop="tema"]', b => [b.getAttribute('aria-label'), (b.querySelector('use').getAttribute('href') || b.querySelector('use').getAttribute('xlink:href'))]);
  confere('tema discreto: um botão só, com a lua no escuro', tb[0] === 'Tema: escuro' && tb[1] === '#lua' && !(await pg.$('.seg.thm')), tb.join(' '));
  await pg.click('[data-pop="tema"]'); await pg.waitForTimeout(80);
  const tm = await pg.$$eval('.pmen [data-theme]', x => x.map(b => [b.getAttribute('data-theme'), b.querySelector('use').getAttribute('href') || b.querySelector('use').getAttribute('xlink:href'), b.getAttribute('aria-checked')]));
  confere('menu do tema: Escuro, Claro e Auto com lua, sol e meio círculo', JSON.stringify(tm) === '[["dark","#lua","true"],["light","#sol","false"],["auto","#auto","false"]]', JSON.stringify(tm));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(80);
  confere('Esc fecha o menu do tema', !(await pg.$('.pmen')));
  await pg.click('[data-pop="tema"]'); await pg.waitForTimeout(80); await pg.click('h1'); await pg.waitForTimeout(80);
  confere('clicar fora fecha o menu do tema', !(await pg.$('.pmen')));

  const menu = await pg.$$eval('.rail>button:not(.mais)', x => x.map(b => [b.getAttribute('data-go'), b.querySelector('.lg') && getComputedStyle(b.querySelector('.lg')).display !== 'none' ? b.querySelector('.lg').textContent : '']));
  confere('menu lateral com o nome por extenso ao lado do ícone e Configurações no fim', menu.map(m => m[1]).join(',') === 'X-IA · Irrigação inteligente,Mapa,Pivôs,Uniformidade de irrigação,Monitoramento,Gestão de irrigação,Checklist,Aspersores,Cartilha de manutenção,Gestão de energia,Relatórios,Configurações' && menu[menu.length - 1][0] === 'cfg', menu.map(m => m[1]).join(','));
  const ativo = await pg.$eval('.rail button.on', b => [getComputedStyle(b).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()]);
  confere('aba ativa num bloco preenchido com a cor de destaque', ativo[0] === 'rgb(245, 165, 36)', ativo.join(' '));
  const lin = await pg.$$eval('.k5 .bn', x => x.every(e => e.getBoundingClientRect().height < 48));
  confere('números das caixas cabem numa linha com o menu largo', lin);

  // Sino: horímetros sem leitura já aparecem
  await vai(pg, 'mapa'); await pg.waitForTimeout(100);
  const n0 = await badge();
  confere('sino no topo com número de avisos', n0 >= 1, n0);
  await abre();
  confere('painel com Em andamento e Pendências', (await painel()).includes('Em andamento') && (await painel()).includes('Nada em andamento') && (await painel()).includes('9 horímetros sem atualização'));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
  confere('Esc fecha o painel', !(await pg.$('.npan')));
  await abre(); await pg.click('#main h1'); await pg.waitForTimeout(100);
  confere('clicar fora fecha o painel', !(await pg.$('.npan')));
  confere('sem faixas de "Continuar" nas telas', !(await pg.textContent('#main')).includes('Continuar'));

  // Em andamento: conferência aberta, conferência só no aparelho, avaliação
  await pg.evaluate(async (hoje) => {
    const im = window.__im, D = im.D, a = D.aspersores.p10.itens.filter(x => x.t === 'a');
    D.conferencias.ab = { pivo: 'p09', ini: '2026-11-28', status: 'aberta', itens: { 3: { r: 'ok', e: 6 }, 5: { r: 'ok', e: 6 } }, resp: 'João', total: 161 };
    const it = {}; a.forEach((x, k) => { it[x.s] = k < 3 ? { r: 'dif', e: x.b, b: null, sem: true } : { r: 'ok', e: x.b }; });
    D.conferencias.fin = { pivo: 'p10', ini: hoje, fim: hoje, status: 'finalizada', itens: it, resp: 'Ana', total: 106 };
    await im.kvSet('conf:p05', { id: 'cfloc', pivo: 'p05', ini: hoje, itens: { 4: { r: 'ok', e: 6 } }, vao: 1 });
    await im.kvSet('draft', { pivo: 'p01', k: 4, n: 20 });
    im.refreshDraftBanner();
  }, dia(0));
  await pg.waitForTimeout(300);
  await abre();
  let t = await painel();
  confere('avaliação em andamento no sino', t.includes('Avaliação de uniformidade em andamento') && t.includes('Pivô 01 · coletor 4 de 20'));
  confere('conferência aberta de outro dia no sino', t.includes('Conferência de bocais aberta') && t.includes('Pivô 09 · 2 de 161') && t.includes('o ideal é terminar no dia'));
  confere('conferência só no aparelho no sino', t.includes('Conferência de bocais não salva') && t.includes('Pivô 05'));
  confere('trocas pendentes no sino', t.includes('3 bocais a trocar') && t.includes('Pivô 10 (3)'));
  await pg.screenshot({ path: path.join(SAIDA, 'sino.png') });

  // Cancelar a avaliação (pede confirmação)
  await pg.click('.npan [data-act="descAval"]'); await pg.waitForTimeout(100);
  confere('cancelar pede confirmação', (await pg.textContent('.npan [data-act="descAval"]')).includes('Confirmar'));
  await pg.click('.npan [data-act="descAval"]'); await pg.waitForTimeout(300);
  confere('avaliação descartada sai do sino', !(await painel()).includes('Avaliação de uniformidade'));
  // Cancelar a conferência aberta
  await pg.click('.npan [data-act="confCan"]'); await pg.waitForTimeout(100);
  await pg.click('.npan [data-act="confCan"]'); await pg.waitForTimeout(300);
  confere('conferência cancelada pelo sino fica no histórico', (await pg.evaluate(() => window.__im.D.conferencias.ab.status)) === 'cancelada' && !(await painel()).includes('Pivô 09 · 2 de 161'));
  // Continuar a conferência do aparelho
  await pg.click('.npan [data-act="confNova"][data-id="p05"]'); await pg.waitForSelector('#wiz .cfi');
  confere('Continuar abre a conferência e fecha o painel', (await pg.textContent('#wiz .wbar b')).includes('Pivô 05 · 1 de') && !(await pg.$('.npan')));
  await pg.click('#wiz [data-cx]'); await pg.waitForTimeout(300);

  // Pendências: Ver e Dispensar hoje
  await abre();
  const nAntes = await badge();
  await pg.click('.npan .nit:has-text("horímetros") [data-act="nDis"]'); await pg.waitForTimeout(150);
  confere('dispensar hoje diminui o número e marca o aviso', (await badge()) === nAntes - 1 && (await painel()).includes('dispensado hoje'));
  await pg.click('.npan .nit:has-text("bocais a trocar") [data-act="pendVer"]'); await pg.waitForTimeout(400);
  confere('Ver leva às trocas do pivô', (await pg.textContent('.ptitle')).includes('Pivô 10') && !!(await pg.$('#cardTroca')) && !(await pg.$('.npan')));
  await abre();
  await pg.click('.npan .nit:has-text("horímetros") [data-act="nIr"]'); await pg.waitForTimeout(300);
  confere('Ver horímetros leva à aba Pivôs', (await pg.textContent('.top h1')) === 'Pivôs' && !!(await pg.$('#cardHor')));
  // aviso some quando resolvido
  await pg.evaluate(() => { const c = window.__im.D.conferencias.fin; Object.values(c.itens).forEach(i => { if (i.r === 'dif') i.corr = '2026-12-01'; }); });
  await abre(); await pg.waitForTimeout(100);
  confere('trocas resolvidas somem do sino', !(await painel()).includes('a trocar'));
  await pg.keyboard.press('Escape');

  // Paleta de todos: Âmbar; gráficos em azul; cores vivas por tipo de informação
  await vai(pg, 'cfg'); await pg.waitForTimeout(100);
  confere('quadro de teste de paletas saiu', !(await pg.$('#cardPal')));
  const ac = await pg.evaluate(() => { const c = getComputedStyle(document.documentElement); return [document.documentElement.getAttribute('data-pal'), c.getPropertyValue('--ac').trim(), c.getPropertyValue('--page').trim(), c.getPropertyValue('--c-graf').trim()]; });
  confere('Âmbar no escuro, base quase preta, gráfico azul', ac[0] === 'ambar' && ac[1] === '#f5a524' && ac[2] === '#0b0b0e' && ac[3] === '#38c8ec', ac.join(' '));
  await pg.click('[data-pop="tema"]'); await pg.waitForTimeout(80); await pg.click('.pmen [data-theme="light"]'); await pg.waitForTimeout(100);
  confere('botão do tema mostra o sol no claro', (await pg.$eval('[data-pop="tema"] use', u => u.getAttribute('href') || u.getAttribute('xlink:href'))) === '#sol' && !(await pg.$('.pmen')));
  confere('Âmbar no claro', (await pg.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ac').trim())) === '#8a4f00');
  await vai(pg, 'irr'); await pg.waitForTimeout(150); const rr = await pg.$('[data-irs="rel"]'); if (rr) await rr.click(); await pg.waitForTimeout(200);
  const barra = await pg.$eval('#main svg path[fill^="var(--c-graf"]', e => getComputedStyle(e).fill).catch(() => '');
  confere('barras do gráfico em azul', barra === 'rgb(11, 111, 153)', barra);
  confere('números de água em cor viva no relatório de irrigação', (await pg.$$('#main .bn.v-agua')).length >= 2);
  await vai(pg, 'pivos'); await pg.waitForTimeout(150);
  confere('horímetro em cor viva', (await pg.$$('#cardHor .v-hora')).length >= 1);
  const pf = await pg.$eval('#cardHor .pill.warn', e => getComputedStyle(e).backgroundColor);
  confere('etiqueta de situação preenchida', pf !== 'rgba(0, 0, 0, 0)' && pf !== 'transparent', pf);
  await pg.evaluate(() => localStorage.setItem('im-pal', 'violeta')); await pg.reload(); await pg.waitForTimeout(500);
  confere('paleta de teste antiga é ignorada; tema continua guardado', (await pg.evaluate(() => document.documentElement.getAttribute('data-pal'))) === 'ambar' && (await pg.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light');

  // Celular: só ícones no tema, painel ocupa a largura
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(150);
  const tops = await pg.$eval('.tops', e => { const r = e.getBoundingClientRect(); return [Math.round(r.height), Math.round(r.right)]; });
  confere('no celular sino e tema numa linha só, dentro da tela', tops[0] <= 44 && tops[1] <= 390, tops.join(' '));
  await abre();
  const bx = await pg.$eval('.npan', e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  confere('painel no celular com 16 px de margem', bx[0] === 16 && bx[1] === 374, bx.join(','));
  confere('sem rolagem lateral', (await pg.evaluate(() => document.documentElement.scrollWidth)) <= 390);

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
