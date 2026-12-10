// Teste da X-IA (v0.9.1): painel de recomendações, análise e assistente, com uma IA simulada no lugar do Claude.
// Uso: node tools/testes/t_xia.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }

// IA simulada: o app vê "claude.use('sample')"; a base continua local (use('db') devolve null)
const FAKE = `window.__pedidos=[];window.claude={use:function(n){if(n!=='sample')return Promise.resolve(null);
 var f=async function(input,o){window.__pedidos.push({input:input,tools:o&&o.tools?o.tools.map(function(t){return t.name;}):[]});
  if(window.__falhar){var e={code:window.__falhar,message:'x'};throw e;}
  var out;if(o&&o.tools){var c=o.tools.find(function(x){return x.name==='consumo';});var r=await c.execute({de:'2026-11-01',ate:'2026-11-30',agrupar:'sistema',fazenda:'limoeiro'});
   var b=o.tools.find(function(x){return x.name==='pivos';}).execute();window.__ferr={consumo:r,pivos:b,unif:o.tools.find(function(x){return x.name==='uniformidade';}).execute({pivo:'pivo 3'}),man:o.tools.find(function(x){return x.name==='manutencao';}).execute({pivo:'07'}),al:o.tools.find(function(x){return x.name==='alertas';}).execute()};
   out='Em novembro de 2026, o pivô que mais gastou foi **'+r.itens[0].nome+'**, com '+r.itens[0].m3+' m³.\\n- Total de Limoeiro do Norte: '+r.total_m3+' m³';}
  else out='**Hoje**\\n- Atualizar os horímetros.\\n- <script>alert(1)</script> conferir os apontamentos.';
  if(o&&o.onText)o.onText({text:out.slice(0,15),delta:out.slice(0,15)});await new Promise(function(r){setTimeout(r,40);});return {text:out,truncated:false};};
 return Promise.resolve(f);}};`;

(async () => {
  const nav = await chromium.launch();
  const erros = [];

  // Sem IA (modo local puro): painel funciona, IA desligada com aviso
  let ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  let pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  await pg.click('.rail [data-go="xia"]'); await pg.waitForTimeout(200);
  const it = await pg.$$eval('.xit b', x => x.map(e => e.textContent));
  confere('painel com itens do dia', it.length >= 3, it.length + ' itens');
  confere('painel traz horímetros atrasados das duas fazendas', it.some(t => /horímetros sem atualização/.test(t)) && (await pg.textContent('.xlist')).includes('Pivô 07'));
  confere('painel junta as quedas de consumo numa linha', it.filter(t => /abaixo do normal/.test(t)).length <= 1);
  confere('painel avisa pivôs sem avaliação de uniformidade', it.some(t => /sem avaliação de uniformidade/.test(t)));
  confere('sem IA: botões desligados e aviso do app publicado', await pg.$eval('[data-act="xiaAna"]', b => b.disabled) && await pg.$eval('#xiaQ', b => b.disabled) && (await pg.textContent('.xana')).includes('funcionam no app publicado'));
  await pg.click('.xit:has-text("horímetros") [data-act="nIr"]'); await pg.waitForTimeout(150);
  confere('“Ver” leva à tela do aviso (horímetros em Pivôs)', (await pg.textContent('h1')) === 'Pivôs');
  await ctx.close();

  // Com a IA simulada
  ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(FAKE);
  pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  pg.on('dialog', d => { erros.push('dialog: ' + d.message()); d.dismiss(); });
  await pg.goto(APP); await pg.waitForTimeout(800);
  await pg.click('.rail [data-go="xia"]'); await pg.waitForTimeout(200);
  confere('com IA: botões ligados', !(await pg.$eval('[data-act="xiaAna"]', b => b.disabled)) && !(await pg.$eval('#xiaQ', b => b.disabled)));
  await pg.click('[data-act="xiaAna"]'); await pg.waitForTimeout(400);
  const ana = await pg.$eval('#xiaAna', e => [e.textContent, e.innerHTML]);
  confere('análise da IA aparece no painel', ana[0].includes('Atualizar os horímetros') && ana[1].includes('<b>Hoje</b>'));
  confere('texto da IA não vira código na página', !ana[1].includes('<script') && ana[1].includes('&lt;script&gt;'));
  const p0 = await pg.evaluate(() => window.__pedidos[0]);
  confere('pedido da análise leva os itens do painel', typeof p0.input === 'string' && p0.input.includes('Itens do painel de hoje') && p0.input.includes('horímetros'));
  await pg.click('.xsug .chip'); await pg.waitForTimeout(500);
  const msgs = await pg.$$eval('#xiaMsgs .xm', x => x.map(e => e.textContent));
  confere('sugestão vira pergunta e a resposta aparece', msgs.length === 2 && msgs[0].includes('novembro') && msgs[1].includes('m³'), msgs.join(' | ').slice(0, 160));
  const p1 = await pg.evaluate(() => window.__pedidos[1]);
  confere('assistente recebe as 12 ferramentas', p1.tools.join(',') === 'consumo,pivos,uniformidade,bocais,checklist,manutencao,umidade_solo,agua_irrigacao,pressao,energia,energia_pivos,alertas', p1.tools.join(','));
  confere('pergunta vai com as instruções da X-IA', Array.isArray(p1.input) && p1.input[0].content.includes('Você é a X-IA'));
  const fr = await pg.evaluate(() => window.__ferr);
  confere('ferramenta consumo: novembro de Limoeiro do Norte = 515.485 m³', fr.consumo.total_m3 === 515485 && fr.consumo.itens[0].nome.startsWith('Pivô 09'), fr.consumo.total_m3 + ' · ' + fr.consumo.itens[0].nome);
  confere('ferramenta pivos: 9 pivôs com a fazenda', fr.pivos.length === 9 && fr.pivos.some(x => x.pivo === 'Pivô 07' && x.fazenda === 'Jaguaruana'));
  confere('ferramentas acham o pivô pelo número (“pivo 3”, “07”)', fr.unif.length === 1 && fr.unif[0].pivo === 'Pivô 03' && fr.man.length === 1 && fr.man[0].pivo === 'Pivô 07');
  confere('ferramenta alertas devolve o painel', fr.al.length >= 3 && fr.al[0].titulo);
  // continuar a conversa
  await pg.fill('#xiaQ', 'E em outubro?'); await pg.press('#xiaQ', 'Enter'); await pg.waitForTimeout(500);
  const p2 = await pg.evaluate(() => window.__pedidos[2].input);
  confere('segunda pergunta leva o histórico da conversa', p2.length === 3 && p2[2].content === 'E em outubro?' && p2[1].role === 'assistant');
  await pg.click('[data-act="xiaLimpar"]'); await pg.waitForTimeout(100);
  confere('“Nova conversa” limpa o assistente', (await pg.$$('#xiaMsgs .xm')).length === 0 && !!(await pg.$('.xsug')));
  // erro de permissão
  await pg.evaluate(() => { window.__falhar = 'not_granted'; });
  await pg.click('.xsug .chip'); await pg.waitForTimeout(300);
  confere('sem autorização: mensagem clara', (await pg.textContent('#xiaMsgs')).includes('não foi autorizado'));
  await ctx.close();

  // Celular
  ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(FAKE);
  pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(800);
  await pg.click('.rail [data-go="xia"]'); await pg.waitForTimeout(200);
  const larg = await pg.evaluate(() => document.documentElement.scrollWidth);
  confere('celular: X-IA sem rolagem lateral', larg <= 390, larg);
  await pg.click('.xsug .chip'); await pg.waitForTimeout(500);
  confere('celular: assistente responde', (await pg.$$('#xiaMsgs .xm')).length === 2);

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
