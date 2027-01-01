# Checklist de Testes - Funcionalidades Implementadas

## Pré-requisitos
- [ ] Aplicativo compilado sem erros (`npm run build`)
- [ ] Servidor de desenvolvimento rodando (`npm run dev`)
- [ ] Banco de dados inicializado (login feito)

## 1. Navegação e Interface

### 1.1 Menu Lateral
- [ ] Nova aba "Vendas" aparece no menu
- [ ] Ícone 📋 é exibido corretamente
- [ ] Atalho F8 está indicado no menu

### 1.2 Roteamento
- [ ] Clicar em "Vendas" navega para /vendas
- [ ] Pressionar F8 funciona
- [ ] URL http://localhost:3000/vendas carrega a página
- [ ] Aba fica destacada quando na página de vendas

## 2. PDV - Vendas Básicas

### 2.1 Adicionar Produto ao Carrinho
- [ ] Digitar nome ou SKU do produto
- [ ] Produto aparece na lista de sugestões
- [ ] Pressionar Enter adiciona ao carrinho
- [ ] Botão "Adicionar" funciona
- [ ] Item aparece na tabela do carrinho

### 2.2 Ajustar Quantidade
- [ ] Botão "+" aumenta quantidade
- [ ] Botão "-" diminui quantidade
- [ ] Quantidade 0 remove o item
- [ ] Total é recalculado automaticamente

### 2.3 Descontos
- [ ] Campo de desconto por item aceita valores de 0-100
- [ ] Desconto é aplicado no total do item
- [ ] Campo de desconto global aceita valores de 0-100
- [ ] Desconto global é aplicado no subtotal
- [ ] Valores de desconto aparecem na seção de totais

## 3. PDV - Venda Livre

### 3.1 Criar Venda Livre
- [ ] Botão "+ Venda Livre" abre formulário
- [ ] Formulário tem campos: Descrição, Preço, Quantidade
- [ ] Preencher e clicar "Adicionar Venda Livre" funciona
- [ ] Item aparece no carrinho com badge "LIVRE"
- [ ] Não afeta o estoque de produtos

### 3.2 Validar Campos
- [ ] Descrição vazia não permite adicionar
- [ ] Preço <= 0 não permite adicionar
- [ ] Quantidade <= 0 não permite adicionar

## 4. PDV - Finalizar Venda

### 4.1 Selecionar Cliente
- [ ] Campo de nome do cliente aceita texto
- [ ] Cliente é salvo na venda (se preenchido)

### 4.2 Selecionar Forma de Pagamento
- [ ] Botões de pagamento funcionam
- [ ] "Dinheiro", "PIX", "Crédito", "Parcelado" são selecionáveis
- [ ] Estado visual do botão selecionado é claro

### 4.3 Pagamento em Dinheiro
- [ ] Campo "Recebido" aparece apenas para "Dinheiro"
- [ ] Digitar valor calcula troco automaticamente
- [ ] Troco é exibido em tempo real
- [ ] Troco correto é calculado (recebido - total)

### 4.4 Finalizar
- [ ] Botão "Finalizar Venda" fica desabilitado se carrinho vazio
- [ ] Clique finaliza a venda
- [ ] Modal de recibo aparece
- [ ] Carrinho é limpo após venda
- [ ] Estoque é reduzido para produtos normais

### 4.5 Impressão
- [ ] Modal de recibo mostra todos os dados
- [ ] Botão "Imprimir" chama window.print()
- [ ] Botão "Fechar" fecha o modal

## 5. Histórico de Vendas

### 5.1 Listagem
- [ ] Página carrega e mostra vendas da loja atual
- [ ] Tabela mostra: ID, Data, Subtotal, Total, Status
- [ ] Badge de status tem cor correta (verde/concluída, vermelho/cancelada, âmbar/pendente)
- [ ] Total de vendas e receita são exibidos no cabeçalho

### 5.2 Busca
- [ ] Campo de busca filtra por ID
- [ ] Campo de busca filtra por nome de cliente
- [ ] Busca é case-insensitive
- [ ] Limpar busca mostra todas as vendas

### 5.3 Visualizar Detalhes
- [ ] Botão "Ver" abre modal
- [ ] Modal mostra: data, pagamento, status
- [ ] Lista de itens é exibida corretamente
- [ ] Subtotal, desconto e total estão corretos
- [ ] Troco é exibido se aplicável

## 6. Cancelamento de Vendas

### 6.1 Cancelar Venda
- [ ] Botão "Cancelar" aparece apenas para vendas concluídas
- [ ] Clique pede confirmação
- [ ] Venda muda status para "cancelled"
- [ ] Modal fecha após cancelamento
- [ ] Lista é atualizada

### 6.2 Retorno ao Estoque
- [ ] Estoque dos produtos é retornado
- [ ] Itens de venda livre não retornam estoque (não tinha)
- [ ] Quantidade retorna corretamente (item.quantity)

### 6.3 Auditoria
- [ ] Registro de auditoria é criado
- [ ] Ação registrada: "sale.cancelled"
- [ ] Record_id é o ID da venda
- [ ] new_values contém status: "cancelled"

## 7. Exportação CSV

### 7.1 Exportar
- [ ] Botão "Exportar CSV" funciona
- [ ] Arquivo é baixado automaticamente
- [ ] Nome do arquivo segue padrão: vendas_YYYY-MM-DD.csv
- [ ] Encoding UTF-8 preserva acentos

### 7.2 Validar Conteúdo
- [ ] Cabeçalho tem colunas corretas
- [ ] Separador é ponto e vírgula
- [ ] Valores monetários têm 2 casas decimais
- [ ] Datas estão em formato legível

## 8. Integração com Caixa

### 8.1 Vendas Aparecem no Caixa
- [ ] Vendas concluídas aparecem nas transações do caixa
- [ ] Valores estão corretos
- [ ] Tipo é "sale"

### 8.2 Fechamento de Caixa
- [ ] Total de vendas é considerado no fechamento
- [ ] Diferença é calculada corretamente

## 9. Isolamento de Dados (Multi-tenant)

### 9.1 Store ID
- [ ] Vendas são filtradas por store_id
- [ ] Loja A não vê vendas da Loja B
- [ ] Estoque é isolado por loja

## 10. Responsividade

### 10.1 Layout
- [ ] Página funciona em telas pequenas
- [ ] Tabela é rolável horizontalmente
- [ ] Modal é adequado para mobile
- [ ] Botões são clicáveis em touch

## 11. Relatórios

### 11.1 Estatísticas
- [ ] Faturamento considera vendas concluídas
- [ ] Ticket médio é calculado corretamente
- [ ] Formas de pagamento são agregadas

### 11.2 Período
- [ ] Filtro "Hoje" mostra apenas vendas de hoje
- [ ] Filtro "Esta Semana" mostra vendas da semana
- [ ] Filtro "Este Mês" mostra vendas do mês

## 12. Casos de Edge

### 12.1 Venda com Múltiplos Itens
- [ ] Carrinho com 10+ itens funciona
- [ ] Totais são calculados corretamente
- [ ] Cancelamento retorna todos os itens

### 12.2 Venda com Descontos Combinados
- [ ] Desconto por item + desconto global funciona
- [ ] Total final é o esperado

### 12.3 Venda com Troco Exato
- [ ] Valor recebido = total, troco = 0
- [ ] Valor recebido < total, não permite finalizar

### 12.4 Múltiplas Vendas Livres
- [ ] Adicionar 3+ itens de venda livre funciona
- [ ] Cada um tem sua descrição e preço

## 13. Performance

### 13.1 Carregamento
- [ ] Página de histórico carrega em < 2s
- [ ] Busca é responsiva (sem lag perceptível)

### 13.2 Volume
- [ ] 100+ vendas listam sem travar
- [ ] Busca funciona com grande volume

## 14. Persistência

### 14.1 Reiniciar Aplicação
- [ ] Fechar e reabrir navegador mantém dados
- [ ] Vendas continuam listadas
- [ ] Estoque mantém valores

### 14.2 IndexedDB
- [ ] Dados são salvos no IndexedDB
- [ ] Limpar cache não apaga vendas (se não for intencional)

## Como Executar os Testes

1. **Iniciar o servidor:**
   ```bash
   npm run dev
   ```

2. **Acessar a aplicação:**
   ```
   http://localhost:3000
   ```

3. **Fazer login com credenciais de teste**

4. **Executar cada seção do checklist e marcar os itens testados**

## Reportar Problemas

Se encontrar algum problema durante os testes:

1. Anotar qual item do checklist falhou
2. Descrever o comportamento esperado vs obtido
3. Verificar console do navegador (F12) para erros
4. Tirar screenshot se aplicável
5. Reportar no sistema de issues

## Prioridade de Testes

### Alta Prioridade (Testar Primeiro)
- Seções 2, 3, 4 (PDV básico e venda livre)
- Seções 5, 6 (Histórico e cancelamento)
- Seção 9 (Isolamento de dados)

### Média Prioridade
- Seção 7 (Exportação CSV)
- Seção 8 (Integração com caixa)
- Seção 11 (Relatórios)

### Baixa Prioridade
- Seção 10 (Responsividade)
- Seção 13 (Performance)
- Seção 14 (Persistência)
