# Vendra local

## Abrir

Abra `Abrir-Vendra.html` no navegador. Para desenvolver, execute `Iniciar-Vendra.cmd` e acesse http://127.0.0.1:5180/.

O aplicativo usa armazenamento local do navegador. O comportamento de arquivos HTML abertos diretamente varia conforme o navegador. Para uso consistente, prefira a versão iniciada pelo servidor local, sempre no mesmo endereço e perfil.

## Verificações automatizadas

Na pasta do projeto, execute:

    npm run build
    npx tsc --noEmit
    node testes/checkout.mjs
    node testes/analytics.mjs
    node testes/financeiro.mjs
    node testes/telas.mjs
    node testes/operacao.mjs

Os testes de checkout usam um banco simulado. Eles cobrem cálculo, baixa e devolução de estoque, caixa, cancelamento e falta de estoque.

## Financeiro

Vendas concluídas entram no faturamento na data da venda. Ordens entram na data da conclusão com o valor final informado. O recebimento da OS baixa o valor a receber e não gera receita adicional. Recebimentos em dinheiro exigem caixa aberto. Estornos geram lançamentos negativos no período do estorno.

Ordens antigas sem data de conclusão usam a data de criação como referência. Ordens antigas sem valor final precisam ser corrigidas. Os indicadores são operacionais e não substituem escrituração contábil ou emissão fiscal.

## Administração da plataforma

O cadastro de lojas foi retirado do dashboard e da navegação do lojista. A tela anterior permanece no código como referência para uma futura área administrativa.

Metas futuras informadas pelo responsável

- Distribuição instalável para Windows em formato .exe.
- Login com serviço hospedado na internet.
- Dados operacionais locais no computador de cada cliente.

## Conferência antes de operar

1. Em um ambiente de teste, cadastre um produto com estoque e um cliente.
2. Abra o caixa com fundo inicial e conclua uma venda em dinheiro. Confira troco e saldo.
3. Confira o histórico, cancele a venda de teste e verifique a reposição do estoque e a retirada no caixa.
4. Crie uma ordem, altere o status e confira a prévia de impressão com campos opcionais vazios.
5. Registre um suprimento e uma sangria. Confira o fechamento e o histórico do turno.
6. Verifique os dados após fechar e reabrir o navegador no mesmo endereço.

Antes de usar com dados reais, conclua os testes no navegador e estabeleça um processo de cópia e recuperação dos dados. Esta versão local ainda não oferece sincronização entre computadores ou operação fiscal certificada.
