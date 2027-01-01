/** Testes sem rede nem navegador. Todas as mudanças ocorrem em cópias descartáveis. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cp, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';
import { checkSite, loadScript } from './lib/conferir.mjs';
import { SKILL, registry, centsIn, durationIn } from './lib/estatico.mjs';
import { validar } from './lib/cenario.mjs';
import { parseHtml } from './lib/html.mjs';
import { verificarScripts } from './lib/sintaxe.mjs';

const executar = promisify(execFile);
const raiz = join(SKILL,'assets','modelos');
const teste = async (pasta,final=false) => (await checkSite(pasta,{final,parts:['estatico']})).report.results.filter(r=>r.estado==='reprovado');
const inserir = fragmento => ['</body>',fragmento+'</body>'];
const alteracoes = {
  cadeira:[
    ['grade de minutos truncada', ['data-grade="60"','data-grade="2"'], /configuração da agenda inválida/],
    ['antecedência negativa', ['data-antecedencia="30"','data-antecedencia="-1"'], /configuração da agenda inválida/],
    ['horizonte não numérico', ['data-horizonte="60"','data-horizonte="sempre"'], /configuração da agenda inválida/],
    ['quantidade de dias visíveis inválida', ['data-dias="6"','data-dias="0"'], /configuração da agenda inválida/],
    ['turno ausente em dia aberto', ['data-dia="1" data-turnos="09:00-12:00 13:00-19:00"','data-dia="1"'], /linha da agenda sem data-turnos/],
    ['dia ausente em turno', ['data-dia="1" data-turnos=','data-turnos='], /linha da agenda sem data-dia/],
    ['preço com duas moedas', ['R$ 45','R$ 45 €'], /preço escrito/],
    ['preço com dígitos separados', ['R$ 45','R$ 4 5'], /preço escrito/],
    ['preço sem campo visível', ['<b data-preco>R$ 45</b>',''], /serviço sem preço/],
    ['preço sem cadastro', ['data-centavos="4500" data-online','data-online'], /serviço sem data-centavos/],
    ['serviço sem duração cadastrada', ['data-min="40" data-centavos="4500"','data-centavos="4500"'], /serviço sem data-min/],
    ['serviço sem nome', ['<span data-nome>Corte</span>',''], /serviço sem nome/],
    ['código duplicado de serviço', ['data-servico="barba"','data-servico="corte"'], /código de serviço/],
    ['horário de segunda sobrescrito pelo domingo fechado', ['data-dia="0" data-turnos=""','data-dia="1" data-turnos=""'], /dia da semana repetido/],
    ['data-dia deve ser um dia só', ['data-dia="0" data-turnos=""','data-dia="0 6" data-turnos=""'], /dia da semana inválido/],
    ['feriado impossível', ['data-excecao="12-25"','data-excecao="02-30"'], /data de exceção inválida/],
    ['ano comum', ['data-excecao="12-25"','data-excecao="2027-02-29"'], /data de exceção inválida/],
    ['feriado repetido', ['data-excecao="12-25"','data-excecao="01-01"'], /exceção repetida/],
    ['imagem remota',inserir('<img src="https://invalid.invalid/banner.jpg" alt="Visão geral da escala">'),/abre sem internet/],
    ['duração presencial', ['data-duracao>15 min','data-duracao>90 min'], /duração escrita/],
    ['hora escrita inválida',['9h às 12h','33h às 12h'], /horário escrito/],
    ['minuto escrito inválido',['9h às 12h','8h60 às 12h'], /horário escrito/],
    ['sobreposição na virada do dia', ['09:00-12:00 13:00-19:00"><th scope="row">Segunda</th><td>9h às 12h, 13h às 19h','22:00-10:00"><th scope="row">Segunda</th><td>22h às 10h'], /turnos sobrepostos na semana/],
    ['preço decimal truncado', ['R$ 45','R$ 4,5'], /preço escrito/],
    ['preço negativo', ['R$ 45','R$ -45'], /preço escrito/],
    ['duração', ['data-duracao>40 min','data-duracao>60 min'], /duração escrita/],
    ['duração em horas', ['data-duracao>1h10','data-duracao>1h40'], /duração escrita/],
    ['sobreposição', ['09:00-12:00 13:00-19:00"><th scope="row">Segunda</th><td>9h às 12h, 13h às 19h','09:00-12:00 11:00-19:00"><th scope="row">Segunda</th><td>9h às 12h, 11h às 19h'], /turnos sobrepostos/],
    ['turnos V2', inserir('<p data-periods="10:00-13:00,11:00-14:00">10h às 13h, 11h às 14h</p>'),/turnos sobrepostos/],
    ['preço', ['R$ 45','R$ 49'], /preço escrito/],
    ['horário', ['9h às 12h','8h às 12h'], /horário escrito/],
    ['idioma', ['lang="pt-BR"',''], /lang válido/],
    ['ícone', [/<link rel="icon"[^>]+>/,''], /sem ícone/],
    ['imagem', inserir('<img src="naoexiste.png" alt="Logo">'),/naoexiste/],
    ['alt', inserir('<img src="icone.svg">'), /sem alt/],
    ['ARIA', inserir('<button aria-controls="naoexiste">Abrir</button>'), /aria-controls/],
    ['âncora', inserir('<a href="#naoexiste">Ir</a>'), /naoexiste/],
    ['ID', inserir('<b id="rep"></b><div id="rep"></div>'), /id="rep"/],
    ['script clássico', inserir('<script>let preco = ;</script>'), /sintaxe JavaScript/],
    ['título', inserir('<h1>Segundo título</h1>'), /título principal/],
    ['zoom', ['width=device-width','width=device-width, user-scalable=no'], /ampliar/],
    ['WhatsApp', inserir('<a href="https://wa.me/123">Enviar</a>'), /sem número válido/],
    ['módulo', inserir('<script type="module">export const erro = ;</script>'), /sintaxe JavaScript/],
    ['preço em página V2', inserir('<div data-price-cents="1990"><span data-amount>R$ 10,00</span></div>'), /preço escrito/],
    ['turnos em página V2', inserir('<div data-periods="10:00-17:00">9h às 17h</div>'), /horário escrito/],
    ['fuso', ['America/Sao_Paulo','Fuso/Inexistente'], /fuso inválido/],
    ['turno inválido', ['09:00-12:00','29:00-12:00'], /intervalo de atendimento/]
  ],
  programa:[
    ['sessão sem fim', ['data-inicio="17:00" data-fim="18:00"','data-inicio="17:00"'], /horário de sessão incompleto/],
  ],
  grito:[
    ['sobreposição em linha de dias consecutivos', ['14:00-22:00"><dt>Segunda a quinta</dt><dd>14h às 22h','00:30-01:30 23:00-01:00"><dt>Segunda a quinta</dt><dd>0h30 às 1h30, 23h às 1h'], /turnos sobrepostos na semana/],
    ['sobreposição de sábado para domingo', ['14:00-23:00"><dt>Sexta e sábado</dt><dd>14h às 23h','18:00-16:00"><dt>Sexta e sábado</dt><dd>18h às 16h'], /turnos sobrepostos na semana/],
    ['dia repetido no grupo', ['data-dias="5 6"','data-dias="5 5"'], /dia da semana repetido/],
  ],
  oficio:[
    ['preço A3 sem script',['data-centavos="800"','data-centavos="990"'],/preço sem JavaScript/],
    ['opcional',['+ R$ 2,50','+ R$ 2,70'], /preço escrito/],
    ['máximo',['max="500"','max="400"'], /limite exibido/]
  ],
  morada:[['preço de imóvel',['R$ 720.000','R$ 750.000'],/preço escrito/]],
  sessao:[
    ['assentos inexistentes',['data-columns="6"','data-columns="5"'],/lugar ocupado inexistente/],
    ['limite de lugares',['data-limit="4"','data-limit="3"'],/limite exibido/],
    ['horário de cinema',['>17h</button>','>18h</button>'],/sessão sem JavaScript/],
    ['ingresso desatualizado',['R$ 24,00','R$ 20,00'],/preço sem JavaScript/]
  ],
  aula:[['resposta inválida',['data-answer="0"','data-answer="8"'], /alternativa correta/]],
  rota:[['tempo visível',['35 min','45 min'],/tempo divergente/],['duração inválida',['data-minutes="35"','data-minutes="0"'],/valor inválido/]]
};

export async function regressoes(report) {
  async function caso(nome, verificar) {
    try { await verificar(); report.pass(nome); }
    catch(e){ report.fail(nome,e.message); }
  }
  const tmp=await mkdtemp(join(tmpdir(),'sixm-v4-'));
  try {
    for(const id of Object.keys(registry.modelos)) {
      const dir=join(raiz,id);
      await caso(id+' · original válido',async()=>{
        assert.deepEqual(await teste(dir),[]);
        assert.equal(typeof (await loadScript(id)).default, 'function');
        const html=await readFile(join(dir,'index.html'),'utf8');
        assert.equal(parseHtml(html).elements.find(n=>n.tag==='html').attrs['data-modelo'],id);
      });
      await caso(id+' · exemplo bloqueado no modo final',async()=>{
        assert.ok((await teste(dir,true)).some(r=>r.causa?.includes('data-demo')));
      });
    }
    for (const [id, casos] of Object.entries(alteracoes)) {
      const dir=join(tmp,id);
      await cp(join(raiz,id),dir,{recursive:true});
      const file=join(dir,'index.html');
      const original=await readFile(file,'utf8');
      for(const [nome,[antes,depois],padrao] of casos) {
        await caso(id+' · detecta '+nome,async()=>{
          const erro=original.replace(antes,depois);
          assert.notEqual(erro===original,true,'A edição não atingiu a amostra');
          await writeFile(file,erro);
          const lista=await teste(dir);
          assert.ok(lista.length && lista.every(r=>padrao.test(r.cenario+' '+r.causa)),JSON.stringify(lista));
        });
      }
      await writeFile(file,original);
      await caso(id+' · restauração',async()=>assert.deepEqual(await teste(dir),[]));
    }
    await caso('sintaxe de arquivo externo',async()=>{
      await writeFile(join(tmp,'rota','app.js'),'const rota = ;');
      assert.ok((await teste(join(tmp,'rota'))).some(r=>r.cenario==='sintaxe JavaScript' && r.causa.includes('app.js')));
    });
    const agenda=await readFile(join(raiz,'programa','index.html'),'utf8');
    const trecho=agenda.split('/* agenda:inicio */')[1].split('/* agenda:fim */')[0];
    const {intervalo,conflita}=runInNewContext(trecho+';({intervalo,conflita})',{}, {timeout:1000});
    const a=intervalo('2027-12-31',1410,30);
    for(const [nome,inicio,fim,esperado] of [['virada do ano',10,60,true],['horários contíguos',30,100,false],['sem conflito',60,90,false]]) {
      await caso('programa · '+nome, async()=>{
        const b=intervalo('2028-01-01',inicio,fim);
        assert.equal(conflita(a,b),esperado);
        assert.equal(conflita(b,a),esperado);
      });
    }
    await caso('programa · 20 minutos após a meia-noite',async()=>{
      const b=intervalo('2028-01-01',10,60);
      assert.equal(Math.min(a.end,b.end)-Math.max(a.start,b.start),20);
    });
    await caso('galeria e paletas',async()=>{
      const galeria=await readFile(join(SKILL,'assets','galeria.html'),'utf8');
      const info=JSON.parse(parseHtml(galeria).elements.find(n=>n.attrs.id==='data').raw);
      assert.deepEqual(Object.keys(info),Object.keys(registry.modelos));
      assert.equal(Object.values(info).reduce((n,m)=>n+Math.max(1,m.cores.length),0),100);
      for(const nome of ['galeria','estilos','paletas','exemplos']){
        const html=await readFile(join(SKILL,'assets',nome+'.html'),'utf8');
        assert.deepEqual(await verificarScripts({pages:new Map([[nome,parseHtml(html)]]),files:[]}),[]);
      }
    });
    await caso('preço com sinal e uma casa decimal',async()=>{
      assert.deepEqual(['R$ 4,5','R$ -45','-R$ 1.230,45','€ 1,000.2','2.1,34','10,2,2','4,','1.2.3','R$ --1'].map(centsIn),[450,-4500,-123045,100020,null,null,null,null,null]);
    });
    await caso('moedas, frações e agrupamentos de milhar',async()=>{
      assert.deepEqual(['1 299,95 €','€ 1\u202f299,9','-1.200,00 BRL','+ R$ 2,50 / un.','R$ 45 €','R$ 45 R$','4 5','4, 5','1 234.500,00','R$ 4 5','1 23 456','1.000,01 €'].map(centsIn),
                       [129995,129990,-120000,250,null,null,null,null,null,null,null,100001]);
    });
    await caso('agenda · ano bissexto e exceção recorrente coexistem',async()=>{
      const file=join(tmp,'cadeira','index.html');
      const html=await readFile(file,'utf8');
      await writeFile(file,html.replace('data-excecao="12-25"','data-excecao="02-29"').replace('data-excecao="01-01"','data-excecao="2028-02-29"'));
      assert.deepEqual(await teste(join(tmp,'cadeira')),[]);
      await writeFile(file,html);
    });
    await caso('durações em texto',async()=>{
      assert.deepEqual(['40 min','1h10','1h 10 min','1h','1h80','2 minutos','1d'].map(durationIn),[40,70,70,60,null,2,null]);
    });
    await caso('agenda sem duplicatas ou junção de turnos contíguos',async()=>{
      const src=await readFile(join(SKILL,'assets/nucleo/nucleo.js'),'utf8');
      const ranges=runInNewContext(src+';SixM.periods',{document:{documentElement:{dataset:{}}},window:{matchMedia:()=>({})}},{timeout:1000});
      for (const [input,want] of [['11:00-19:00 09:00-12:00 09:00-12:00',[[540,1140]]],['09:00-12:00 12:00-16:00',[[540,720],[720,960]]],['21:00-01:00 23:00-02:00',[[1260,1560]]],['24:00-09:00 10:99-11:00',[]]]) assert.deepEqual(JSON.parse(JSON.stringify(ranges(input))),want);
    });
    await caso('valores monetários' ,async()=>{
      assert.deepEqual(['R$ 1.234,50','19,90 €','R$ 0,00','R$ 720.000'].map(centsIn),[123450,1990,0,72000000]);
    });
    await caso('cenários · rejeitar roteiro vazio ou incompleto',async()=>{
      assert.throws(()=>validar([])); assert.throws(()=>validar([{clicar:'#teste'}]));
      assert.throws(()=>validar([{total:'#teste',centavos:1.75}]));
      validar([{alterar:'#amount',valor:2,total:'#subtotal',centavos:1600}]);
    });
    await caso('criador · tema, espaço, acento e destino ocupado',async()=>{
      const destino=join(tmp,'Gráfica azul');
      const args=[join(SKILL,'scripts','criar.mjs'),'oficio',destino,'gelo'];
      await executar(process.execPath,args);
      assert.match(await readFile(join(destino,'index.html'),'utf8'),/<html [^>]*data-cores="gelo"/);
      await assert.rejects(executar(process.execPath,args),e=>e.code===64);
      assert.deepEqual(await teste(destino),[]);
    });
  } finally { await rm(tmp,{recursive:true,force:true}); }
}
