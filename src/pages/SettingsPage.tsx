import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/db';
import { hashPassword } from '../lib/crypto';
import type { User } from '../types';
import type { TeamMember } from '../types';
import { BrandIcon, type BrandIconName } from '../components/Brand';
import { MonthlyGoal } from '../components/MonthlyGoal';
import { WorkspaceHeading } from '../components/WorkspaceUI';
import { closeOnBackdrop } from '../utils/closeOnBackdrop';
import { readStoreProfile, saveStoreProfile } from '../utils/storeProfile';
import './settings.css';

const sections: {id:string;title:string;description:string;icon:BrandIconName}[] = [
  {id:'equipe',title:'Equipe',description:'Cadastre e organize os funcionários da loja.',icon:'customers'},
  {id:'loja',title:'Dados da loja',description:'Personalize os dados comerciais dos comprovantes.',icon:'shop'},
  {id:'impressao',title:'Impressão térmica',description:'Escolha papel, modelo e rodapé dos comprovantes.',icon:'sales'},
  {id:'metas',title:'Metas',description:'Defina a meta mensal de faturamento.',icon:'reports'},
];
export function SettingsPage() {
  const {store}=useAuth();
  const navigate=useNavigate();
  const {pathname}=useLocation();
  const section=pathname.split('/')[2] || '';
  if (section==='equipe') return <TeamPage/>;
  return <div className="workspace-page">
    <WorkspaceHeading eyebrow="Preferências" title={sections.find(s=>s.id===section)?.title || 'Configurações'}
      description="Organize as preferências e os dados da sua loja."/>
    {section && <button className="workspace-secondary mb-4" onClick={()=>navigate('/configuracoes')}>← Configurações</button>}
    {!section && <div className="settings-grid">{sections.map(s=><button key={s.id} className="settings-card" onClick={()=>navigate('/configuracoes/'+s.id)}>
      <span className="workspace-icon blue"><BrandIcon name={s.icon}/></span>
      <span><strong>{s.title}</strong><small>{s.description}</small></span><b>›</b>
    </button>)}</div>}
    {section==='loja' && store?.id != null && <StoreProfileForm key={store.id} storeId={store.id} name={store.name}/>}
    {section==='impressao' && <PrintSettings/>}
    {section==='metas' && store?.id != null && <MonthlyGoal storeId={store.id}/>}
  </div>;
}
function StoreProfileForm({storeId,name}:{storeId:number;name:string}) {
  const [profile,setProfile]=useState(()=>readStoreProfile(storeId,name));
  const [notice,setNotice]=useState('');
  return <form className="workspace-panel settings-form" onSubmit={e=>{
    e.preventDefault();
    if(!profile.displayName.trim()) {setNotice('Informe o nome para os comprovantes.');return;}
    try {saveStoreProfile(storeId,profile);setNotice('Dados comerciais salvos neste navegador.');}
    catch {setNotice('Não foi possível salvar os dados comerciais.');}
  }}>
    <h2 className="font-bold text-lg">Dados comerciais</h2>
    <p className="text-sm text-muted-foreground">Estas informações aparecem nos comprovantes térmicos.</p>
    <label>Nome no comprovante *<input required value={profile.displayName} onChange={e=>setProfile({...profile,displayName:e.target.value})}/></label>
    <label>Telefone comercial<input value={profile.phone} onChange={e=>setProfile({...profile,phone:e.target.value})}/></label>
    <label>Endereço comercial<input value={profile.address} onChange={e=>setProfile({...profile,address:e.target.value})}/></label>
    <button className="workspace-primary" type="submit">Salvar dados comerciais</button>
    {notice && <p role="status">{notice}</p>}
  </form>;
}
function PrintSettings() {
  const [settings,setSettings]=useState(()=>{
    try { const s=JSON.parse(localStorage.getItem('vendra_thermal_layout') || '{}');
      return {width:s.width==='58'?'58':'80',style:s.style==='compact'?'compact':'classic',footer:typeof s.footer==='string'?s.footer:'Obrigado pela preferência!'};
    } catch { return {width:'80',style:'classic',footer:'Obrigado pela preferência!'}; }
  });
  const [notice,setNotice]=useState('');
  return <form className="workspace-panel settings-form" onSubmit={e=>{
    e.preventDefault(); try {localStorage.setItem('vendra_thermal_layout',JSON.stringify(settings));setNotice('Preferências salvas neste navegador.');}
    catch {setNotice('Não foi possível salvar as preferências.');}
  }}>
    <label>Largura do papel<select value={settings.width} onChange={e=>setSettings({...settings,width:e.target.value})}><option value="80">80 mm</option><option value="58">58 mm</option></select></label>
    <label>Modelo<select value={settings.style} onChange={e=>setSettings({...settings,style:e.target.value})}><option value="classic">Clássico</option><option value="compact">Compacto</option></select></label>
    <label>Rodapé<input value={settings.footer} maxLength={160} onChange={e=>setSettings({...settings,footer:e.target.value})}/></label>
    <button className="workspace-primary" type="submit">Salvar preferências</button>
    {notice && <p role="status">{notice}</p>}
  </form>;
}
const jobOptions=['Técnico','Vendedor','Proprietário da loja','Gerente','Caixa','Estoquista','Atendimento'];
const blank={name:'',job:'',email:'',phone:'',notes:'',active:true,password:''};
function TeamPage() {
  const {store}=useAuth();
  const navigate=useNavigate();
  const [members,setMembers]=useState<TeamMember[]>([]);
  const [form,setForm]=useState(blank);
  const [editing,setEditing]=useState<number|undefined>();
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [jobFilter,setJobFilter]=useState('all');
  const [detail,setDetail]=useState<TeamMember|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const load=async()=>{
    if(store?.id==null) return;
    const list=await db.team_members.where('store_id').equals(store.id).toArray();
    setMembers(list);
  };
  useEffect(()=>{void load().catch(()=>setError('Não foi possível carregar a equipe.'));},[store?.id]);
  function edit(member?:TeamMember) {
    setEditing(member?.id);
    setForm(member?{name:member.name,job:member.job,email:member.email||'',phone:member.phone||'',notes:member.notes||'',active:member.active,password:''}:blank);
    setError('');setOpen(true);
  }
  async function save(e:React.FormEvent) {
    e.preventDefault();
    if(store?.id==null || busy) return;
    if(!form.name.trim() || !form.job.trim()) {setError('Informe nome e função.');return;}
    if(form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {setError('Informe um e-mail válido.');return;}
    setBusy(true);
    try {
      const data = { ...form, name: form.name.trim(), job: form.job.trim(), email: form.email.trim() || undefined, phone: form.phone.trim() || undefined, notes: form.notes.trim() || undefined, store_id: store.id };
      const loginEmail = (form.email || '').trim().toLowerCase();
      const rawPassword = (form.password || '').trim();
      if (loginEmail && db.users) {
        const role: User['role'] = /propriet/i.test(data.job) ? 'owner' : /gerente/i.test(data.job) ? 'manager' : 'cashier';
        const allUsers = await db.users.toArray();
        const existing = allUsers.find(u => (u.email || '').toLowerCase() === loginEmail);
        if (existing && existing.store_id !== store.id) {
          setError('Este e-mail já pertence a outra loja.');
          return;
        }
        const hash = rawPassword ? await hashPassword(rawPassword) : existing?.password_hash;
        if (existing?.id != null) {
          await db.users.update(existing.id, {
            store_id: store.id,
            name: data.name,
            role: existing.role === 'owner' ? 'owner' : role,
            is_active: data.active,
            ...(hash ? { password_hash: hash } : {})
          });
        } else if (hash) {
          await db.users.add({
            store_id: store.id,
            name: data.name,
            email: loginEmail,
            role,
            password_hash: hash,
            is_active: data.active,
            created_at: new Date().toISOString()
          });
        }
      }
      if (editing != null) {
        await db.team_members.update(editing, data);
      } else {
        await db.team_members.add({ ...data, created_at: new Date().toISOString() });
      }
      await load(); setOpen(false); setError('');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Não foi possível salvar o funcionário.');
    }
    finally {setBusy(false);}
  }
  async function removeMember(member: TeamMember) {
    if (store?.id == null || member.id == null || busy) return;
    const ok = window.confirm(`Excluir o funcionário "${member.name}" desta loja?`);
    if (!ok) return;
    setBusy(true);
    setError('');
    try {
      await db.transaction('rw', [db.team_members, db.users], async () => {
        await db.team_members.delete(member.id!);
        const loginEmail = (member.email || '').trim().toLowerCase();
        if (loginEmail && db.users) {
          const storeUsers = await db.users.where('store_id').equals(store.id!).toArray();
          const target = storeUsers.find(u => (u.email || '').trim().toLowerCase() === loginEmail);
          if (target?.id != null && target.role !== 'owner' && target.email?.toLowerCase() !== (localStorage.getItem('vendra_user_email') || '').toLowerCase()) {
            await db.users.delete(target.id);
          }
        }
      });
      if (detail?.id === member.id) setDetail(null);
      await load();
    } catch {
      setError('Não foi possível excluir o funcionário.');
    } finally {
      setBusy(false);
    }
  }
  const jobs=[...new Set([...jobOptions,...members.map(m=>m.job)])];
  const visible=members.filter(m=>(jobFilter==='all'||m.job===jobFilter) && (filter==='all'||(filter==='active')===m.active) &&
    [m.name,m.job,m.email||''].some(v=>v.toLocaleLowerCase().includes(search.toLocaleLowerCase())));
  return <div className="workspace-page">
    <WorkspaceHeading eyebrow="Configurações" title="Equipe" description="Funcionários cadastrados nesta loja.">
      <button className="workspace-primary" onClick={()=>edit()}>+ Adicionar funcionário</button>
    </WorkspaceHeading>
    <button className="workspace-secondary mb-4" onClick={()=>navigate('/configuracoes')}>← Configurações</button>
    <div className="workspace-kpis">{[['Total',members.length],['Ativos',members.filter(m=>m.active).length],['Inativos',members.filter(m=>!m.active).length]].map(([label,n])=>
      <div className="workspace-kpi" key={label}><p>{label}</p><strong>{n}</strong></div>)}</div>
    <section className="workspace-panel">
      <h2 className="font-bold text-lg mb-3">Funcionários</h2>
      <div className="settings-filters"><input aria-label="Buscar funcionário" placeholder="Buscar por nome, função ou e-mail" value={search} onChange={e=>setSearch(e.target.value)}/>
        <select aria-label="Filtrar cargo" value={jobFilter} onChange={e=>setJobFilter(e.target.value)}><option value="all">Todos os cargos</option>{jobs.map(j=><option key={j} value={j}>{j}</option>)}</select>
        <select aria-label="Filtrar status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos os status</option><option value="active">Ativos</option><option value="inactive">Inativos</option></select></div>
      {error && !open && <p role="alert">{error}</p>}
      {!visible.length ? <p className="settings-empty">Nenhum funcionário encontrado.</p> :
        <div className="settings-table">{visible.map(m=><div className="settings-member" key={m.id}>
          <span className="settings-initials">{m.name.slice(0,2).toUpperCase()}</span>
          <span className="settings-member-name"><b>{m.name}</b><small>{m.email||m.job}</small></span>
          <span>{m.job}</span><span className={'settings-status '+(m.active?'active':'')}>{m.active?'Ativo':'Inativo'}</span>
          <div className="settings-member-actions"><button onClick={()=>setDetail(m)}>Detalhes</button><button onClick={()=>edit(m)}>Editar</button><button type="button" className="workspace-secondary text-destructive" disabled={busy} onClick={()=>void removeMember(m)}>Excluir</button></div>
        </div>)}</div>}
    </section>
    {detail && <div className="settings-overlay" onClick={closeOnBackdrop(()=>setDetail(null))}>
      <section className="settings-modal settings-detail" role="dialog" aria-modal="true" aria-label="Detalhes do funcionário">
        <span className="settings-initials">{detail.name.slice(0,2).toUpperCase()}</span>
        <h2>{detail.name}</h2><span className={'settings-status '+(detail.active?'active':'')}>{detail.active?'Ativo':'Inativo'}</span>
        <dl>{[['Cargo',detail.job],['E-mail',detail.email],['Telefone',detail.phone],['Observações',detail.notes]].map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value || 'Não informado'}</dd></div>)}</dl>
        <div className="settings-form-actions"><button className="workspace-secondary" onClick={()=>setDetail(null)}>Fechar</button>
          <button className="workspace-primary" onClick={()=>{const member=detail;setDetail(null);edit(member);}}>Editar</button></div>
      </section>
    </div>}
    {open && <div className="settings-overlay" onClick={closeOnBackdrop(()=>{if(!busy)setOpen(false);})}>
      <form className="settings-form settings-modal" onSubmit={save} role="dialog" aria-modal="true" aria-label="Cadastro de funcionário">
        <h2>{editing!=null?'Editar funcionário':'Adicionar funcionário'}</h2>
        <p>Dados do integrante da equipe.</p>
        <label>Nome completo *<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label>Função *<select required value={form.job} onChange={e=>setForm({...form,job:e.target.value})}>
          <option value="">Selecione a função</option>
          {form.job && !jobOptions.includes(form.job) && <option value={form.job}>{form.job}</option>}
          {jobOptions.map(job=><option key={job} value={job}>{job}</option>)}
        </select>
        <small className="text-muted-foreground">A função identifica o cargo no cadastro da equipe.</small></label>
        <label>E-mail<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
        <label>Senha de acesso<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Obrigatória no cadastro com e-mail; vazio mantém na edição" autoComplete="new-password"/></label>
        
        <label>Observações<textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
        <label className="settings-check"><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Funcionário ativo</label>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <div className="settings-form-actions"><button type="button" className="workspace-secondary" onClick={()=>setOpen(false)}>Cancelar</button>
          <button type="submit" disabled={busy} className="workspace-primary">Salvar funcionário</button></div>
      </form>
    </div>}
  </div>;
}
