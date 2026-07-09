import React, { useState, useEffect } from 'react';
import { Usuario, VisibilityType, PriorityType, Feriado, Sector, CompromissoDestinatario } from '../types';
import { 
  X, MapPin, Link2, Users, Eye, EyeOff, Lock, Globe,
  AlertTriangle, Check, Info, Calendar as CalendarIcon, Clock,
  Mail, Phone
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';

interface MeetingFormModalProps {
  selectedDate: string;
  allUsers: Usuario[];
  holidays: Feriado[];
  sectors: Sector[];
  currentUser: Usuario;
  onClose: () => void;
  onSubmit: (data: {
    titulo: string;
    descricao: string;
    data: string;
    hora_inicio: string;
    hora_fim: string;
    local: string;
    visibilidade: VisibilityType;
    prioridade: PriorityType;
    setor?: string;
    invitedUserIds: string[];
    email_contato?: string;
    telefone_contato?: string;
  }) => void;
}

export default function MeetingFormModal({
  selectedDate,
  allUsers,
  holidays,
  sectors,
  currentUser,
  onClose,
  onSubmit
}: MeetingFormModalProps) {
  // Input fields
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState(selectedDate);
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFim, setHoraFim] = useState('10:00');
  const [local, setLocal] = useState('');
  const [emailContato, setEmailContato] = useState('');
  const [telefoneContato, setTelefoneContato] = useState('');
  const [visibilidade, setVisibilidade] = useState<VisibilityType>('publico');
  const [prioridade, setPrioridade] = useState<PriorityType>('media');
  const [setor, setSetor] = useState<string>('');
  
  // Invited users
  const [invitedUserIds, setInvitedUserIds] = useState<string[]>([]);
  
  // Custom Warnings
  const [dateHoliday, setDateHoliday] = useState<Feriado | null>(null);
  const [ignoreHolidayBlock, setIgnoreHolidayBlock] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Active users who can be invited
  const inviteableUsers = allUsers.filter(u => u.id !== currentUser.id && u.status === 'ativo');

  useEffect(() => {
    // Detect Holiday
    const [year, month, day] = data.split('-');
    const foundHoliday = holidays.find(h => {
      if (h.recorrente) {
        const [_, hM, hD] = h.data.split('-');
        return hM === month && hD === day;
      }
      return h.data === data;
    });
    setDateHoliday(foundHoliday || null);
  }, [data, holidays]);

  const formatBrazilianPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  };

  const handleToggleUser = (userId: string) => {
    if (invitedUserIds.includes(userId)) {
      setInvitedUserIds(invitedUserIds.filter(id => id !== userId));
    } else {
      setInvitedUserIds([...invitedUserIds, userId]);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Field Validations
    if (!titulo.trim()) {
      setErrorMsg('Título é obrigatório.');
      return;
    }
    if (!data) {
      setErrorMsg('Data é obrigatória.');
      return;
    }
    if (!horaInicio || !horaFim) {
      setErrorMsg('Horários de início e fim são obrigatórios.');
      return;
    }
    if (horaInicio >= horaFim) {
      setErrorMsg('Horário de início deve ser menor que o horário de término.');
      return;
    }

    // Holiday Block Check
    if (dateHoliday && !ignoreHolidayBlock) {
      setErrorMsg(`A data selecionada é feriado: ${dateHoliday.nome}. Marque a caixa de confirmação abaixo para forçar o agendamento neste dia.`);
      return;
    }

    // Permission checks
    if (!currentUser.pode_agendar_terceiros && invitedUserIds.length > 0 && visibilidade === 'direcionado') {
      // If not allowed to book for third parties, check if the action invites someone unauthorized
      const authorizedAttendees = currentUser.agendas_permitidas;
      const invitesUnauthorized = invitedUserIds.some(id => !authorizedAttendees.includes(id));
      if (invitesUnauthorized) {
        setErrorMsg('Você não tem permissão concedida pelo Administrador para agendar compromissos para esses destinatários.');
        return;
      }
    }

    onSubmit({
      titulo,
      descricao,
      data,
      hora_inicio: horaInicio,
      hora_fim: horaFim,
      local,
      visibilidade,
      prioridade,
      setor: visibilidade === 'equipe' ? setor : undefined,
      invitedUserIds,
      email_contato: emailContato.trim() || undefined,
      telefone_contato: telefoneContato.trim() || undefined
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="meeting-form-modal">
      <div className="bg-meel-bg-card border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-slate-100 shadow-2xl p-8 font-sans relative">
        {/* Ambient background decor */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-meel-green/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800/60 pb-4 mb-6 relative z-10">
          <div className="flex items-center gap-2.5">
            <CalendarIcon className="w-5 h-5 text-meel-green" />
            <h3 className="text-2xl font-bold font-classic text-white">Criar Novo Compromisso</h3>
          </div>
          <button onClick={onClose} className="text-meel-slate-muted hover:text-white p-1 rounded-full hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleFormSubmit} className="space-y-6 relative z-10">
          {errorMsg && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-2xl text-xs flex items-start gap-2.5 animate-shake">
              <AlertTriangle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Assunto / Título do Compromisso *</label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Kickoff do Projeto Aurora"
              className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl p-4 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Descrição Detalhada *</label>
            <textarea
              required
              rows={3}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva a pauta da reunião ou informações cruciais..."
              className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl p-4 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
            />
          </div>

          {/* Date, Start and End Time Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Data *</label>
              <input
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl p-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Hora de Início *</label>
              <input
                type="time"
                required
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl p-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Hora de Fim *</label>
              <input
                type="time"
                required
                value={horaFim}
                onChange={(e) => setHoraFim(e.target.value)}
                className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl p-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
              />
            </div>
          </div>

          {/* Location / Link */}
          <div>
            <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Local do Encontro ou Link de Chamada</label>
            <div className="relative">
              <MapPin className="absolute left-4.5 top-4 w-4 h-4 text-meel-slate-muted" />
              <input
                type="text"
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                placeholder="Ex: Sala de Reunião 02 ou Google Meet Link"
                className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl py-4 pl-12 pr-4 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
              />
            </div>
          </div>

          {/* E-mail e Telefone de Contato */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">E-mail de Contato</label>
              <div className="relative">
                <Mail className="absolute left-4.5 top-4 w-4 h-4 text-meel-slate-muted" />
                <input
                  type="email"
                  value={emailContato}
                  onChange={(e) => setEmailContato(e.target.value)}
                  placeholder="Ex: contato@empresa.com"
                  className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl py-4 pl-12 pr-4 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Telefone de Contato (Brasil)</label>
              <div className="relative">
                <Phone className="absolute left-4.5 top-4 w-4 h-4 text-meel-slate-muted" />
                <input
                  type="tel"
                  value={telefoneContato}
                  onChange={(e) => setTelefoneContato(formatBrazilianPhone(e.target.value))}
                  placeholder="Ex: (11) 98765-4321"
                  maxLength={15}
                  className="w-full bg-meel-bg-dark border border-slate-850 focus:border-meel-green rounded-2xl py-4 pl-12 pr-4 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-meel-green transition-all"
                />
              </div>
            </div>
          </div>

          {/* CHIP SELECTORS: Visibilidade */}
          <div>
            <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2.5">Quem poderá visualizar? (Visibilidade) *</label>
            <div className="flex flex-wrap gap-2.5">
              {[
                { type: 'publico', label: 'Público / Geral', desc: 'Qualquer usuário liberado', icon: <Globe className="w-4 h-4 shrink-0" /> },
                { type: 'equipe', label: 'Setor / Equipe', desc: 'Membros de um setor', icon: <Users className="w-4 h-4 shrink-0" /> },
                { type: 'direcionado', label: 'Direcionado', desc: 'Apenas convidados', icon: <Eye className="w-4 h-4 shrink-0" /> },
                { type: 'privado', label: 'Privado', desc: 'Apenas você e o Administrador', icon: <Lock className="w-4 h-4 shrink-0" /> }
              ].map(chip => (
                <button
                  key={chip.type}
                  type="button"
                  onClick={() => {
                    setVisibilidade(chip.type as VisibilityType);
                    // Reset fields based on toggle
                    if (chip.type !== 'equipe') setSetor('');
                    if (chip.type === 'privado') setInvitedUserIds([]);
                  }}
                  className={`flex-1 text-left p-4 rounded-2xl border text-xs transition duration-200 cursor-pointer ${
                    visibilidade === chip.type
                      ? 'bg-meel-green border-meel-green text-meel-bg-dark shadow-lg meel-glow-green/10'
                      : 'bg-meel-bg-dark border-slate-850 text-meel-slate-muted hover:bg-slate-800/20 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    {chip.icon}
                    <span>{chip.label}</span>
                  </div>
                  <p className={`text-[10px] leading-tight ${visibilidade === chip.type ? 'text-meel-bg-dark/85 font-semibold' : 'text-slate-500'}`}>{chip.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Setor Selection if Visibilidade is 'equipe' */}
          {visibilidade === 'equipe' && (
            <div className="bg-meel-bg-dark p-5 border border-slate-850 rounded-2xl animate-fade-in">
              <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2">Escolha o Setor Destinatário *</label>
              <select
                required
                value={setor}
                onChange={(e) => setSetor(e.target.value)}
                className="w-full bg-meel-bg-card border border-slate-800 focus:border-meel-green rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-meel-green cursor-pointer"
              >
                <option value="">-- Selecione o Setor --</option>
                {sectors.map(sec => (
                  <option key={sec.id} value={sec.nome}>{sec.nome}</option>
                ))}
              </select>
            </div>
          )}

          {/* Invited Users list */}
          {visibilidade === 'direcionado' && (
            <div className="bg-meel-bg-dark p-5 border border-slate-850 rounded-2xl animate-fade-in space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted">Selecionar Participantes / Destinatários *</label>
                <span className="text-[10px] text-meel-green font-mono font-bold">{invitedUserIds.length} selecionados</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {inviteableUsers.map(user => {
                  const isInvited = invitedUserIds.includes(user.id);
                  const canSchedule = currentUser.pode_agendar_terceiros || currentUser.agendas_permitidas.includes(user.id);

                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleToggleUser(user.id)}
                      className={`p-3 rounded-xl border text-xs text-left flex items-center justify-between transition cursor-pointer ${
                        isInvited
                          ? 'bg-meel-green/10 border-meel-green/35 text-meel-green'
                          : 'bg-meel-bg-card border-slate-800 text-meel-slate-muted hover:bg-slate-800/40 hover:text-white'
                      } ${!canSchedule ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar user={user} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{user.nome}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 truncate">{user.cargo}</div>
                          <div className="text-[9px] text-meel-slate-muted font-mono truncate">{user.email}{user.telefone ? ` • ${user.telefone}` : ''}</div>
                        </div>
                      </div>
                      <div className={`w-4.5 h-4.5 rounded-lg flex items-center justify-center border transition ${
                        isInvited ? 'bg-meel-green border-meel-green text-meel-bg-dark' : 'border-slate-800 bg-meel-bg-dark'
                      }`}>
                        {isInvited && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
              {!currentUser.pode_agendar_terceiros && (
                <div className="text-[10px] text-amber-500 font-mono flex items-center gap-1.5 pt-1">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>Você está limitado a agendar apenas para agendas autorizadas pelo Administrador.</span>
                </div>
              )}
            </div>
          )}

          {/* Priority choices */}
          <div>
            <label className="block text-[10px] font-bold font-mono uppercase tracking-wider text-meel-slate-muted mb-2.5">Nível de Prioridade *</label>
            <div className="flex gap-2.5">
              {[
                { value: 'baixa', label: 'Baixa', color: 'border-teal-500/35 text-teal-300 bg-teal-500/5' },
                { value: 'media', label: 'Média', color: 'border-meel-green/30 text-meel-green bg-meel-green/5' },
                { value: 'alta', label: 'Alta', color: 'border-amber-500/35 text-amber-300 bg-amber-500/5' },
                { value: 'urgente', label: 'Urgente', color: 'border-rose-500/35 text-rose-300 bg-rose-500/5' }
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPrioridade(opt.value as any)}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl border transition-all duration-150 cursor-pointer ${
                    prioridade === opt.value
                      ? `${opt.color} ring-1 ring-white/10 scale-[1.01]`
                      : 'bg-meel-bg-dark border-slate-850 text-meel-slate-muted hover:bg-slate-800/20 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Holiday warning custom block */}
          {dateHoliday && (
            <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-rose-400 text-xs font-bold font-mono">
                <AlertTriangle className="w-4.5 h-4.5 shrink-0 animate-bounce" />
                <span>AVISO: Bloqueio de Feriado Ativo</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                A data <strong className="text-white">{data.split('-').reverse().join('/')}</strong> está cadastrada como o feriado: <strong className="text-white">{dateHoliday.nome}</strong> ({dateHoliday.tipo.toUpperCase()}).
              </p>
              <div className="flex items-center gap-2.5 pt-1.5">
                <input
                  type="checkbox"
                  id="ignore-holiday"
                  checked={ignoreHolidayBlock}
                  onChange={(e) => setIgnoreHolidayBlock(e.target.checked)}
                  className="rounded border-rose-500/40 bg-meel-bg-dark text-rose-500 focus:ring-0 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="ignore-holiday" className="text-[11px] text-rose-300 cursor-pointer font-semibold font-sans select-none">
                  Ignorar bloqueio e forçar o agendamento corporativo
                </label>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex gap-3 pt-6 border-t border-slate-800/60">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold py-3.5 rounded-xl border border-slate-700 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 bg-meel-green hover:bg-meel-green-light active:scale-[0.98] text-meel-bg-dark text-xs font-extrabold py-3.5 rounded-xl transition shadow-lg meel-glow-green hover:shadow-xl"
            >
              Confirmar Agendamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
