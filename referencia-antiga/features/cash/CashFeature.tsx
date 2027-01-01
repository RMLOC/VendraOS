import React, { useState, useEffect } from 'react';
import { db } from '../../lib/db';
import { useAuth } from '../../hooks/useAuth';

export const CashFeature: React.FC = () => {
  const [currentRegister, setCurrentRegister] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [openingBalance, setOpeningBalance] = useState('');
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [withdrawalDesc, setWithdrawalDesc] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const { store, user } = useAuth();

  const loadState = async () => {
    if (!store) return;

    const open = await db.cash_registers
      .where('store_id').equals(store.id as number)
      .and(r => r.status === 'open')
      .first();
    setCurrentRegister(open || null);

    if (open?.id) {
      const txs = await db.cash_transactions
        .where('cash_register_id').equals(open.id)
        .toArray();
      setTransactions(txs);
    }

    const all = await db.cash_registers
      .where('store_id').equals(store.id as number)
      .orderBy('opened_at')
      .reverse()
      .limit(20)
      .toArray();
    setHistory(all);
  };

  useEffect(() => {
    loadState();
  }, [store?.id]);

  const calculateExpected = () => {
    if (!currentRegister) return 0;
    const sales = transactions.filter(t => t.type === 'sale').reduce((s, t) => s + t.amount, 0);
    const deposits = transactions.filter(t => t.type === 'deposit').reduce((s, t) => s + t.amount, 0);
    const withdrawals = transactions.filter(t => t.type === 'withdrawal').reduce((s, t) => s + t.amount, 0);
    return currentRegister.opening_balance + sales + deposits - withdrawals;
  };

  const handleOpen = async () => {
    if (!store || !user) return;

    const value = parseFloat(openingBalance.replace(',', '.'));
    if (isNaN(value) || value < 0) {
      alert('Informe um valor de abertura válido');
      return;
    }

    const registerId = await db.cash_registers.add({
      store_id: store.id!,
      opened_by: user.id!,
      opening_balance: value,
      opened_at: new Date().toISOString(),
      status: 'open',
    });

    await db.cash_transactions.add({
      cash_register_id: registerId,
      type: 'opening',
      amount: value,
      description: 'Abertura de caixa',
      created_at: new Date().toISOString(),
    });

    await db.audit_logs.add({
      store_id: store.id!,
      user_id: user.id!,
      action: 'cash.register.opened',
      table: 'cash_registers',
      record_id: String(registerId),
      old_values: '',
      new_values: JSON.stringify({ opening_balance: value }),
      created_at: new Date().toISOString(),
    });

    setOpeningBalance('');
    loadState();
  };

  const handleWithdrawal = async () => {
    if (!currentRegister?.id) return;
    const value = parseFloat(withdrawalAmount.replace(',', '.'));
    if (isNaN(value) || value <= 0) {
      alert('Informe um valor válido');
      return;
    }

    await db.cash_transactions.add({
      cash_register_id: currentRegister.id,
      type: 'withdrawal',
      amount: value,
      description: withdrawalDesc || 'Sangria',
      created_at: new Date().toISOString(),
    });

    setWithdrawalAmount('');
    setWithdrawalDesc('');
    loadState();
  };

  const handleDeposit = async () => {
    if (!currentRegister?.id) return;
    const value = parseFloat(withdrawalAmount.replace(',', '.'));
    if (isNaN(value) || value <= 0) {
      alert('Informe um valor válido');
      return;
    }

    await db.cash_transactions.add({
      cash_register_id: currentRegister.id,
      type: 'deposit',
      amount: value,
      description: withdrawalDesc || 'Suprimento',
      created_at: new Date().toISOString(),
    });

    setWithdrawalAmount('');
    setWithdrawalDesc('');
    loadState();
  };

  const handleClose = async () => {
    if (!currentRegister?.id) return;
    const value = parseFloat(closingBalance.replace(',', '.'));
    if (isNaN(value) || value < 0) {
      alert('Informe o valor contado no fechamento');
      return;
    }

    const expected = calculateExpected();
    const difference = value - expected;
    const tolerance = 0.05;

    if (Math.abs(difference) > tolerance) {
      const ok = window.confirm(
        `Diferença de caixa detectada!\n\nEsperado: R$ ${expected.toFixed(2)}\nContado: R$ ${value.toFixed(2)}\nDiferença: ${difference >= 0 ? '+' : ''}R$ ${difference.toFixed(2)}\n\nConfirmar fechamento com quebra?`
      );
      if (!ok) return;
    }

    await db.cash_registers.update(currentRegister.id, {
      closing_balance: value,
      closed_at: new Date().toISOString(),
      status: 'closed',
    });

    setClosingBalance('');
    loadState();
  };

  const formatMoney = (v: number) => `R$ ${v.toFixed(2)}`;

  if (!store) {
    return <div className="p-4">Carregando...</div>;
  }

  return (
    <div className="p-4 h-full bg-background text-foreground overflow-y-auto">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Controle de Caixa</h1>
        <div className="text-sm opacity-70">
          {currentRegister ? (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Caixa Aberto
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground">Caixa Fechado</span>
          )}
        </div>
      </header>

      {!currentRegister ? (
        /* ABERTURA */
        <div className="max-w-md mx-auto bg-card rounded-xl border border-border p-8 mt-8">
          <h2 className="text-xl font-bold mb-2">Abrir Caixa</h2>
          <p className="text-sm opacity-60 mb-6">Informe o fundo de troco inicial.</p>
          <label className="text-xs uppercase tracking-widest opacity-60">Fundo de troco</label>
          <div className="relative mt-2 mb-6">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg opacity-60">R$</span>
            <input
              type="text"
              inputMode="decimal"
              value={openingBalance}
              onChange={e => setOpeningBalance(e.target.value)}
              placeholder="0,00"
              className="w-full p-4 pl-12 text-2xl font-bold rounded-lg bg-background border border-input focus:ring-2 focus:ring-primary outline-none"
              autoFocus
            />
          </div>
          <button
            onClick={handleOpen}
            className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-bold text-lg uppercase hover:opacity-90 transition"
          >
            Abrir Caixa
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          {/* RESUMO */}
          <div className="col-span-4 flex flex-col gap-4">
            <div className="bg-card rounded-xl border border-border p-6">
              <p className="text-xs uppercase tracking-widest opacity-60 mb-1">Saldo esperado em gaveta</p>
              <p className="text-4xl font-black">{formatMoney(calculateExpected())}</p>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="opacity-60">Abertura</span>
                  <span>{formatMoney(currentRegister.opening_balance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-60">Vendas (dinheiro)</span>
                  <span className="text-emerald-600">+ {formatMoney(transactions.filter(t => t.type === 'sale').reduce((s, t) => s + t.amount, 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-60">Suprimentos</span>
                  <span className="text-emerald-600">+ {formatMoney(transactions.filter(t => t.type === 'deposit').reduce((s, t) => s + t.amount, 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-60">Sangrias</span>
                  <span className="text-destructive">- {formatMoney(transactions.filter(t => t.type === 'withdrawal').reduce((s, t) => s + t.amount, 0))}</span>
                </div>
              </div>
            </div>

            {/* SANGRIA / SUPRIMENTO */}
            <div className="bg-card rounded-xl border border-border p-6">
              <h3 className="font-bold mb-4 uppercase text-xs tracking-widest opacity-60">Movimentação</h3>
              <input
                type="text"
                inputMode="decimal"
                value={withdrawalAmount}
                onChange={e => setWithdrawalAmount(e.target.value)}
                placeholder="Valor (R$)"
                className="w-full p-3 rounded-md bg-background border border-input mb-2 outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="text"
                value={withdrawalDesc}
                onChange={e => setWithdrawalDesc(e.target.value)}
                placeholder="Descrição (opcional)"
                className="w-full p-3 rounded-md bg-background border border-input mb-3 outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={handleWithdrawal} className="py-3 rounded-md bg-destructive/10 text-destructive font-bold hover:bg-destructive/20 transition">
                  Sangria
                </button>
                <button onClick={handleDeposit} className="py-3 rounded-md bg-emerald-500/10 text-emerald-600 font-bold hover:bg-emerald-500/20 transition">
                  Suprimento
                </button>
              </div>
            </div>
          </div>

          {/* FECHAMENTO */}
          <div className="col-span-4 bg-card rounded-xl border border-border p-6 flex flex-col">
            <h3 className="font-bold mb-4 uppercase text-xs tracking-widest opacity-60">Fechamento Cego</h3>
            <p className="text-sm opacity-60 mb-4">Conte o dinheiro da gaveta e informe o valor. O sistema compara com o esperado.</p>
            <div className="relative mb-4">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60">R$</span>
              <input
                type="text"
                inputMode="decimal"
                value={closingBalance}
                onChange={e => setClosingBalance(e.target.value)}
                placeholder="0,00"
                className="w-full p-4 pl-12 text-2xl font-bold rounded-lg bg-background border border-input outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <button
              onClick={handleClose}
              className="mt-auto w-full py-4 bg-primary text-primary-foreground rounded-lg font-bold uppercase hover:opacity-90 transition"
            >
              Fechar Caixa
            </button>
          </div>

          {/* MOVIMENTAÇÕES */}
          <div className="col-span-4 bg-card rounded-xl border border-border p-6">
            <h3 className="font-bold mb-4 uppercase text-xs tracking-widest opacity-60">Movimentações do turno</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {transactions.length === 0 ? (
                <p className="opacity-50 text-sm">Nenhuma movimentação ainda.</p>
              ) : (
                transactions.slice().reverse().map(t => (
                  <div key={t.id} className="flex justify-between items-center py-2 border-b border-border/50 text-sm">
                    <div>
                      <p className="font-medium">{t.description}</p>
                      <p className="text-xs opacity-50">
                        {new Date(t.created_at).toLocaleTimeString('pt-BR')}
                        {t.type === 'sale' && ' • venda'}
                      </p>
                    </div>
                    <span className={`font-bold ${t.type === 'withdrawal' ? 'text-destructive' : 'text-emerald-600'}`}>
                      {t.type === 'withdrawal' ? '-' : '+'} {formatMoney(t.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* HISTÓRICO */}
      <div className="mt-6 bg-card rounded-xl border border-border p-6">
        <h3 className="font-bold mb-4 uppercase text-xs tracking-widest opacity-60">Histórico de turnos</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left opacity-60">
              <th className="pb-2">Abertura</th>
              <th className="pb-2">Fechamento</th>
              <th className="pb-2 text-right">Fundo inicial</th>
              <th className="pb-2 text-right">Fechado com</th>
            </tr>
          </thead>
          <tbody>
            {history.filter(h => h.status === 'closed').slice(0, 8).map(h => (
              <tr key={h.id} className="border-b border-border/40">
                <td className="py-2">{new Date(h.opened_at).toLocaleString('pt-BR')}</td>
                <td className="py-2">{h.closed_at ? new Date(h.closed_at).toLocaleString('pt-BR') : '—'}</td>
                <td className="py-2 text-right">{formatMoney(h.opening_balance)}</td>
                <td className="py-2 text-right font-medium">{h.closing_balance != null ? formatMoney(h.closing_balance) : '—'}</td>
              </tr>
            ))}
            {history.filter(h => h.status === 'closed').length === 0 && (
              <tr><td colSpan={4} className="py-4 text-center opacity-50">Nenhum turno fechado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CashFeature;