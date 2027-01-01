import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { formatCurrency } from '../utils/formatters';
import './thermal.css';
import { readStoreProfile } from '../utils/storeProfile';

type PaperWidth = '58' | '80';
type TicketStyle = 'classic' | 'compact';
type Settings = { width: PaperWidth; style: TicketStyle; footer: string };
const defaults: Settings = { width:'80', style:'classic', footer:'Obrigado pela preferência!' };
function readSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem('vendra_thermal_layout') || '{}');
    return { width: saved.width === '58' ? '58' : '80',
      style: saved.style === 'compact' ? 'compact' : 'classic',
      footer: typeof saved.footer === 'string' ? saved.footer : defaults.footer };
  } catch { return defaults; }
}
export function ticketDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
}
export function paymentLabel(value?: string) {
  return ({cash:'Dinheiro',pix:'Pix',credit:'Crédito',debit:'Débito',installment:'Parcelado'} as Record<string,string>)[value || ''] || value || '';
}
function TicketHead({ store, storeId, title, number, date }: {store?:string; storeId?:number; title:string; number?:number; date?:string}) {
  const profile=storeId!=null ? readStoreProfile(storeId,store || 'Vendra') : undefined;
  return <header className="thermal-head">
    <div className="thermal-store">{profile?.displayName || store || 'Vendra'}</div>
    {profile?.phone && <div className="thermal-meta">{profile.phone}</div>}
    {profile?.address && <div className="thermal-meta">{profile.address}</div>}
    <div className="thermal-title">{title}</div>
    <div className="thermal-meta">{number != null ? 'Nº ' + String(number).padStart(4,'0') : 'Prévia'}{date ? ' · ' + ticketDate(date) : ''}</div>
  </header>;
}
export function OrderTicket({order, store, storeId}: {order:any; store?:string; storeId?:number}) {
  const groups: [string, [string, unknown][]][] = [
    ['Cliente', [['Nome',order.customer_name],['Telefone',order.phone]]],
    ['Equipamento', [['Equipamento',order.equipment],['Número de série',order.serial_number],['Estado de entrada',order.entry_state],['Acessórios',order.accessories]]],
    ['Atendimento', [['Problema relatado',order.reported_problem],['Diagnóstico',order.diagnosis],['Serviço',order.service_provided],['Previsão de entrega',order.estimated_delivery],['Observações',order.notes]]],
  ];
  return <>
    <TicketHead store={store} storeId={storeId} title="Ordem de serviço" number={order.id} date={order.created_at}/>
    {groups.map(([title,fields]) => {
      const filled = fields.filter(([,v]) => v != null && String(v).trim() !== '');
      return filled.length > 0 && <section className="thermal-section" key={title}>
        <h3>{title}</h3>
        {filled.map(([label,value]) => <div className="thermal-field" key={label}><b>{label}</b><span>{String(value)}</span></div>)}
      </section>;
    })}
    {Number(order.budget) > 0 && <div className="thermal-total"><span>Orçamento</span><b>{formatCurrency(Number(order.budget))}</b></div>}
    <div className="thermal-signature"><div/>Assinatura do cliente</div>
  </>;
}
export function SaleTicket({sale, store, storeId}: {sale:any; store?:string; storeId?:number}) {
  return <>
    <TicketHead store={store || sale.store_name} storeId={storeId} title="Comprovante de venda" number={sale.id} date={sale.created_at}/>
    {sale.status === 'cancelled' && <div className="thermal-total">VENDA CANCELADA</div>}
    {sale.customer_name && <div className="thermal-field"><b>Cliente</b><span>{sale.customer_name}</span></div>}
    <section className="thermal-section"><h3>Itens</h3>
      {(sale.items || []).map((item:any,i:number) => <div className="thermal-item" key={i}>
        <b>{item.name || item.description || 'Item'}</b>
        <div><span>{item.quantity} × {formatCurrency(Number(item.unit_price || 0))}</span>
        <strong>{formatCurrency(Number(item.total ?? item.quantity * item.unit_price))}</strong></div>
      </div>)}
    </section>
    <div className="thermal-line"><span>Subtotal</span><span>{formatCurrency(Number(sale.subtotal || 0))}</span></div>
    {Number(sale.discount) > 0 && <div className="thermal-line"><span>Desconto</span><span>{formatCurrency(Number(sale.discount))}</span></div>}
    <div className="thermal-total"><span>Total</span><b>{formatCurrency(Number(sale.total || 0))}</b></div>
    {sale.payment_method && <div className="thermal-field"><b>Pagamento</b><span>{paymentLabel(sale.payment_method)}</span></div>}
    {Number(sale.change_amount) > 0 && <div className="thermal-line"><span>Troco</span><span>{formatCurrency(Number(sale.change_amount))}</span></div>}
  </>;
}
export function ThermalPreview({title, children, onClose}: {title:string; children:React.ReactNode; onClose:()=>void}) {
  const [settings,setSettings] = useState<Settings>(readSettings);
  const update = (patch:Partial<Settings>) => {
    const next = {...settings,...patch}; setSettings(next);
    try { localStorage.setItem('vendra_thermal_layout',JSON.stringify(next)); } catch {}
  };
  const paper = <div className={'thermal-ticket thermal-' + settings.style}>
    {children}{settings.footer.trim() && <footer className="thermal-footer">{settings.footer}</footer>}
  </div>;
  const widthStyle = {'--paper-width':settings.width + 'mm'} as React.CSSProperties;
  return <>
    <div className="thermal-overlay" onClick={onClose}>
      <section className="thermal-dialog" role="dialog" aria-modal="true" aria-label="Prévia de impressão"
        onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key === 'Escape') onClose();}}>
        <header className="thermal-dialog-head"><div><small>Impressão térmica</small><h2>{title}</h2></div>
          <button onClick={onClose} aria-label="Fechar prévia" className="thermal-close">×</button></header>
        <div className="thermal-dialog-body">
          <div className="thermal-settings">
            <label> Largura do papel
              <select value={settings.width} onChange={e=>update({width:e.target.value as PaperWidth})}>
                <option value="80">80 mm</option><option value="58">58 mm</option>
              </select>
            </label>
            <label> Modelo
              <select value={settings.style} onChange={e=>update({style:e.target.value as TicketStyle})}>
                <option value="classic">Clássico</option><option value="compact">Compacto</option>
              </select>
            </label>
            <label> Rodapé
              <input value={settings.footer} maxLength={160} onChange={e=>update({footer:e.target.value})}/>
            </label>
            <p>Na janela de impressão, selecione a impressora e a mesma largura de papel. Desative cabeçalhos e rodapés do navegador.</p>
          </div>
          <div className="thermal-stage" style={widthStyle}>{paper}</div>
        </div>
        <footer className="thermal-dialog-actions"><button onClick={onClose}>Fechar</button>
          <button className="thermal-print-button" onClick={()=>window.print()}>Imprimir</button></footer>
      </section>
    </div>
    {createPortal(<div className="thermal-print" style={widthStyle}>{paper}</div>,document.body)}
  </>;
}
