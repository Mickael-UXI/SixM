#!/usr/bin/env node
/** Exercita a exportação real para uma pasta independente, em todas as combinações do catálogo. */
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { registry, SKILL } from '../sixm-v4/scripts/lib/estatico.mjs';
import { checkSite } from '../sixm-v4/scripts/lib/conferir.mjs';
const exec=promisify(execFile);
const temp=await mkdtemp(join(tmpdir(),'sixm-variantes-'));
let count=0;
try{
  for(const [name,info] of Object.entries(registry.modelos)){
    const palettes=Object.keys(info.cores);
    for(const id of palettes.length?palettes:['']){
      const folder=join(temp,name+'-'+(id||'base'));
      await exec(process.execPath,[join(SKILL,'scripts/criar.mjs'),name,folder,id||'padrao']);
      const {site,report}=await checkSite(folder,{parts:['estatico']});
      const attributes=site.main.elements.find(e=>e.tag==='html').attrs;
      assert.deepEqual(report.results.filter(r=>r.estado==='reprovado'),[],name+' '+id);
      if(info.atributo)assert.equal(attributes[info.atributo]??'',id,name+' '+id);
      assert.doesNotMatch(site.main.source,/data-sixm-preview/);
      count++;
    }
    console.log(name, '·',palettes.length||1);
  }
  assert.equal(count,100);
  console.log(count,'combinações exportadas e verificadas em arquivos locais.');
} finally {await rm(temp,{recursive:true,force:true});}
