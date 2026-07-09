import React, { useState, useEffect } from 'react';
import { Compromisso, Usuario, PropostaAlteracao, IndividualStatus } from '../types';
import { 
  X, Clock, MapPin, Globe, Users, Eye, Lock, EyeOff,
  CheckCircle, XCircle, AlertCircle, History, MessageSquare, 
  Send, Calendar as CalendarIcon, Check, ShieldAlert, BadgeHelp,
  Mail, Phone
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';

interface MeetingDetailModalProps {
  appointment: Compromisso;
  currentUser: Usuario;
  onClose: () => void;
  onAcceptInvite: (appointmentId: string) => void;
  onRejectInvite: (appointmentId: string, justification: string) => void;
  onSuggestAlteration: (appointmentId: string, data: {
    nova_data: string;
    nova_hora_inicio: string;
    nova_hora_fim: string;
    observacao: string;
  }) => void;
  onRespondToProposal: (appointmentId: string, proposalId: string, response: 'aceitar' | 'recusar') => void;
  onCancelAppointment: (appointmentId: string) => void;
  onDeleteAppointment: (appointmentId: string) => void;
  onMarkAsRead: (appointmentId: string) => void;
  allUsers?: Usuario[];
}

export default function MeetingDetailModal({
  appointment,
  currentUser,
  onClose,
  onAcceptInvite,
  onRejectInvite,
  onSuggestAlteration,
  onRespondToProposal,
  onCancelAppointment,
  onDeleteAppointment,
  onMarkAsRead,
  allUsers = []
}: MeetingDetailModalProps) {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [justification, setJustification] = useState('');
  
  const [showSuggestForm, setShowSuggestForm] = useState(false);
  const [sugData, setSugData] = useState('');
  const [sugHoraInicio, setSugHoraInicio] = useState('09:00');
  const [sugHoraFim, setSugHoraFim] = useState('10:00');
  const [sugObs, setSugObs] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isCreator = appointment.criado_por === currentUser.id;
  const isAdmin = currentUser.papel === 'administrador';
  
  // Find recipient status for current user
  const recipientRecord = appointment.destinatarios.find(d => d.usuario_id === currentUser.id);
  const isRecipient = !!recipientRecord;

  // Mark as read automatically on load if recipient has not read it yet
  useEffect(() => {
    if (isRecipient && recipientRecord && !recipientRecord.lido) {
      onMarkAsRead(appointment.id);
    }
  }, [appointment.id, isRecipient, recipientRecord?.lido, onMarkAsRead]);

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!justification.trim()) return;
    onRejectInvite(appointment.id, justification);
    setJustification('');
    setShowRejectForm(false);
  };

  const handleSuggestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sugData || !sugHoraInicio || !sugHoraFim || !sugObs.trim()) return;
    onSuggestAlteration(appointment.id, {
      nova_data: sugData,
      nova_hora_inicio: sugHoraInicio,
      nova_hora_fim: sugHoraFim,
      observacao: sugObs
    });
    setSugData('');
    setSugObs('');
    setShowSuggestForm(false);
  };

  // Check if there is an active pending proposal
  const activeProposal = appointment.historico_negociacao.find(p => p.status === 'pendente');

  const getVisibilityBadge = (vis: string) => {
    switch (vis) {
      case 'privado': return <span className="flex items-center gap-1 text-[10px] bg-red-500/10 text-red-400 px-2.5 py-1 rounded-full border border-red-500/20 font-medium font-mono"><Lock className="w-3 h-3" /> Privado</span>;
      case 'direcionado': return <span className="flex items-center gap-1 text-[10px] bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full border border-amber-500/20 font-medium font-mono"><EyeOff className="w-3 h-3" /> Direcionado</span>;
      case 'equipe': return <span className="flex items-center gap-1 text-[10px] bg-meel-green/10 text-meel-green px-2.5 py-1 rounded-full border border-meel-green/20 font-medium font-mono"><Users className="w-3 h-3 text-meel-green" /> Setor: {appointment.setor}</span>;
      default: return <span className="flex items-center gap-1 text-[10px] bg-teal-500/10 text-teal-400 px-2.5 py-1 rounded-full border border-teal-500/20 font-medium font-mono"><Globe className="w-3 h-3" /> Público / Geral</span>;
    }
  };

  const getPriorityBadge = (pri: string) => {
    switch (pri) {
      case 'urgente': return <span className="text-[10px] bg-rose-500/10 text-rose-400 px-2.5 py-1 rounded-full border border-rose-500/20 font-bold font-mono">URGENTE</span>;
      case 'alta': return <span className="text-[10px] bg-orange-500/10 text-orange-400 px-2.5 py-1 rounded-full border border-orange-500/20 font-bold font-mono">ALTA</span>;
      case 'media': return <span className="text-[10px] bg-meel-green/10 text-meel-green px-2.5 py-1 rounded-full border border-meel-green/20 font-bold font-mono">MÉDIA</span>;
      default: return <span className="text-[10px] bg-teal-500/10 text-teal-400 px-2.5 py-1 rounded-full border border-teal-500/20 font-bold font-mono">BAIXA</span>;
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'confirmado': return <span className="text-xs px-3 py-1 rounded-full bg-meel-green/15 text-meel-green border border-meel-green/25 font-bold font-mono">CONFIRMADO</span>;
      case 'negociacao': return <span className="text-xs px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25 font-bold font-mono">EM NEGOCIAÇÃO</span>;
      case 'recusado': return <span className="text-xs px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/25 font-bold font-mono">RECUSADO</span>;
      case 'cancelado': return <span className="text-xs px-3 py-1 rounded-full bg-slate-850 text-slate-550 border border-slate-800 font-bold font-mono line-through">CANCELADO</span>;
      default: return <span className="text-xs px-3 py-1 rounded-full bg-teal-500/15 text-teal-400 border border-teal-500/25 font-bold font-mono">PENDENTE</span>;
    }
  };

  const getIndividualStatusIcon = (st: IndividualStatus) => {
    switch (st) {
      case 'aceito': return <CheckCircle className="w-4.5 h-4.5 text-meel-green" title="Confirmou Presença" />;
      case 'recusado': return <XCircle className="w-4.5 h-4.5 text-rose-450" title="Recusou Convite" />;
      case 'sugestao': return <AlertCircle className="w-4.5 h-4.5 text-amber-400" title="Sugeriu Alteração de Horário" />;
      default: return <BadgeHelp className="w-4.5 h-4.5 text-slate-500 animate-pulse" title="Aguardando Confirmação" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="meeting-detail-modal">
      <div className="bg-meel-bg-card border border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto text-slate-100 shadow-2xl p-8 font-sans flex flex-col md:flex-row gap-6 relative">
        
        {/* Ambient glow decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-meel-green/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* Left/Main Column: Appointment details */}
        <div className="flex-1 space-y-5 relative z-10">
          <div className="flex items-start justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-2 items-center">
                {getStatusBadge(appointment.status)}
                {getPriorityBadge(appointment.prioridade)}
                {getVisibilityBadge(appointment.visibilidade)}
              </div>
              <h3 className="text-2xl font-bold font-classic text-white mt-3 leading-snug">{appointment.titulo}</h3>
              {(() => {
                const creatorUser = allUsers.find(u => u.id === appointment.criado_por);
                return (
                  <p className="text-[11px] text-meel-slate-muted font-mono uppercase tracking-wider flex flex-wrap items-center gap-x-1.5">
                    <span>Organizado por: <strong className="text-meel-green">{appointment.criado_por_nome}</strong></span>
                    {creatorUser && (
                      <span className="normal-case text-slate-450 text-[10px]">
                        (<a href={`mailto:${creatorUser.email}`} className="hover:underline hover:text-meel-green">{creatorUser.email}</a>
                        {creatorUser.telefone && (
                          <> • <a href={`tel:${creatorUser.telefone}`} className="hover:underline hover:text-meel-green">{creatorUser.telefone}</a></>
                        )}
                        )
                      </span>
                    )}
                  </p>
                );
              })()}
            </div>
            {/* Mobile close button if side-by-side splits */}
            <button onClick={onClose} className="text-meel-slate-muted hover:text-white p-1 rounded-full hover:bg-slate-800 transition md:hidden">
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed bg-meel-bg-dark p-5 rounded-2xl border border-slate-850 font-sans whitespace-pre-wrap">{appointment.descricao}</p>

          {/* Time & Place card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl flex items-center gap-3">
              <CalendarIcon className="w-5 h-5 text-meel-green shrink-0" />
              <div>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-bold">Data & Horário</p>
                <p className="text-xs text-white font-bold mt-1">
                  {appointment.data.split('-').reverse().join('/')} às {appointment.hora_inicio} - {appointment.hora_fim}
                </p>
              </div>
            </div>

            <div className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl flex items-center gap-3">
              <MapPin className="w-5 h-5 text-teal-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-bold">Local / Chamada</p>
                <p className="text-xs text-white font-bold mt-1 truncate" title={appointment.local}>
                  {appointment.local.startsWith('http') ? (
                    <a href={appointment.local} target="_blank" rel="noreferrer" className="text-meel-green hover:underline">Link de Vídeo</a>
                  ) : appointment.local || 'Não especificado'}
                </p>
              </div>
            </div>
          </div>

          {/* Informações de Contato do Compromisso */}
          {(appointment.email_contato || appointment.telefone_contato) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {appointment.email_contato && (
                <div className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl flex items-center gap-3">
                  <Mail className="w-5 h-5 text-indigo-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-bold">E-mail de Contato</p>
                    <p className="text-xs text-white font-bold mt-1 truncate" title={appointment.email_contato}>
                      <a href={`mailto:${appointment.email_contato}`} className="hover:underline text-slate-200 hover:text-meel-green transition">
                        {appointment.email_contato}
                      </a>
                    </p>
                  </div>
                </div>
              )}

              {appointment.telefone_contato && (
                <div className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl flex items-center gap-3">
                  <Phone className="w-5 h-5 text-meel-green shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-bold">Telefone de Contato</p>
                    <p className="text-xs text-white font-bold mt-1 truncate" title={appointment.telefone_contato}>
                      <a href={`tel:${appointment.telefone_contato}`} className="hover:underline text-slate-200 hover:text-meel-green transition">
                        {appointment.telefone_contato}
                      </a>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* NEGOTIATION TIMELINE */}
          <div className="space-y-3 pt-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <History className="w-4 h-4 text-amber-400" />
              Histórico de Negociação
            </h4>

            {appointment.historico_negociacao.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic">Nenhuma alteração proposta para este compromisso.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {appointment.historico_negociacao.map((proposal, idx) => (
                  <div key={proposal.id || idx} className="p-4 bg-meel-bg-dark border border-slate-850 rounded-2xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-white font-classic">{proposal.proposto_por_nome}</strong>
                      <span className={`text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                        proposal.status === 'aceita' 
                          ? 'bg-meel-green/10 text-meel-green border-meel-green/20' 
                          : proposal.status === 'recusada' 
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'
                      }`}>
                        PROPOSTA {proposal.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[11px] text-meel-green font-mono font-semibold">
                      Mover para: {proposal.nova_data.split('-').reverse().join('/')} às {proposal.nova_hora_inicio} - {proposal.nova_hora_fim}
                    </p>
                    <div className="text-slate-300 italic bg-meel-bg-card p-2.5 rounded-xl border border-slate-800 flex items-start gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span>"{proposal.observacao}"</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* DYNAMIC RECIPIENT ACTIONS */}
          {appointment.status !== 'cancelado' && (
            <div className="pt-4 border-t border-slate-800/60 space-y-3">
              {/* Recipient has pending status */}
              {isRecipient && !showRejectForm && !showSuggestForm && (
                <div>
                  <p className="text-xs font-bold text-meel-slate-muted font-mono uppercase tracking-wider mb-2.5">Suas ações como participante:</p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      onClick={() => onAcceptInvite(appointment.id)}
                      className="flex-1 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-black py-3 px-4 rounded-xl shadow-lg meel-glow-green/10 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4 text-meel-bg-dark" />
                      Confirmar Presença
                    </button>
                    <button
                      onClick={() => setShowSuggestForm(true)}
                      className="flex-1 bg-amber-400 hover:bg-amber-300 text-meel-bg-dark text-xs font-black py-3 px-4 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <History className="w-4 h-4 text-meel-bg-dark" />
                      Sugerir Alteração
                    </button>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-xs font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <XCircle className="w-4 h-4 text-rose-400" />
                      Recusar Convite
                    </button>
                  </div>
                </div>
              )}

              {/* Reject invitation form with justification */}
              {showRejectForm && (
                <form onSubmit={handleRejectSubmit} className="bg-meel-bg-dark p-5 border border-rose-500/20 rounded-2xl space-y-4 animate-fade-in">
                  <div>
                    <label className="block text-[10px] font-bold font-mono uppercase text-rose-400 tracking-wider mb-2">Justificativa da Recusa *</label>
                    <input
                      type="text"
                      required
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      placeholder="Por que você não poderá comparecer? Ex: Conflito de agenda externa."
                      className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-rose-500 transition"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectForm(false)}
                      className="flex-1 bg-slate-800 text-slate-300 text-xs py-2.5 rounded-xl border border-slate-700 transition"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-rose-650 hover:bg-rose-600 text-white text-xs font-bold py-2.5 rounded-xl transition"
                    >
                      Confirmar Recusa
                    </button>
                  </div>
                </form>
              )}

              {/* Suggestion Form */}
              {showSuggestForm && (
                <form onSubmit={handleSuggestSubmit} className="bg-meel-bg-dark p-5 border border-amber-500/20 rounded-2xl space-y-4 animate-fade-in text-xs">
                  <h5 className="font-bold text-amber-400 font-mono uppercase tracking-widest text-xs">Propor Novo Horário</h5>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-400 font-mono mb-1.5 text-[10px]">Nova Data *</label>
                      <input
                        type="date"
                        required
                        value={sugData}
                        onChange={(e) => setSugData(e.target.value)}
                        className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-mono mb-1.5 text-[10px]">Início *</label>
                      <input
                        type="time"
                        required
                        value={sugHoraInicio}
                        onChange={(e) => setSugHoraInicio(e.target.value)}
                        className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-mono mb-1.5 text-[10px]">Término *</label>
                      <input
                        type="time"
                        required
                        value={sugHoraFim}
                        onChange={(e) => setSugHoraFim(e.target.value)}
                        className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-mono mb-1.5 text-[10px]">Observação / Contraproposta *</label>
                    <input
                      type="text"
                      required
                      value={sugObs}
                      onChange={(e) => setSugObs(e.target.value)}
                      placeholder="Explique o motivo do ajuste sugerido..."
                      className="w-full bg-meel-bg-card border border-slate-800 rounded-xl p-3 text-xs text-white"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSuggestForm(false)}
                      className="flex-1 bg-slate-800 text-slate-300 text-xs py-2.5 rounded-xl border border-slate-700 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-amber-400 hover:bg-amber-300 text-meel-bg-dark text-xs font-bold py-2.5 rounded-xl transition"
                    >
                      Enviar Sugestão
                    </button>
                  </div>
                </form>
              )}

              {/* Creator actions on pending suggestions */}
              {activeProposal && isCreator && (
                <div className="p-4 bg-amber-550/10 border border-amber-500/20 rounded-2xl space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-bold text-white text-xs">Aprovar nova sugestão de horário?</h5>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-sans mt-0.5">
                        {activeProposal.proposto_por_nome} propôs alterar para: <strong className="text-white">{activeProposal.nova_data.split('-').reverse().join('/')} às {activeProposal.nova_hora_inicio} - {activeProposal.nova_hora_fim}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onRespondToProposal(appointment.id, activeProposal.id, 'recusar')}
                      className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold py-2.5 rounded-xl border border-rose-500/25 transition cursor-pointer"
                    >
                      Recusar original
                    </button>
                    <button
                      onClick={() => onRespondToProposal(appointment.id, activeProposal.id, 'aceitar')}
                      className="flex-1 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark text-xs font-extrabold py-2.5 rounded-xl transition cursor-pointer"
                    >
                      Aceitar proposta
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Attendance Tracker */}
        <div className="w-full md:w-64 border-t md:border-t-0 md:border-l border-slate-800/60 pt-5 md:pt-0 md:pl-5 space-y-5 flex flex-col justify-between relative z-10">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-2.5">
              <h4 className="text-[10px] font-bold font-mono uppercase tracking-widest text-slate-400">Participantes ({appointment.destinatarios.length})</h4>
              <button onClick={onClose} className="hidden md:block text-meel-slate-muted hover:text-white transition p-1 rounded-full hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            {appointment.destinatarios.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic">Sem destinatários adicionais.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-0.5">
                {appointment.destinatarios.map(dest => {
                  const matchedUser = allUsers.find(u => u.id === dest.usuario_id);
                  const userWithFoto = matchedUser || { 
                    id: dest.usuario_id, 
                    nome: dest.usuario_nome, 
                    email: '', 
                    cargo: '', 
                    status: 'ativo' as const, 
                    papel: 'padrao' as const, 
                    agendas_permitidas: [], 
                    pode_notificar_grupos: [], 
                    pode_agendar_terceiros: false 
                  };

                  return (
                    <div key={dest.usuario_id} className="p-3 bg-meel-bg-dark/80 rounded-2xl border border-slate-850 space-y-2">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar user={userWithFoto} size="xs" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate font-classic">{dest.usuario_nome}</p>
                          </div>
                        </div>
                        {getIndividualStatusIcon(dest.status_individual)}
                      </div>

                      {/* Contact details */}
                      {matchedUser && (
                        <div className="text-[10px] font-mono border-y border-slate-800/30 py-1.5 text-slate-400 space-y-1">
                          <p className="truncate" title={matchedUser.email}>
                            ✉️ <a href={`mailto:${matchedUser.email}`} className="hover:underline hover:text-meel-green">{matchedUser.email}</a>
                          </p>
                          {matchedUser.telefone && (
                            <p className="truncate" title={matchedUser.telefone}>
                              📞 <a href={`tel:${matchedUser.telefone}`} className="hover:underline hover:text-meel-green">{matchedUser.telefone}</a>
                            </p>
                          )}
                        </div>
                      )}

                    {/* Visto em indicator */}
                    <div className="text-[9px] flex items-center justify-between font-mono border-t border-slate-800/30 pt-2">
                      <span className="text-slate-500">Leitura:</span>
                      {dest.lido ? (
                        <span className="text-meel-green font-semibold" title={`Lido em: ${dest.data_leitura ? new Date(dest.data_leitura).toLocaleString('pt-BR') : ''}`}>
                          Lido {dest.data_leitura && `${new Date(dest.data_leitura).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}`}
                        </span>
                      ) : (
                        <span className="text-slate-650 font-semibold">Não lido</span>
                      )}
                    </div>

                    {/* Recusal justification */}
                    {dest.status_individual === 'recusado' && dest.justificativa && (
                      <div className="p-2 bg-rose-500/5 text-rose-300 text-[10px] rounded-lg border border-rose-500/10 italic">
                        "{dest.justificativa}"
                      </div>
                    )}
                  </div>
                );
                })}
              </div>
            )}
          </div>

          {/* Cancellation & Deletion options for owner / admin */}
          {(isCreator || isAdmin) && (
            <div className="pt-4 border-t border-slate-800/60 space-y-3">
              {appointment.status !== 'cancelado' && (
                <div>
                  {showCancelConfirm ? (
                    <div className="space-y-3 bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl text-xs animate-fade-in">
                      <p className="text-amber-300 font-bold font-classic">Cancelar reunião?</p>
                      <p className="text-slate-300 text-[10px] leading-normal">Os participantes serão notificados do cancelamento desta pauta.</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCancelConfirm(false)}
                          className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold py-1.5 rounded-lg border border-slate-700 transition"
                        >
                          Manter
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelAppointment(appointment.id)}
                          className="flex-1 bg-amber-500 text-slate-950 font-black py-1.5 rounded-lg transition"
                        >
                          Sim, Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setShowCancelConfirm(true);
                        setShowDeleteConfirm(false);
                      }}
                      className="w-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/25 text-[11px] font-bold py-2.5 rounded-xl transition cursor-pointer"
                    >
                      Cancelar Reunião
                    </button>
                  )}
                </div>
              )}

              <div>
                {showDeleteConfirm ? (
                  <div className="space-y-3 bg-rose-500/15 border border-rose-500/30 p-4 rounded-2xl text-xs animate-fade-in">
                    <p className="text-rose-300 font-bold font-classic">Apagar compromisso?</p>
                    <p className="text-slate-300 text-[10px] leading-normal">Esta ação apagará permanentemente esta reunião de todos os logs.</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold py-1.5 rounded-lg border border-slate-700 transition"
                      >
                        Voltar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAppointment(appointment.id);
                          onClose();
                        }}
                        className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-1.5 rounded-lg transition"
                      >
                        Apagar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(true);
                      setShowCancelConfirm(false);
                    }}
                    className="w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-[11px] font-bold py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Excluir de Vez
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
