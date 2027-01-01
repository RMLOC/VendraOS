import { WorkspaceHeading, WorkspaceIcon } from '../components/WorkspaceUI';
import React, { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { cashBalance } from '../utils/cashMath';

export const CashPage: React.FC = () => {
  const [openRegister, setOpenRegister] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [openingBalance, setOpeningBalance] = useState('');
  const [cashError, setCashError] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [movement, setMovement] = useState<'deposit' | 'withdrawal'>('deposit');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementNote, setMovementNote] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const { store, user } = useAuth();

  useEffect(() => {
    loadRegister();
  }, [store?.id]);

  const loadRegister = async () => {
    if (!store?.id) return;

    const open = await db.cash_registers
      .where('store_id')
      .equals(store.id)
      .and(r => r.status === 'open')
      .first();

    setOpenRegister(open || null);

    if (open?.id) {
      const txs = await db.cash_transactions
        .where('cash_register_id')
        .equals(open.id)
        .toArray();
      setTransactions(txs);
    } else setTransactions([]);

    const all = await db.cash_registers
      .where('store_id')
      .equals(store.id)
      .sortBy('opened_at');
    setHistory(all.reverse().slice(0, 20));
  };

  const calculateExpected = () => {
    if (!openRegister) return 0;
    return cashBalance(openRegister.opening_balance, transactions);
  };

  const handleOpen = async () => {
    if (store?.id == null) return;
    const balance = Number(openingBalance.replace(',', '.'));
    if (!openingBalance.trim() || !Number.isFinite(balance) || balance < 0) {
      setCashError('Informe um fundo inicial válido.');
      return;
    }
    try {
      await db.transaction('rw', [db.cash_registers, db.cash_transactions], async () => {
        const existing = await db.cash_registers.where('store_id').equals(store.id!).and(r => r.status === 'open').first();
        if (existing) throw new Error('Já existe um caixa aberto.');
        const now = new Date().toISOString();
        const reg = await db.cash_registers.add({ store_id: store.id!, opened_by: user?.id ?? 0,
          opening_balance: balance, opened_at: now, status: 'open' });
        await db.cash_transactions.add({ cash_register_id: reg, type: 'opening', amount: balance,
          description: 'Abertura de caixa', created_at: now });
      });
    } catch (error) { setCashError(error instanceof Error ? error.message : 'Não foi possível abrir o caixa.'); return; }
    setCashError('');

    setOpeningBalance('');
    loadRegister();
  };

  const handleTransaction = async (type: 'withdrawal' | 'deposit', amount: string, desc: string) => {
    if (!openRegister) return false;
    const value = Number(amount.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setCashError('Informe um valor válido.'); return false;
    }

    try { await db.transaction('rw', [db.cash_registers, db.cash_transactions], async () => {
      const current = await db.cash_registers.get(openRegister.id);
      if (!current || current.status !== 'open') throw new Error('Caixa fechado.');
      await db.cash_transactions.add({ cash_register_id: openRegister.id, type, amount: value,
        description: desc || (type === 'withdrawal' ? 'Sangria' : 'Suprimento'), created_at: new Date().toISOString() });
    });
    setCashError(''); await loadRegister(); return true;
    } catch { setCashError('Não foi possível registrar a movimentação.'); return false; }
  };

  const handleClose = async () => {
    if (!openRegister) return;
    const balance = Number(closingBalance.replace(',', '.'));
    if (!closingBalance.trim() || !Number.isFinite(balance) || balance < 0) {
      alert('Valor inválido');
      return;
    }

    const expected = calculateExpected();
    const diff = balance - expected;
    const tolerance = 0.10;

    if (Math.abs(diff) > tolerance) {
      const ok = confirm(`Diferença: R$ ${diff.toFixed(2)}\n\nEsperado: R$ ${expected.toFixed(2)}\nContado: R$ ${balance.toFixed(2)}\n\nContinuar?`);
      if (!ok) return;
    }

    try {
      await db.transaction('rw', [db.cash_registers, db.cash_transactions], async () => {
        const current = await db.cash_registers.get(openRegister.id);
        if (!current || current.status !== 'open') throw new Error('Este caixa já foi fechado.');
        const entries = await db.cash_transactions.where('cash_register_id').equals(openRegister.id).toArray();
        if (cashBalance(current.opening_balance, entries) !== expected) throw new Error('O saldo mudou. Confira os valores e tente novamente.');
        await db.cash_registers.update(openRegister.id, { closing_balance: balance, closed_at: new Date().toISOString(), status: 'closed' });
      });
      setClosingBalance(''); setCashError(''); await loadRegister();
    } catch (error) {
      setCashError(error instanceof Error ? error.message : 'Não foi possível fechar o caixa.');
      await loadRegister();
    }
  };

  return <div className="workspace-page">
    <WorkspaceHeading eyebrow="Financeiro" title="Caixa" description="Controle o turno e acompanhe as movimentações."/>
    {cashError && <p role="alert" className="workspace-alert">{cashError}</p>}
    <div className="cash-overview">
      <small>{openRegister ? 'Turno aberto' : 'Caixa fechado'}</small>
      <strong>{openRegister ? formatCurrency(calculateExpected()) : 'Aguardando abertura'}</strong>
      <p>{openRegister ? 'Saldo esperado em dinheiro · ' + formatDateTime(openRegister.opened_at) : 'Informe o fundo inicial para começar o turno.'}</p>
    </div>
    {!openRegister ? <section className="workspace-panel cash-open">
      <div className="workspace-panel-head"><div><h2>Abrir caixa</h2><p>Informe o valor disponível na gaveta.</p></div></div>
      <form onSubmit={e => { e.preventDefault(); void handleOpen(); }}>
        <label>Fundo inicial (R$)<input className="cash-field" inputMode="decimal" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} placeholder="0,00" required/></label>
        <button className="workspace-primary mt-4" type="submit"><WorkspaceIcon name="cash" size={18}/> Abrir caixa</button>
      </form>
    </section> : <div className="cash-grid">
      <section className="workspace-panel">
        <div className="workspace-panel-head"><div><h2>Resumo do turno</h2><p>Valores registrados no caixa</p></div></div>
        <div className="cash-row"><span>Fundo inicial</span><b>{formatCurrency(openRegister.opening_balance)}</b></div>
        {(['sale','deposit','withdrawal'] as const).map((type,i) => <div className="cash-row" key={type}>
          <span>{['Vendas em dinheiro','Suprimentos','Sangrias'][i]}</span>
          <b>{type === 'withdrawal' ? '− ' : ''}{formatCurrency(transactions.filter(t=>t.type===type).reduce((a,t)=>a+t.amount,0))}</b>
        </div>)}
      </section>
      <section className="workspace-panel">
        <div className="workspace-panel-head"><div><h2>Movimentar caixa</h2><p>Registre entradas e retiradas.</p></div></div>
        <form className="cash-movement" onSubmit={async e => {
          e.preventDefault();
          const amount = Number(movementAmount.replace(',', '.'));
          if (!Number.isFinite(amount) || amount <= 0) { alert('Informe um valor positivo.'); return; }
          if (await handleTransaction(movement, movementAmount, movementNote)) {
            setMovementAmount(''); setMovementNote('');
          }
        }}>
          <select className="cash-field" aria-label="Tipo de movimentação" value={movement} onChange={e => setMovement(e.target.value as 'deposit' | 'withdrawal')}>
            <option value="deposit">Suprimento</option><option value="withdrawal">Sangria</option>
          </select>
          <input className="cash-field" aria-label="Valor da movimentação" inputMode="decimal" placeholder="Valor em R$" value={movementAmount} onChange={e => setMovementAmount(e.target.value)} required/>
          <input className="cash-field" aria-label="Descrição" placeholder="Descrição (opcional)" value={movementNote} onChange={e => setMovementNote(e.target.value)}/>
          <button className="workspace-primary" type="submit">Registrar movimentação</button>
        </form>
      </section>
      <section className="workspace-panel full">
        <div className="workspace-panel-head"><div><h2>Movimentações</h2><p>Últimos registros do turno</p></div></div>
        {transactions.length ? transactions.slice().reverse().map(t => <div className="cash-row" key={t.id}>
          <span>{t.description} · {new Date(t.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span>
          <b>{t.type === 'withdrawal' ? '− ' : ''}{formatCurrency(t.amount)}</b>
        </div>) : <p>Nenhuma movimentação.</p>}
      </section>
      <section className="workspace-panel full">
        <div className="workspace-panel-head"><div><h2>Fechar turno</h2><p>Confira o dinheiro contado na gaveta.</p></div></div>
        <form className="cash-movement" onSubmit={e => { e.preventDefault(); void handleClose(); }}>
          <input className="cash-field" aria-label="Valor contado" inputMode="decimal" placeholder="Valor contado em R$" value={closingBalance} onChange={e => setClosingBalance(e.target.value)} required/>
          <button className="workspace-primary" type="submit">Fechar caixa</button>
        </form>
      </section>
    </div>}
    <section className="workspace-panel mt-4">
      <div className="workspace-panel-head"><div><h2>Histórico de turnos</h2><p>Fechamentos recentes</p></div></div>
      {history.filter(h => h.status === 'closed').map(h => <div className="cash-row" key={h.id}>
        <span>{formatDateTime(h.opened_at)}</span><b>{formatCurrency(h.closing_balance || 0)}</b>
      </div>)}
      {!history.some(h => h.status === 'closed') && <p className="text-sm text-muted-foreground">Nenhum turno fechado ainda.</p>}
    </section>
  </div>;
};

interface InfoRowProps {
  label: string;
  value: string;
  color?: 'green' | 'red';
  bold?: boolean;
}

const InfoRow: React.FC<InfoRowProps> = ({ label, value, color = 'blue', bold = false }) => (
  <div className="flex justify-between items-center">
    <span className="opacity-60">{label}</span>
    <span className={color === 'green' ? 'text-emerald-600' : color === 'red' ? 'text-destructive' : bold ? 'font-bold' : ''}>
      {value}
    </span>
  </div>
);

