#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
const cwd=fileURLToPath(new URL('../sixm-v4/',import.meta.url));
const dir=mkdtempSync(resolve(tmpdir(),'sixm-test-'));
try{
  for(const args of [
    ['scripts/test-all.mjs','--static','--out',dir],
    ['--test','assets/aplicacao/cais.test.mjs','assets/estudio/cinema.test.mjs','scripts/estudio.test.mjs']
  ]){
    const code=spawnSync(process.execPath,args,{cwd,stdio:'inherit'}).status;
    if(code!==0){process.exitCode=code??1; break;}
  }
} finally {rmSync(dir,{recursive:true,force:true});}
