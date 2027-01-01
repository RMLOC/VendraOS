# Vendra OS - Sistema PDV Pro

Sistema de PDV (Ponto de Venda) multi-tenant para gestão comercial com suporte a múltiplas lojas, controle de estoque, caixa, ordens de serviço e relatórios.

## 🚀 Funcionalidades

### ✅ Implementadas

- **Multi-tenant**: Cada loja tem dados isolados via `store_id`
- **Autenticação por Loja**: Login email/senha específico por loja
- **PDV Completo**:
  - Venda de produtos com controle automático de estoque
  - Venda livre (itens sem estoque)
  - Descontos por item e globais
  - Múltiplas formas de pagamento (Dinheiro, PIX, Crédito, Débito, Parcelado)
  - Cálculo automático de troco
  - Teclas de atalho (F2-F9)
- **Dashboard**: Visão geral das métricas da loja
- **Histórico de Vendas**: Listagem com busca e detalhes
- **Gestão de Estoque**: Controle de entrada/saída
- **Caixa**: Abertura, fechamento e movimentações
- **Gerenciamento de Lojas**: Criar e gerenciar múltiplas lojas
- **Ordens de Serviço**: Gestão de OS para assistência técnica
- **Clientes**: Cadastro e gerenciamento
- **Relatórios**: Faturamento, produtos mais vendidos, formas de pagamento
- **Auditoria**: Registro de todas as operações críticas
- **Interface Responsiva**: Funciona em desktop e mobile

## 🛠️ Tecnologias

- **Frontend**: React 18 + TypeScript
- **Bundler**: Vite
- **Banco de Dados Local**: Dexie.js (IndexedDB)
- **Roteamento**: React Router v6
- **Estilização**: Tailwind CSS

## 📦 Instalação

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento
npm run dev

# Compilar para produção
npm run build
```

## 🔐 Primeiro Acesso

1. Abra http://localhost:3000
2. Crie sua loja usando o formulário de registro
3. Faça login com as credenciais criadas
4. Use F9 para gerenciar lojas (modo dono)

## 📱 Atalhos de Teclado

| Atalho | Função |
|--------|--------|
| F2 | PDV |
| F3 | Caixa |
| F4 | Estoque |
| F5 | Dashboard |
| F6 | Ordens de Serviço |
| F7 | Clientes |
| F8 | Histórico de Vendas |
| F9 | Gerenciamento de Lojas |

## 🏗️ Estrutura do Projeto

```
src/
├── pages/               # Telas principais
│   ├── LoginPage.tsx    # Autenticação
│   ├── DashboardPage.tsx # Painel principal
│   ├── POSPage.tsx      # PDV
│   ├── CashPage.tsx     # Caixa
│   ├── InventoryPage.tsx # Estoque
│   ├── OrdersPage.tsx   # Ordens de serviço
│   ├── CustomersPage.tsx # Clientes
│   ├── SalesHistoryPage.tsx # Histórico
│   └── StoreRegistrationPage.tsx # Gerenciamento de lojas
├── components/          # Componentes reutilizáveis
│   ├── Layout.tsx       # Layout principal
│   ├── StatsCard.tsx    # Card de estatísticas
│   ├── StoreManager.tsx # Gerenciador de lojas
│   └── receipt/         # Componentes de recibo
├── hooks/               # Hooks customizados
│   └── useAuth.tsx      # Contexto de autenticação
├── features/            # Features separadas
│   ├── pos/             # Lógica do PDV
│   ├── cash/            # Lógica do caixa
│   ├── inventory/       # Lógica do estoque
│   ├── dashboard/       # Lógica do dashboard
│   ├── orders/          # Lógica de ordens
│   └── customers/       # Lógica de clientes
├── lib/                 # Bibliotecas
│   └── db.ts            # Configuração do Dexie
├── types/               # Tipos TypeScript
│   └── index.ts         # Interfaces centrais
└── utils/               # Funções utilitárias
    └── formatters.ts    # Formatação
```

## 🗄️ Banco de Dados

### Tabelas Multi-tenant

- **stores**: Lojas cadastradas (`store_id` primário)
- **users**: Usuários (`store_id` referencia loja)
- **products**: Produtos (`store_id` para isolamento)
- **inventory**: Controle de estoque (`store_id`, `product_id`)
- **sales**: Vendas (`store_id` para isolamento)
- **sale_items**: Itens das vendas
- **customers**: Clientes (`store_id`)
- **cash_registers**: Caixas (`store_id`)
- **cash_transactions**: Movimentações
- **service_orders**: Ordens de serviço (`store_id`)
- **audit_logs**: Logs de auditoria

### Isolamento de Dados

Todas as consultas são filtradas por `store_id`:

```typescript
// Produtos apenas da loja atual
db.products.where('store_id').equals(store.id)

// Estoque da loja atual
db.inventory.where('store_id').equals(store.id)

// Vendas da loja atual
db.sales.where('store_id').equals(store.id)
```

## 🌐 Deploy no Vercel

1. Commitar código
2. Vercel detecta Vite automaticamente
3. Build gera `/dist` static files
4. SPA routing configurado em vercel.json

```bash
# Testar build
npm run build
# Verificar dist/
```

## 🔒 Segurança Multi-tenant

- **Isolamento por loja**: Cada `store_id` é um tenant isolado
- **Chaves de API únicas**: Cada loja tem uma `api_key` única
- **Autenticação por loja**: Usuários só acessam seus próprios dados
- **Auditoria**: Todas as operações são registradas

## 📊 Fluxo de Venda

1. **Adicionar Produtos**: Buscar por nome, SKU ou código de barras
2. **Ajustar Quantidades**: Botões + e - no carrinho
3. **Aplicar Descontos**: Por item ou global (percentual)
4. **Venda Livre**: Adicionar itens sem controle de estoque
5. **Selecionar Cliente**: Opcional
6. **Escolher Pagamento**: Dinheiro, PIX, Crédito ou Parcelado
7. **Calcular Troco**: Automático para dinheiro
8. **Finalizar**: Registro no banco e baixa no estoque
9. **Imprimir**: Recibo 80mm via navegador

## 🎨 Customização

- **Tema Colors**: Em `tailwind.config.ts`
- **Fontes**: Em `src/index.css`
- **Database Schema**: Em `src/lib/db.ts`
- **Layout**: Em `src/components/Layout.tsx`

## 🚀 Começando

```bash
# Desenvolvimento
npm run dev

# Build produção
npm run build

# Lint
npm run lint
```

## 📝 API Key

Cada loja recebe uma API key única em `store.api_key`. Use para:
- Integrações externas
- Sync com backend remoto
- Autenticação de dispositivos

---

**Nome**: Vendra OS  
**Versão**: 1.0.0  
**Data**: Dezembro 2026