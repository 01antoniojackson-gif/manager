// Teste de ponta a ponta da conferência de bocais (aba Aspersores), no modo local.
// Uso: node tools/testes/t_conferencia.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// abre uma aba pelo menu; no celular, as que não estão na barra ficam em "Mais"
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SAIDA = path.resolve(__dirname, 'saida');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(600);
  const D = () => pg.evaluate(() => window.__im.D.conferencias);
  const topo = async () => (await pg.textContent('#wiz .wbar b')) || '';

  // Mapas novos dos pivôs 09 e 10
  await vai(pg, 'asp'); await pg.waitForTimeout(100);
  const botoes = await pg.$$eval('[data-ap]', x => x.map(e => e.textContent));
  confere('pivôs 09 e 10 agora têm mapa', botoes.some(t => t === 'Pivô 09') && botoes.some(t => t === 'Pivô 10'), botoes.join(' | '));
  await pg.click('[data-ap="p10"]'); await pg.waitForTimeout(100);
  const main = await pg.textContent('#main');
  confere('Pivô 10: carta SB-ARS-151-26, 106 saídas com aspersor e canhão', main.includes('SB-ARS-151-26') && main.includes('106 aspersores') && main.includes('canhão na ponta: R55 #90 AZUL'));
  const qtd = await pg.evaluate(() => { const d = window.__im.D.aspersores.p10; return d.itens.filter(x => x.t === 'a').reduce((s, x) => s + (x.x2 ? 2 : 1), 0); });
  confere('Pivô 10: 107 bocais contando a saída dupla (igual à lista de materiais)', qtd === 107, qtd);
  const q9 = await pg.evaluate(() => { const d = window.__im.D.aspersores.p09; return [d.meta.comprimento, d.itens.filter(x => x.t === 'a').reduce((s, x) => s + (x.x2 ? 2 : 1), 0), d.itens.filter(x => x.t === 'T').length]; });
  confere('Pivô 09: 397,36 m, 162 bocais, 7 torres', q9[0] === 397.36 && q9[1] === 162 && q9[2] === 7, q9.join(','));

  // Abre a conferência
  confere('cartão Conferência de bocais aparece', (await pg.textContent('#cardConf h3')).includes('nenhuma ainda'));
  await pg.click('[data-act="confNova"]'); await pg.waitForSelector('#wiz .cfi');
  confere('abre no vão 1 com 0 de 106', (await topo()).includes('0 de 106 saídas'), await topo());
  confere('mostra o bocal esperado (saída 1 do vão 1: bocal 6 dourado)', (await pg.textContent('#cf-3')).includes('Bocal 6') && (await pg.textContent('#cf-3')).includes('dourado'));
  await pg.click('#cf-3 [data-c="ok"]');
  confere('OK marca a saída', (await pg.getAttribute('#cf-3', 'class')).includes(' cok'));
  // diferente: saída 5 (bocal 6) estava com 7; saída 7 sem bocal
  await pg.click('#cf-5 [data-c="dif"]');
  await pg.click('#cf-5 [data-c="fecha"]');
  confere('pede o bocal que estava', (await pg.textContent('#cfMsg')).includes('Escolha o bocal'));
  await pg.selectOption('#cf-5 select', '6');
  await pg.click('#cf-5 [data-c="fecha"]');
  confere('não aceita o mesmo bocal da carta', (await pg.textContent('#cfMsg')).includes('mesmo da carta'));
  await pg.selectOption('#cf-5 select', '7'); await pg.fill('#cf-5 [data-co]', 'bocal trocado');
  await pg.click('#cf-5 [data-c="fecha"]');
  confere('mostra o que estava', (await pg.textContent('#cf-5')).includes('Estava') && (await pg.textContent('#cf-5')).includes('bocal 7'));
  await pg.click('#cf-7 [data-c="dif"]'); await pg.selectOption('#cf-7 select', 'sem'); await pg.click('#cf-7 [data-c="fecha"]');
  await pg.click('[data-c="vaook"]');
  confere('"Vão todo OK" completa o vão 1 (13 saídas)', (await topo()).includes('13 de 106') && (await topo()).includes('2 diferentes'), await topo());
  confere('Finalizar fica bloqueado até conferir tudo', await pg.isDisabled('[data-c="fim"]'));
  await pg.screenshot({ path: path.join(SAIDA, 'conf-campo.png') });

  // Salvar parcial e continuar depois
  await pg.click('[data-c="parcial"]'); await pg.waitForTimeout(300);
  let cs = Object.values(await D());
  confere('salva parcial como "aberta"', cs.length === 1 && cs[0].status === 'aberta' && Object.keys(cs[0].itens).length === 13);
  confere('histórico mostra a conferência aberta', (await pg.textContent('#cardConf')).includes('Aberta') && (await pg.textContent('#cardConf')).includes('13 de 106'));
  await pg.click('[data-act="confNova"]'); await pg.waitForSelector('#wiz .cfi');
  confere('continua do vão 2', (await topo()).includes('13 de 106') && (await pg.textContent('.cfhd b')).toLowerCase().startsWith('vão 2'), await pg.textContent('.cfhd b'));
  // resto tudo OK, vão por vão
  for (let i = 0; i < 6; i++) {
    if (await pg.$('[data-c="vaook"]')) await pg.click('[data-c="vaook"]');
    const prox = await pg.$('.acts [data-cv]');
    if (!prox) break;
    await prox.click(); await pg.waitForTimeout(50);
  }
  confere('todas as 106 conferidas', (await topo()).includes('106 de 106'), await topo());
  // fechar e reabrir mantém o rascunho no aparelho
  await pg.click('[data-cx]'); await pg.waitForTimeout(400);
  await pg.click('[data-act="confNova"]'); await pg.waitForSelector('#wiz .cfi');
  confere('rascunho guardado no aparelho', (await topo()).includes('106 de 106'));
  await pg.fill('#cfR', '');
  await pg.click('[data-c="fim"]');
  confere('pede responsável', (await pg.textContent('#cfMsg')).includes('responsável'));
  await pg.fill('#cfR', 'João (operador)'); await pg.fill('#cfO', 'Conferido com o pivô parado.');
  await pg.click('[data-c="fim"]'); await pg.waitForTimeout(300);
  cs = Object.values(await D());
  const c = cs[0], cid = Object.keys(await D())[0];
  confere('finaliza: 104 OK, 2 diferentes', cs.length === 1 && c.status === 'finalizada' && c.resp === 'João (operador)' && Object.values(c.itens).filter(i => i.r === 'ok').length === 104 && c.itens[5].b === 7 && c.itens[7].sem === true);

  // Resultado
  confere('ao finalizar, o resultado já abre', !!(await pg.$('.cfdet')));
  const det = await pg.textContent('#cardConf');
  confere('resumo: % OK e a trocar', det.includes('98,1%') && det.includes('A trocar'), det.slice(0, 300));
  confere('lista do que trocar: 2 bocais nº 6', (await pg.textContent('.cflist')).replace(/\s/g, '').includes('Bocal6dourado2'), await pg.textContent('.cflist'));
  confere('tabela esperado × encontrado', det.includes('Sem bocal') && det.includes('bocal 7'));
  const aneis = await pg.$$eval('#aspSvg circle[fill="none"]', x => x.length);
  confere('desenho destaca as 2 saídas diferentes', aneis === 2, aneis);
  await pg.screenshot({ path: path.join(SAIDA, 'conf-resultado.png'), fullPage: true });
  await pg.click('[data-act="confCorr"][data-s="5"]'); await pg.waitForTimeout(200);
  confere('marcar corrigido', (await D())[cid].itens[5].corr && (await pg.textContent('#cardConf')).includes('Trocado 30/11'.replace('30/11', new Date().toLocaleDateString('pt-BR').slice(0, 5))) && (await pg.textContent('#cardConf')).includes('1 já corrigida'));
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-act="confPdf"]')]);
  const pp = path.join(SAIDA, 'conferencia.pdf'); await dl.saveAs(pp); const pb = fs.readFileSync(pp).toString('latin1');
  confere('PDF da conferência com o que trocar e as diferenças', pb.startsWith('%PDF-') && pb.includes('O que trocar') && pb.includes('sem bocal') && pb.includes('corrigido'));
  const [dx] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-act="confXls"]')]);
  const xp = path.join(SAIDA, 'conferencia.xlsx'); await dx.saveAs(xp); const xb = fs.readFileSync(xp).toString('utf8');
  confere('Excel da conferência', xb.startsWith('PK') && xb.includes('name="Conferência"'));

  // Falta trocar: só as pendentes, por vão
  const ft = await pg.textContent('#cardTroca');
  confere('"Falta trocar" mostra só a pendente (saída 7, sem bocal) e não a já trocada', ft.includes('1 saída') && ft.includes('Saída 7') && ft.includes('sem bocal') && !ft.includes('Saída 5') && (await pg.$$('#cardTroca .tri')).length === 1, ft.slice(0, 200));
  confere('agrupa pelo vão com a saída do vão e a do centro', (await pg.textContent('#cardTroca .trh')).startsWith('Vão 1') && ft.includes('7ª do centro'));
  confere('tabela "Saídas diferentes da carta" continua com as 2', (await pg.$$eval('#cardConf table.t', t => t[t.length - 1].querySelectorAll('tbody tr').length)) === 2);
  confere('painel geral de trocas pendentes mostra Pivô 10 com 1', (await pg.textContent('#cardPend')).includes('Pivô 10') && (await pg.textContent('#cardPend .bn')) === '1');
  const [dt] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-act="trocaPdf"]')]);
  const tp = path.join(SAIDA, 'folha-troca.pdf'); await dt.saveAs(tp); const tb = fs.readFileSync(tp).toString('latin1');
  confere('folha de troca em PDF', tb.startsWith('%PDF-') && tb.includes('Folha de troca') && tb.includes('Trocado por') && !tb.includes('estava: bocal 7'));
  await pg.click('[data-act="trocaTxt"]'); await pg.waitForTimeout(150);
  const zap = await pg.evaluate(() => navigator.clipboard.readText());
  confere('texto para WhatsApp', zap.includes('*Pivô 10 · falta trocar (1)*') && zap.includes('*Vão 1 (centro → torre 1)*') && zap.includes('Saída 7 (7ª do centro): colocar 6') && zap.includes('SEM BOCAL'));
  await pg.screenshot({ path: path.join(SAIDA, 'conf-falta.png'), fullPage: true });
  await pg.click('#cardTroca [data-act="confCorr"]'); await pg.waitForTimeout(200);
  confere('marcar trocado esvazia a lista', (await pg.textContent('#cardTroca')).includes('Nada a trocar') && (await pg.textContent('#cardPend')).includes('Nenhum bocal a trocar'));

  // Conferência aberta de outro dia avisa
  await pg.evaluate(() => { const D = window.__im.D; D.conferencias.velha = { pivo: 'p09', ini: '2026-01-02', status: 'aberta', itens: { 3: { r: 'ok', e: 6 } }, resp: 'x', total: 161 }; });
  await pg.click('[data-ap="p09"]'); await pg.waitForTimeout(150);
  confere('avisa conferência aberta de outro dia', (await pg.textContent('#cardConf')).includes('aberta desde 02/01/2026') && (await pg.textContent('[data-act="confNova"]')).includes('Continuar'));

  // Mantém as funções de consulta
  await pg.click('[data-ap="p10"]'); await pg.fill('#aspQ', '1'); await pg.waitForTimeout(150);
  confere('consulta por vão continua funcionando', !!(await pg.$('#aspRes')));

  // v0.6.2: cancelar, excluir só o dono, histórico geral, evolução
  await pg.click('[data-ap="p09"]'); await pg.waitForTimeout(100);
  await pg.click('[data-act="confCan"][data-id="velha"]'); await pg.waitForTimeout(100);
  confere('cancelar pede confirmação', (await pg.textContent('[data-act="confCan"][data-id="velha"]')).includes('Confirmar'));
  await pg.click('[data-act="confCan"][data-id="velha"]'); await pg.waitForTimeout(250);
  const vel = await pg.evaluate(() => window.__im.D.conferencias.velha);
  confere('conferência cancelada continua guardada, com data', vel && vel.status === 'cancelada' && vel.canc && vel.canc.em);
  confere('cancelada aparece no histórico do pivô e libera nova conferência', (await pg.textContent('#cardConf')).includes('Cancelada') && (await pg.textContent('[data-act="confNova"]')).includes('Conferir bocais') && !(await pg.textContent('#cardConf')).includes('aberta desde'));
  confere('cancelada não tem botão Cancelar', !(await pg.$('[data-act="confCan"][data-id="velha"]')));
  confere('dono vê Excluir', !!(await pg.$('[data-act="confDel"][data-id="velha"]')));
  await pg.evaluate(() => { window.__im.S.isOwner = false; }); await pg.click('[data-ap="p10"]'); await pg.click('[data-ap="p09"]'); await pg.waitForTimeout(100);
  confere('quem não é o dono não vê Excluir', !(await pg.$('[data-act="confDel"]')));
  await pg.evaluate(() => { window.__im.S.isOwner = true; });
  // histórico geral
  const hist = await pg.textContent('#cardHist');
  confere('histórico geral lista as 2 conferências de todos os pivôs', (await pg.$$('#cardHist tbody tr')).length === 2 && hist.includes('Pivô 10') && hist.includes('Pivô 09') && hist.includes('Cancelada'), hist.slice(0, 200));
  await pg.selectOption('#hcP', 'p10'); await pg.waitForTimeout(100);
  confere('filtro por pivô', (await pg.$$('#cardHist tbody tr')).length === 1 && (await pg.textContent('#cardHist tbody')).includes('Pivô 10'));
  await pg.selectOption('#hcP', ''); await pg.fill('#hcAte', '2026-06-30'); await pg.dispatchEvent('#hcAte', 'change'); await pg.waitForTimeout(100);
  confere('filtro por período', (await pg.$$('#cardHist tbody tr')).length === 1 && (await pg.textContent('#cardHist tbody')).includes('02/01/2026'));
  await pg.fill('#hcAte', ''); await pg.dispatchEvent('#hcAte', 'change'); await pg.waitForTimeout(100);
  const [dh] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-act="histXls"]')]);
  const hp = path.join(SAIDA, 'historico.xlsx'); await dh.saveAs(hp); const hb = fs.readFileSync(hp).toString('utf8');
  confere('Excel do histórico com as abas Conferências e Diferenças', hb.startsWith('PK') && hb.includes('name="Conferências"') && hb.includes('name="Diferenças"'));
  await pg.click('#cardHist tbody tr:has-text("Pivô 10") [data-act="histVer"]'); await pg.waitForTimeout(250);
  confere('tocar no histórico abre a conferência no pivô', (await pg.textContent('.ptitle')).includes('Pivô 10') && !!(await pg.$('.cfdet')));
  // evolução
  confere('evolução com 1 conferência: só o ponto', !!(await pg.$('#cardConf .cfev')) && !(await pg.$('#cardConf .cfev polyline')) && (await pg.textContent('#cardConf .cfev')).includes('98,1%'));
  await pg.evaluate(() => { const D = window.__im.D, a = D.aspersores.p10.itens.filter(x => x.t === 'a'), it = {}; a.forEach((x, k) => { it[x.s] = k < 10 ? { r: 'dif', e: x.b, b: null, sem: true, corr: '2026-10-02' } : { r: 'ok', e: x.b }; }); D.conferencias.antiga = { pivo: 'p10', ini: '2026-10-01', fim: '2026-10-01', status: 'finalizada', itens: it, resp: 'Ana', total: 106 }; });
  await pg.click('[data-ap="p09"]'); await pg.click('[data-ap="p10"]'); await pg.waitForTimeout(150);
  confere('evolução com 2 conferências: linha de 90,6% para 98,1%', !!(await pg.$('#cardConf .cfev polyline')) && (await pg.textContent('#cardConf .cfev')).includes('90,6%') && (await pg.textContent('#cardConf .cfev')).includes('01/10'));
  await pg.screenshot({ path: path.join(SAIDA, 'conf-historico.png'), fullPage: true });

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
