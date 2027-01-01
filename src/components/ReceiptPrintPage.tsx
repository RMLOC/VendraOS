import React from 'react';
import { Store } from '../types';
import { ThermalPreview, SaleTicket } from './ThermalPreview';

interface ReceiptProps { sale:any; onClose:()=>void; store:Store|undefined }
export const ReceiptPrintPage: React.FC<ReceiptProps> = ({sale,onClose,store}) =>
  <ThermalPreview title="Comprovante de venda" onClose={onClose}>
    <SaleTicket sale={sale} store={store?.name} storeId={store?.id}/>
  </ThermalPreview>;
