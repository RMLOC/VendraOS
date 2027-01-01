import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export const LegalPage: React.FC<{ initialTab?: 'termos' | 'privacidade' }> = ({ initialTab = 'termos' }) => {
  const [tab, setTab] = useState<'termos' | 'privacidade'>(initialTab);
  const updatedAt = '31 de dezembro de 2026';

  return (
    <main className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Vendra · Documentação Legal</p>
            <h1 className="text-2xl font-bold">
              {tab === 'termos' ? 'Termos de Uso' : 'Política de Privacidade (LGPD)'}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">Última atualização: {updatedAt}</p>
          </div>
          <Link to="/login" className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted">
            Voltar ao login
          </Link>
        </header>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('termos')}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${tab === 'termos' ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'}`}
          >
            Termos de Uso
          </button>
          <button
            type="button"
            onClick={() => setTab('privacidade')}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${tab === 'privacidade' ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'}`}
          >
            Política de Privacidade
          </button>
        </div>

        <article className="bg-card border border-border rounded-xl p-6 space-y-4 text-sm leading-relaxed">
          {tab === 'termos' ? (
            <>
              <h2 className="text-base font-bold">1. Aceitação e Objeto</h2>
              <p>
                Estes Termos regulam o uso da plataforma <strong>Vendra PDV / OS</strong>, destinada à gestão comercial,
                controle de estoque, vendas, caixa e ordens de serviço. Ao acessar ou utilizar o sistema, o usuário
                concorda integralmente com estas condições.
              </p>

              <h2 className="text-base font-bold">2. Natureza Não Fiscal dos Comprovantes</h2>
              <p>
                Os comprovantes gerados pelo sistema têm caráter <strong>gerencial e não fiscal</strong>, não substituindo
                a emissão de NFC-e, NF-e, NFS-e ou quaisquer documentos fiscais exigidos pela legislação tributária
                brasileira. A conformidade fiscal é de responsabilidade exclusiva da loja usuária.
              </p>

              <h2 className="text-base font-bold">3. Armazenamento Local e Responsabilidade por Backup</h2>
              <p>
                Na versão atual, os dados operacionais são armazenados prioritariamente de forma local no navegador do
                dispositivo (<code>IndexedDB</code>). A limpeza do cache/dados do navegador, formatação, falha de hardware
                ou troca de equipamento pode resultar na perda definitiva das informações. Cabe exclusivamente ao usuário
                realizar backups periódicos e manter cópias de segurança.
              </p>

              <h2 className="text-base font-bold">4. Credenciais e Acesso Multiloja</h2>
              <p>
                O cadastro de lojas é controlado pelo administrador da plataforma. Cada loja é responsável pela guarda de
                suas senhas, pelos acessos concedidos à sua equipe e por todas as ações realizadas com suas credenciais.
              </p>

              <h2 className="text-base font-bold">5. Limitação de Responsabilidade</h2>
              <p>
                O sistema é fornecido &ldquo;no estado em que se encontra&rdquo;. Nos limites da lei, a plataforma não se
                responsabiliza por danos indiretos, lucros cessantes, perda de dados causada por ausência de backup ou
                falhas decorrentes de navegador, energia, internet ou equipamentos de terceiros.
              </p>

              <h2 className="text-base font-bold">6. Suspensão e Encerramento</h2>
              <p>
                O acesso poderá ser suspenso ou encerrado em caso de uso indevido, tentativa de violação de segurança,
                inadimplência ou descumprimento destes Termos.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-base font-bold">1. Papel das Partes (LGPD — Lei nº 13.709/2018)</h2>
              <p>
                Em relação aos dados de clientes finais, fornecedores e funcionários inseridos por cada loja, a
                <strong> loja usuária atua como Controladora</strong> dos dados pessoais, sendo responsável por obter
                base legal e informar os titulares. A plataforma atua como fornecedora da ferramenta tecnológica.
              </p>

              <h2 className="text-base font-bold">2. Quais Dados São Tratados</h2>
              <p>
                Podem ser armazenados: nome e e-mail de acesso da loja e da equipe, dados comerciais da loja (nome
                fantasia, endereço, telefone), e registros operacionais inseridos pelo lojista (clientes, produtos,
                vendas, caixa e ordens de serviço).
              </p>

              <h2 className="text-base font-bold">3. Local de Armazenamento</h2>
              <p>
                Os registros operacionais são gravados localmente no navegador do próprio dispositivo do usuário
                (<code>IndexedDB</code> e <code>localStorage</code>). O sistema não comercializa nem compartilha dados
                pessoais com terceiros para fins publicitários.
              </p>

              <h2 className="text-base font-bold">4. Segurança e Boas Práticas</h2>
              <p>
                Utilizamos isolamento lógico por identificador de loja (<code>store_id</code>) e controle de sessão.
                Recomendamos o uso de senhas fortes, bloqueio do computador quando fora do posto de trabalho e não
                compartilhar credenciais de administrador ou proprietário.
              </p>

              <h2 className="text-base font-bold">5. Direitos do Titular e Exclusão</h2>
              <p>
                O titular pode solicitar confirmação, correção ou exclusão de seus dados diretamente à loja onde foi
                atendido. O usuário também pode apagar os dados locais a qualquer momento limpando os dados do site no
                navegador ou excluindo registros dentro do próprio sistema.
              </p>
            </>
          )}
        </article>
      </div>
    </main>
  );
};