import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { BrandMark, BrandIcon, type BrandIconName } from './Brand';
import './shell.css';
import { isSuperAdminUser } from '../pages/SuperAdminStoresPage';

interface LayoutProps { activeTab:string; setActiveTab:(tab:string)=>void; children:React.ReactNode }
const groups: {label:string; items:{id:string;label:string;icon:BrandIconName;key?:string}[]}[] = [
  {label:'Visão geral',items:[{id:'dashboard',label:'Dashboard',icon:'dashboard',key:'F5'}]},
  {label:'Operação',items:[
    {id:'pos',label:'Frente de caixa',icon:'pos',key:'F2'}, {id:'sales',label:'Vendas',icon:'sales',key:'F8'},
    {id:'caixa',label:'Caixa',icon:'cash',key:'F3'}, {id:'estoque',label:'Estoque',icon:'stock',key:'F4'},
    {id:'orders',label:'Ordens de serviço',icon:'orders',key:'F6'}, {id:'customers',label:'Clientes',icon:'customers',key:'F7'},
  ]},
  {label:'Gestão',items:[{id:'finance',label:'Financeiro',icon:'finance'},{id:'reports',label:'Resultados',icon:'reports'},{id:'team',label:'Equipe',icon:'customers'},{id:'settings',label:'Configurações',icon:'settings'}]},
];
export const Layout: React.FC<LayoutProps> = ({activeTab,setActiveTab,children}) => {
  const {user,store,signOut}=useAuth();
  const navigate=useNavigate();
  const [menuOpen,setMenuOpen]=useState(false);
  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenuOpen(false);};
    window.addEventListener('keydown',close); return ()=>window.removeEventListener('keydown',close);
  },[]);
  const navGroups = isSuperAdminUser(user) ? [...groups, { label: 'Plataforma', items: [{ id: 'superadmin', label: 'Cadastro de Lojas', icon: 'settings' as BrandIconName }] }] : groups;
  const current=navGroups.flatMap(g=>g.items).find(i=>i.id===activeTab);
  const role=user?.role==='owner'?'Proprietário':user?.role==='manager'?'Gerente':'Caixa';
  return <div className="app-frame">
    {menuOpen && <button className="app-scrim" aria-label="Fechar menu" onClick={()=>setMenuOpen(false)}/>}
    <aside className={'app-sidebar '+(menuOpen?'is-open':'')}>
      <div className="app-brand"><BrandMark size={42}/><div><strong>Vendra</strong><small>Gestão comercial</small></div></div>
      <nav className="app-nav" aria-label="Navegação principal">
        {navGroups.map(group=><div className="app-nav-group" key={group.label}>
          <p>{group.label}</p>
          {group.items.map(item=><button key={item.id} aria-current={activeTab===item.id?'page':undefined}
            className={'app-nav-item '+(activeTab===item.id?'active':'')}
            onClick={()=>{setActiveTab(item.id);setMenuOpen(false);}}>
            <BrandIcon name={item.icon}/><span>{item.label}</span>{item.key && <kbd>{item.key}</kbd>}
          </button>)}
        </div>)}
      </nav>
      <div className="app-account">
        <div className="app-avatar">{(store?.name || 'VL').slice(0,2).toUpperCase()}</div>
        <div className="app-account-name"><strong>{store?.name || 'Loja'}</strong><small>{role}</small></div>
        <button aria-label="Sair" title="Sair" onClick={async()=>{try{await signOut();}finally{navigate('/',{replace:true});}}}><BrandIcon name="logout" size={19}/></button>
      </div>
    </aside>
    <main className="app-content">
      <header className="app-topbar">
        <button className="app-menu-button" aria-label="Abrir menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(true)}><BrandIcon name="menu"/></button>
        <div className="app-breadcrumb"><span>Área de trabalho</span><i>/</i><strong>{current?.label || 'Dashboard'}</strong></div>
        <div className="app-top-meta"><span>{new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'})}</span>
          <div><BrandIcon name="shop" size={16}/><b>{store?.name || 'Loja'}</b></div></div>
      </header>
      {children}
    </main>
  </div>;
};
