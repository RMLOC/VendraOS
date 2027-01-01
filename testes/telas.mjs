import { build } from 'esbuild';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const pages = [
  ['DashboardPage','Painel da loja'], ['POSPage','Nova venda'], ['CashPage','Caixa'],
  ['OrdersPage','Ordens de serviço'], ['InventoryPage','Estoque'], ['CustomersPage','Clientes'],
  ['SalesHistoryPage','Histórico de Vendas'], ['ReportsPage','Resultados da loja'],
  ['LoginPage','Acesse sua loja'], ['StoreRegistrationPage','Gerenciamento de Lojas'], ['FinancePage','Financeiro'],
];
const contents = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
${pages.map(([name])=>`import { ${name} } from './src/pages/${name}';`).join('\n')}
export const screens = [${pages.map(([name])=>name).join(',')}].map(Page =>
  renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(Page))));
`;
const result = await build({stdin:{contents,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,
  platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-router-dom'],plugins:[{
    name:'render-context',setup(b) {
      b.onResolve({filter:/useAuth$/},()=>({path:'auth',namespace:'mock'}));
      b.onResolve({filter:/lib\/db$/},()=>({path:'db',namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='auth'
        ? "export const useAuth = () => ({ store: {id:1,name:'Loja teste'}, user: {id:1,role:'owner'}, login:async()=>true, register:async()=>true, logout:()=>{} });"
        : 'export const db = {};'}));
    }
  }]});
const mod={exports:{}};
const originalError = console.error;
try {
  console.error = (...args) => {
    if (typeof args[0] === 'string' && args[0].startsWith('Warning: useLayoutEffect does nothing on the server')) return;
    originalError(...args);
  };
  new Function('require','module','exports',result.outputFiles[0].text)(require,mod,mod.exports);
} finally { console.error = originalError; }
for(let i=0;i<pages.length;i++) {
  assert.ok(mod.exports.screens[i].includes(pages[i][1]),pages[i][0]+' sem título esperado');
  console.log('OK '+pages[i][0]);
}
console.log('Renderização inicial de '+pages.length+' telas concluída.');

