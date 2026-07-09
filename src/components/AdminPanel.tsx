import React, { useState } from 'react';
import { Usuario, Feriado, AuditLog, Sector, HolidayType } from '../types';
import { 
  Check, X, Shield, Users, User, Trash, Plus, 
  Calendar, FileText, AlertTriangle, Eye, ToggleLeft, ToggleRight, CalendarDays, Camera
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';

interface AdminPanelProps {
  allUsers: Usuario[];
  holidays: Feriado[];
  auditLogs: AuditLog[];
  sectors: Sector[];
  onApproveUser: (userId: string) => void;
  onRejectUser: (userId: string) => void;
  onUpdateUserPermissions: (userId: string, updates: Partial<Usuario>) => void;
  onAddHoliday: (holiday: Omit<Feriado, 'id'>) => void;
  onDeleteHoliday: (holidayId: string) => void;
  currentUser: Usuario;
  onTriggerPhotoEdit?: (user: Usuario) => void;
  onDeleteUser: (userId: string) => void;
  onClearDemoData: () => void;
}

export default function AdminPanel({
  allUsers,
  holidays,
  auditLogs,
  sectors,
  onApproveUser,
  onRejectUser,
  onUpdateUserPermissions,
  onAddHoliday,
  onDeleteHoliday,
  currentUser,
  onTriggerPhotoEdit,
  onDeleteUser,
  onClearDemoData
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'approvals' | 'permissions' | 'holidays' | 'audit' | 'maintenance'>('approvals');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  
  // Holiday Form State
  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayType, setHolidayType] = useState<HolidayType>('corporativo');
  const [holidayRecurrent, setHolidayRecurrent] = useState(true);

  // Search/Filters
  const [searchUserQuery, setSearchUserQuery] = useState('');

  // Pending users
  const pendingUsers = allUsers.filter(u => u.status === 'pendente');
  // Active users (excluding Admin to prevent locking oneself)
  const nonAdminUsers = allUsers.filter(u => u.id !== currentUser.id && u.status !== 'pendente');

  const handleAddHolidaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayName || !holidayDate) return;
    onAddHoliday({
      nome: holidayName,
      data: holidayDate,
      tipo: holidayType,
      recorrente: holidayRecurrent
    });
    setHolidayName('');
    setHolidayDate('');
    setHolidayType('corporativo');
    setHolidayRecurrent(true);
  };

  const getHolidayTypeLabel = (type: HolidayType) => {
    switch (type) {
      case 'nacional': return 'Nacional';
      case 'estadual': return 'Estadual';
      case 'municipal': return 'Municipal';
      case 'corporativo': return 'Corporativo (Ponto Facultativo)';
    }
  };

  return (
    <div className="bg-meel-bg-card border border-slate-800/80 rounded-3xl p-6 sm:p-8 font-sans text-slate-100 shadow-2xl relative" id="admin-panel-container">
      {/* Decorative ambient color */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 border-b border-slate-800/60 gap-4 relative z-10">
        <div>
          <h2 className="text-3xl font-bold font-classic text-white flex items-center gap-3">
            <Shield className="w-7 h-7 text-amber-400" />
            Painel do Administrador
          </h2>
          <p className="text-xs text-meel-slate-muted font-mono mt-2 uppercase tracking-wide">
            Controle granular de cadastros, hierarquias, permissões, feriados e logs de auditoria.
          </p>
        </div>

        {/* Admin Tabs */}
        <div className="flex bg-meel-bg-dark p-1 rounded-xl border border-slate-850 self-stretch md:self-auto overflow-x-auto">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeTab === 'approvals' 
                ? 'bg-meel-green/15 text-meel-green border border-meel-green/25 shadow-md font-extrabold' 
                : 'text-meel-slate-muted hover:text-white'
            }`}
          >
            Aprovações
            {pendingUsers.length > 0 && (
              <span className="bg-meel-green text-slate-950 text-[10px] px-2 py-0.5 rounded-full font-black ml-1.5">
                {pendingUsers.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('permissions')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeTab === 'permissions' 
                ? 'bg-meel-green/15 text-meel-green border border-meel-green/25 shadow-md font-extrabold' 
                : 'text-meel-slate-muted hover:text-white'
            }`}
          >
            Hierarquia & Permissões
          </button>
          <button
            onClick={() => setActiveTab('holidays')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeTab === 'holidays' 
                ? 'bg-meel-green/15 text-meel-green border border-meel-green/25 shadow-md font-extrabold' 
                : 'text-meel-slate-muted hover:text-white'
            }`}
          >
            Feriados
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeTab === 'audit' 
                ? 'bg-meel-green/15 text-meel-green border border-meel-green/25 shadow-md font-extrabold' 
                : 'text-meel-slate-muted hover:text-white'
            }`}
          >
            Log de Auditoria
          </button>
          <button
            onClick={() => setActiveTab('maintenance')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeTab === 'maintenance' 
                ? 'bg-meel-green/15 text-meel-green border border-meel-green/25 shadow-md font-extrabold' 
                : 'text-meel-slate-muted hover:text-white'
            }`}
          >
            Ações Globais
          </button>
        </div>
      </div>

      {/* TABS CONTENT */}
      <div className="mt-6 relative z-10">
        
        {/* TAB 1: approvals */}
        {activeTab === 'approvals' && (
          <div className="space-y-4" id="admin-approvals-tab">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold font-mono uppercase tracking-wider text-slate-400">Solicitações de Acesso Pendentes</h3>
              <span className="text-xs text-slate-500 font-mono">{pendingUsers.length} pendentes</span>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 bg-meel-bg-dark rounded-2xl border border-dashed border-slate-800 text-center">
                <Users className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-sm text-slate-400 font-medium">Nenhum cadastro aguardando aprovação.</p>
                <p className="text-xs text-slate-600 mt-1">Novos usuários se cadastram no botão 'Novo Cadastro' do switcher superior.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {pendingUsers.map(user => (
                  <div key={user.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 bg-meel-bg-dark border border-slate-850 rounded-2xl gap-4">
                    <div className="flex items-center gap-3">
                      <div 
                        onClick={() => onTriggerPhotoEdit?.(user)} 
                        className="relative group cursor-pointer"
                        title="Clique para gerenciar foto de identificação"
                      >
                        <UserAvatar user={user} size="md" className="ring-2 ring-slate-800 group-hover:ring-meel-green/50 transition-all duration-200" />
                        <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                          <Camera className="w-3.5 h-3.5 text-white" />
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white font-classic">{user.nome}</h4>
                        <p className="text-xs text-slate-450 font-mono">{user.email} • {user.cargo}</p>
                        {user.telefone && (
                          <p className="text-[11px] text-slate-500 font-mono mt-1">
                            Telefone: <strong className="text-meel-green">{user.telefone}</strong>
                          </p>
                        )}
                        <div className="flex gap-2 mt-2">
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-meel-green/10 text-meel-green border border-meel-green/20 font-medium">
                            Papel Sugerido: {user.papel.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto self-end sm:self-center">
                      <button
                        onClick={() => onRejectUser(user.id)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Rejeitar
                      </button>
                      <button
                        onClick={() => onApproveUser(user.id)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-black px-5 py-2.5 rounded-xl transition shadow-md cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Aprovar e Liberar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: permissions */}
        {activeTab === 'permissions' && (
          <div className="space-y-6" id="admin-permissions-tab">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold font-mono uppercase tracking-wider text-slate-400">Controle Granular de Permissões</h3>
                <p className="text-xs text-slate-500 mt-1">Defina quais calendários os usuários podem ver e quem pode agendar compromissos em nome de outros.</p>
              </div>
              <input
                type="text"
                placeholder="Buscar usuário..."
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                className="w-full sm:w-64 bg-meel-bg-dark border border-slate-800 rounded-xl py-2 px-4 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green"
              />
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-meel-bg-dark">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/40 text-slate-400 text-xs uppercase tracking-wider font-mono font-bold">
                    <th className="p-4">Colaborador</th>
                    <th className="p-4">Papel</th>
                    <th className="p-4">Agendas Permitidas</th>
                    <th className="p-4">Setores Notificados</th>
                    <th className="p-4 text-center">Agendar para Terceiros</th>
                    <th className="p-4 text-center">Excluir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-sm">
                  {nonAdminUsers
                    .filter(u => u.nome.toLowerCase().includes(searchUserQuery.toLowerCase()) || u.email.toLowerCase().includes(searchUserQuery.toLowerCase()))
                    .map(user => {
                      const otherUsers = allUsers.filter(u => u.id !== user.id && u.status === 'ativo');

                      return (
                        <tr key={user.id} className="hover:bg-slate-900/20 transition">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div 
                                onClick={() => onTriggerPhotoEdit?.(user)}
                                className="relative group cursor-pointer shrink-0"
                                title="Clique para gerenciar foto de identificação"
                              >
                                <UserAvatar user={user} size="sm" className="ring-2 ring-slate-800 group-hover:ring-meel-green/40 transition-all duration-200" />
                                <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                                  <Camera className="w-3 h-3 text-white" />
                                </div>
                              </div>
                              <div className="min-w-0 space-y-1">
                                <div className="font-bold text-white font-classic truncate" title={user.nome}>{user.nome}</div>
                                <div className="text-xs text-slate-400 font-mono truncate mb-1" title={user.cargo}>{user.cargo}</div>
                                <div className="text-[10px] space-y-1 bg-slate-900/30 p-2 rounded-xl border border-slate-800/40">
                                  <div className="flex items-center gap-1">
                                    <span className="text-slate-500 font-mono">E-mail:</span>
                                    <input 
                                      type="email"
                                      value={user.email}
                                      onChange={(e) => onUpdateUserPermissions(user.id, { email: e.target.value })}
                                      className="bg-transparent border-b border-transparent hover:border-slate-800 focus:border-meel-green focus:outline-none text-[10px] text-slate-300 font-mono w-44 p-0"
                                    />
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="text-slate-500 font-mono">Tel:</span>
                                    <input 
                                      type="tel"
                                      value={user.telefone || ''}
                                      onChange={(e) => {
                                        const digits = e.target.value.replace(/\D/g, '');
                                        let formatted = digits;
                                        if (digits.length > 2) {
                                          if (digits.length <= 6) {
                                            formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
                                          } else if (digits.length <= 10) {
                                            formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
                                          } else {
                                            formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
                                          }
                                        }
                                        onUpdateUserPermissions(user.id, { telefone: formatted });
                                      }}
                                      placeholder="(XX) XXXXX-XXXX"
                                      className="bg-transparent border-b border-transparent hover:border-slate-800 focus:border-meel-green focus:outline-none text-[10px] text-meel-green font-mono w-44 p-0"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <select
                              value={user.papel}
                              onChange={(e) => onUpdateUserPermissions(user.id, { papel: e.target.value as any })}
                              className="bg-meel-bg-card border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-200 cursor-pointer focus:ring-1 focus:ring-meel-green focus:outline-none"
                            >
                              <option value="administrador">Administrador</option>
                              <option value="gestor">Gestor / Supervisor</option>
                              <option value="padrao">Usuário Padrão</option>
                              <option value="convidado">Convidado Externo</option>
                            </select>
                          </td>
                          <td className="p-4 max-w-xs">
                            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                              {otherUsers.map(ou => {
                                const allowed = user.agendas_permitidas.includes(ou.id);
                                return (
                                  <button
                                    key={ou.id}
                                    onClick={() => {
                                      const newAgendas = allowed
                                        ? user.agendas_permitidas.filter(id => id !== ou.id)
                                        : [...user.agendas_permitidas, ou.id];
                                      onUpdateUserPermissions(user.id, { agendas_permitidas: newAgendas });
                                    }}
                                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium border transition ${
                                      allowed
                                        ? 'bg-meel-green/15 text-meel-green border-meel-green/30'
                                        : 'bg-meel-bg-card text-slate-400 border-slate-800 hover:bg-slate-800'
                                    }`}
                                  >
                                    {ou.nome.split(' ')[0]}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1">
                              {sectors.map(sec => {
                                const allowed = user.pode_notificar_grupos.includes(sec.nome);
                                return (
                                  <button
                                    key={sec.id}
                                    onClick={() => {
                                      const newGroups = allowed
                                        ? user.pode_notificar_grupos.filter(n => n !== sec.nome)
                                        : [...user.pode_notificar_grupos, sec.nome];
                                      onUpdateUserPermissions(user.id, { pode_notificar_grupos: newGroups });
                                    }}
                                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium border transition ${
                                      allowed
                                        ? 'bg-meel-green/15 text-meel-green border-meel-green/30'
                                        : 'bg-meel-bg-card text-slate-400 border-slate-800 hover:bg-slate-800'
                                    }`}
                                  >
                                    {sec.nome}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => {
                                onUpdateUserPermissions(user.id, { pode_agendar_terceiros: !user.pode_agendar_terceiros });
                              }}
                              className="text-slate-400 hover:text-white transition focus:outline-none"
                            >
                              {user.pode_agendar_terceiros ? (
                                <ToggleRight className="w-7 h-7 text-meel-green mx-auto" />
                              ) : (
                                <ToggleLeft className="w-7 h-7 text-slate-650 mx-auto" />
                              )}
                            </button>
                          </td>
                          <td className="p-4 text-center">
                            {confirmDeleteUserId === user.id ? (
                              <div className="flex items-center justify-center gap-1 bg-rose-500/10 border border-rose-500/20 rounded-lg p-1 max-w-[150px] mx-auto">
                                <button
                                  onClick={() => {
                                    onDeleteUser(user.id);
                                    setConfirmDeleteUserId(null);
                                  }}
                                  className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[10px] rounded transition cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded transition cursor-pointer"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmDeleteUserId(user.id)}
                                className="text-rose-500 hover:text-rose-400 p-2 hover:bg-rose-500/10 rounded-xl transition cursor-pointer"
                                title="Excluir Colaborador"
                              >
                                <Trash className="w-4 h-4 mx-auto" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: holidays */}
        {activeTab === 'holidays' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="admin-holidays-tab">
            {/* Left side: Form to Add Holiday */}
            <div className="lg:col-span-1 bg-meel-bg-dark p-6 border border-slate-850 rounded-2xl h-fit">
              <h3 className="text-sm font-bold text-white font-classic mb-1 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-meel-green" />
                Cadastrar Feriado / Recesso
              </h3>
              <p className="text-xs text-slate-400 font-mono mb-4">Cadastre recessos da empresa ou feriados locais para bloquear/alertar novos agendamentos.</p>

              <form onSubmit={handleAddHolidaySubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold font-mono uppercase text-slate-400 mb-1.5">Título do Evento</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Aniversário da Cidade"
                    value={holidayName}
                    onChange={(e) => setHolidayName(e.target.value)}
                    className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-meel-green transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold font-mono uppercase text-slate-400 mb-1.5">Data</label>
                  <input
                    type="date"
                    required
                    value={holidayDate}
                    onChange={(e) => setHolidayDate(e.target.value)}
                    className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-meel-green transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold font-mono uppercase text-slate-400 mb-1.5">Tipo de Abrangência</label>
                  <select
                    value={holidayType}
                    onChange={(e) => setHolidayType(e.target.value as any)}
                    className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-meel-green transition cursor-pointer"
                  >
                    <option value="nacional">Nacional</option>
                    <option value="estadual">Estadual</option>
                    <option value="municipal">Municipal</option>
                    <option value="corporativo">Corporativo (Ponto Facultativo)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="recurrent-checkbox"
                    checked={holidayRecurrent}
                    onChange={(e) => setHolidayRecurrent(e.target.checked)}
                    className="rounded border-slate-800 bg-meel-bg-card text-meel-green focus:ring-0 w-4 h-4"
                  />
                  <label htmlFor="recurrent-checkbox" className="text-xs text-slate-300 font-mono cursor-pointer">
                    Anual Fixo (Recorrente todo ano)
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-black py-3 rounded-xl transition shadow-lg cursor-pointer"
                >
                  Confirmar Cadastro
                </button>
              </form>
            </div>

            {/* Right side: List of Holidays */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-sm font-semibold font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-meel-green" />
                Feriados Cadastrados ({holidays.length})
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {holidays
                  .sort((a, b) => a.data.localeCompare(b.data))
                  .map(holiday => (
                    <div key={holiday.id} className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl flex items-start justify-between gap-2 hover:border-slate-800 transition">
                      <div>
                        <div className="font-bold text-white text-sm font-classic">{holiday.nome}</div>
                        <div className="text-xs text-slate-400 font-mono mt-1.5 flex items-center gap-2">
                          <span className="bg-meel-bg-card px-2 py-0.5 rounded border border-slate-800 text-meel-green font-semibold">
                            {holiday.data.split('-').reverse().join('/')}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {getHolidayTypeLabel(holiday.tipo)} {holiday.recorrente && '• Recorrente'}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteHoliday(holiday.id)}
                        className="text-slate-600 hover:text-rose-400 p-1.5 rounded-full hover:bg-slate-800 transition cursor-pointer"
                        title="Remover Feriado"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: audit logs */}
        {activeTab === 'audit' && (
          <div className="space-y-4" id="admin-audit-tab">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold font-mono uppercase tracking-wider text-slate-400">Log de Auditoria e Segurança</h3>
              <span className="text-xs text-slate-500 font-mono">{auditLogs.length} eventos registrados</span>
            </div>

            <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6 font-medium">Nenhum evento registrado no log.</p>
              ) : (
                auditLogs
                  .sort((a, b) => b.data.localeCompare(a.data))
                  .map((log, index) => (
                    <div key={log.id || index} className="p-4 bg-meel-bg-dark border-l-2 border-meel-green rounded-r-xl rounded-l-xs flex flex-col md:flex-row items-start justify-between gap-3 text-xs hover:bg-slate-950/40 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm font-classic">{log.realizado_por_nome}</span>
                          <span className="text-meel-slate-muted font-mono">• {log.acao}</span>
                        </div>
                        <p className="text-slate-300 font-sans leading-relaxed">{log.detalhes}</p>
                      </div>
                      <span className="text-slate-500 font-mono whitespace-nowrap self-end md:self-start">
                        {new Date(log.data).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: System Maintenance */}
        {activeTab === 'maintenance' && (
          <div className="space-y-6" id="admin-maintenance-tab">
            <div>
              <h3 className="text-sm font-semibold font-mono uppercase tracking-wider text-slate-400">Manutenção & Dados Globais</h3>
              <p className="text-xs text-slate-500 mt-1">Gerencie a base de dados do sistema, incluindo a limpeza de informações demonstrativas ou reset completo.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Purge Demo Data Card */}
              <div className="p-6 bg-rose-500/5 border border-rose-500/20 rounded-2xl space-y-4">
                <div className="flex items-center gap-2.5 text-rose-400">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h4 className="font-bold text-base font-classic">Limpar Dados de Demonstração</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  Esta ação excluirá permanentemente todos os compromissos de exemplo, usuários demonstrativos/fictícios (como Carlos Silva, Bruno Lima, Ana Souza, etc.) e os logs de auditoria carregados por padrão no sistema.
                </p>
                <p className="text-[11px] text-rose-300 font-bold font-sans">
                  ⚠️ Sua conta de administrador ({currentUser.nome}) e suas configurações de perfil continuarão intocadas e seguras.
                </p>
                {confirmClearDemo ? (
                  <div className="space-y-3 bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl animate-fade-in text-center">
                    <p className="text-xs text-rose-300 font-extrabold uppercase tracking-wide">Você tem certeza absoluta?</p>
                    <p className="text-[10px] text-slate-300">Isso apagará permanentemente todos os dados demonstrativos de testes.</p>
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => {
                          onClearDemoData();
                          setConfirmClearDemo(false);
                        }}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-2 px-4 rounded-lg transition cursor-pointer"
                      >
                        Sim, Apagar Tudo
                      </button>
                      <button
                        onClick={() => setConfirmClearDemo(false)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-2 px-4 rounded-lg transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmClearDemo(true)}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-black py-3 px-4 rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trash className="w-4 h-4" />
                    Apagar Dados de Demonstração
                  </button>
                )}
              </div>

              {/* Maintenance Information Card */}
              <div className="p-6 bg-meel-bg-dark border border-slate-850 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-meel-green">
                  <Shield className="w-5 h-5" />
                  <h4 className="font-bold text-sm font-classic">Modo de Operação Ativo</h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">
                  O sistema de agenda está configurado em modo sandbox com persistência local criptografada. Como administrador principal, suas permissões de override dão a você o poder de moderar qualquer convite ou excluir qualquer reunião ou conta pendente.
                </p>
                <div className="pt-2 text-[11px] font-mono text-slate-500 space-y-1">
                  <p>• Versão do Sistema: <strong className="text-slate-350">v2.4.0-production</strong></p>
                  <p>• Banco de Dados: <strong className="text-slate-350">Local Storage (Sincronizado)</strong></p>
                  <p>• Administrador Conectado: <strong className="text-meel-green">{currentUser.email}</strong></p>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
