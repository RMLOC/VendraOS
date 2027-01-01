# PDV Pro - Desenvolvimento

## Arquitetura

### Multi-tenant
- Cada loja tem um `store_id` único
- Dados são isolados por `store_id` em todas as tabelas
- Autenticação via email/senha específica por loja

### Tecnologias
- React 18 + TypeScript
- Vite como bundler
- Dexie.js (wrapper IndexedDB)
- React Router v6
- Tailwind CSS

## Estrutura de Pastas

```
src/
├── App.tsx              # Roteamento + Layout principal
├── main.tsx             # Entry point
├── index.css            # Tailwind
├── types/               # Interfaces TypeScript
│   └── index.ts         # Types centralizados
├── lib/
│   └── db.ts            # Dexie Database schema
├── hooks/
│   └── useAuth.tsx      # Context de autenticação
├── pages/               # Telas principais
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── POSPage.tsx
│   ├── CashPage.tsx
│   ├── InventoryPage.tsx
│   ├── OrdersPage.tsx
│   ├── CustomersPage.tsx
│   └── ReportsPage.tsx
├── components/
│   └── ReceiptPrintPage.tsx
└── utils/
    └── formatters.ts    # Formatação de moeda, datas
```

## Roteamento

| Rota | Tela | Atalho |
|------|------|--------|
| / | Login | - |
| /dashboard | Dashboard | F5 |
| /pdv | PDV | F2 |
| /caixa | Caixa | F3 |
| /estoque | Estoque | F4 |
| /ordens | Ordens | F6 |
| /clientes | Clientes | F7 |
| /relatorios | Relatórios | - |

## Segurança

### Isolamento de dados
Todos os queries precisam filtrar por `store_id`:
```typescript
db.products.where('store_id').equals(store.id)
```

### Registro de lojas
O dono pode registrar novas lojas:
```typescript
await register(storeName, email, password)
```

### API Keys
Cada loja recebe uma API key única para integrações.

## Deploy no Vercel

1. Commitar código
2. Vercel detecta Vite automaticamente
3. Build gera `/dist` static files
4. SPA routing configurado em vercel.json

## Customizações

- Tema colors em `tailwind.config.ts`
- Fontes em `index.css`
- Database schema em `src/lib/db.ts`