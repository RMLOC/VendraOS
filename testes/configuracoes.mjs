import { build } from 'esbuild';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const result=await build({stdin:{contents:`
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {SettingsPage} from './src/pages/SettingsPage';
export const pages=['/configuracoes','/configuracoes/equipe','/configuracoes/loja','/configuracoes/impressao','/configuracoes/metas'].map(path=>
renderToStaticMarkup(React.createElement(MemoryRouter,{initialEntries:[path]},React.createElement(SettingsPage))));
`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'node',format:'cjs',external:['react','react-dom','react-router-dom'],loader:{'.css':'empty'},plugins:[{name:'mocks',setup(b){
 b.onResolve({filter:/useAuth$/},()=>({path:'auth',namespace:'mock'}));
 b.onResolve({filter:/lib\/db$/},()=>({path:'db',namespace:'mock'}));
 b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='auth'?"export const useAuth=()=>({store:{id:1,name:'Loja'}});":"export const db={};"}));
}}]});
const mod={exports:{}};
new Function('require','module','exports',result.outputFiles[0].text)(require,mod,mod.exports);
for(const [i,label] of ['Configurações','Adicionar funcionário','Dados comerciais','Largura do papel','Meta de faturamento mensal'].entries()) assert.ok(mod.exports.pages[i].includes(label),label);
console.log('Telas de configurações verificadas.');
