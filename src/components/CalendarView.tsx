import React, { useState, useMemo } from 'react';
import { Compromisso, Feriado, Usuario, VisibilityType, PriorityType } from '../types';
import { GoogleCalendarEvent } from '../lib/googleCalendar';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
  Globe, Users, Eye, EyeOff, Lock, Sparkles, Filter, CheckCircle2,
  CalendarDays, CalendarRange, Clock, AlertTriangle
} from 'lucide-react';

interface CalendarViewProps {
  appointments: Compromisso[];
  holidays: Feriado[];
  googleEvents: GoogleCalendarEvent[];
  currentUser: Usuario;
  onSelectDate: (date: string) => void;
  onSelectAppointment: (appointment: Compromisso) => void;
  googleSyncActive: boolean;
  onTriggerGoogleSync: () => void;
}

const getHolidayTypeLabel = (tipo: string) => {
  if (tipo === 'nacional') return 'Nacional';
  if (tipo === 'estadual') return 'Estadual';
  return 'Corporativo';
};

export default function CalendarView({
  appointments,
  holidays,
  googleEvents,
  currentUser,
  onSelectDate,
  onSelectAppointment,
  googleSyncActive,
  onTriggerGoogleSync
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  
  // Pivot date for navigation
  const [currentPivotDate, setCurrentPivotDate] = useState<Date>(() => {
    // Default to July 1, 2026, which is around the current time in ADDITIONAL_METADATA (2026-07-01)
    return new Date(2026, 6, 1);
  });

  // FILTERS STATE
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all');
  const [showGoogleEvents, setShowGoogleEvents] = useState<boolean>(true);

  // Sector list from appointments
  const sectors = useMemo(() => {
    const list = new Set<string>();
    appointments.forEach(app => {
      if (app.setor) list.add(app.setor);
    });
    return Array.from(list);
  }, [appointments]);

  // Format Helper
  const formatDateString = (date: Date): string => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Check if a date is Saturday or Sunday
  const isWeekend = (dateString: string): boolean => {
    const day = new Date(dateString + 'T00:00:00').getDay();
    return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
  };

  // Check if date has holiday
  const getHolidayForDate = (dateString: string): Feriado | undefined => {
    const [year, month, day] = dateString.split('-');
    return holidays.find(h => {
      if (h.recorrente) {
        // Match MM-DD
        const [_, hM, hD] = h.data.split('-');
        return hM === month && hD === day;
      } else {
        // Match full date
        return h.data === dateString;
      }
    });
  };

  // Visibilidade Filter on Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter(app => {
      const isCreator = app.criado_por === currentUser.id;
      const isRecipient = app.destinatarios.some(d => d.usuario_id === currentUser.id);
      
      let isVisible = false;
      if (currentUser.papel === 'administrador') {
        isVisible = true; // Audit mode
      } else if (app.visibilidade === 'publico') {
        isVisible = true; // Visible to everyone
      } else if (app.visibilidade === 'privado') {
        isVisible = isCreator; // Only creator
      } else if (app.visibilidade === 'direcionado') {
        isVisible = isCreator || isRecipient; // Creator or explicitly invited
      } else if (app.visibilidade === 'equipe') {
        const sharesGroup = currentUser.pode_notificar_grupos.includes(app.setor || '');
        isVisible = isCreator || isRecipient || sharesGroup;
      }

      if (!isVisible) return false;

      // 2. Extra Category/Interactive Filters
      if (sectorFilter !== 'all' && app.setor !== sectorFilter) return false;
      if (priorityFilter !== 'all' && app.prioridade !== priorityFilter) return false;
      if (visibilityFilter !== 'all' && app.visibilidade !== visibilityFilter) return false;

      return true;
    });
  }, [appointments, currentUser, sectorFilter, priorityFilter, visibilityFilter]);

  // MONTH NAVIGATION GENERATORS
  const monthData = useMemo(() => {
    const year = currentPivotDate.getFullYear();
    const month = currentPivotDate.getMonth();
    
    // First day of current month
    const firstDayInstance = new Date(year, month, 1);
    const firstDayOfWeek = firstDayInstance.getDay();
    
    // Last day of current month
    const lastDayInstance = new Date(year, month + 1, 0);
    const totalMonthDays = lastDayInstance.getDate();

    // Previous month last days to pad start
    const prevMonthLastInstance = new Date(year, month, 0);
    const prevMonthDays = prevMonthLastInstance.getDate();

    const cells: { dateString: string; dayLabel: number; isCurrentMonth: boolean }[] = [];

    // Pad starting days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const pYear = month === 0 ? year - 1 : year;
      const pMonth = month === 0 ? 11 : month - 1;
      const pDay = prevMonthDays - i;
      const dateString = `${pYear}-${String(pMonth + 1).padStart(2, '0')}-${String(pDay).padStart(2, '0')}`;
      cells.push({ dateString, dayLabel: pDay, isCurrentMonth: false });
    }

    // Add current month days
    for (let d = 1; d <= totalMonthDays; d++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateString, dayLabel: d, isCurrentMonth: true });
    }

    // Pad ending days from next month to make complete weeks (multiples of 7, up to 42 cells)
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nYear = month === 11 ? year + 1 : year;
      const nMonth = month === 11 ? 0 : month + 1;
      const dateString = `${nYear}-${String(nMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateString, dayLabel: d, isCurrentMonth: false });
    }

    return cells;
  }, [currentPivotDate]);

  // WEEK NAVIGATION GENERATORS
  const weekDays = useMemo(() => {
    const pivot = new Date(currentPivotDate);
    const dayOfWeek = pivot.getDay();
    // Go back to Sunday
    pivot.setDate(pivot.getDate() - dayOfWeek);
    
    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      days.push(new Date(pivot));
      pivot.setDate(pivot.getDate() + 1);
    }
    return days;
  }, [currentPivotDate]);

  const handleNavigate = (direction: 'prev' | 'next') => {
    const delta = direction === 'prev' ? -1 : 1;
    const nextDate = new Date(currentPivotDate);
    
    if (viewMode === 'month') {
      nextDate.setMonth(nextDate.getMonth() + delta);
    } else if (viewMode === 'week') {
      nextDate.setDate(nextDate.getDate() + delta * 7);
    } else {
      nextDate.setDate(nextDate.getDate() + delta);
    }
    setCurrentPivotDate(nextDate);
  };

  const handleToday = () => {
    setCurrentPivotDate(new Date(2026, 6, 1)); // Back to July 1, 2026 (our baseline)
  };

  const getVisibilityIcon = (type: VisibilityType) => {
    switch (type) {
      case 'privado': return <Lock className="w-3 h-3 text-red-400 inline" />;
      case 'direcionado': return <EyeOff className="w-3 h-3 text-amber-400 inline" />;
      case 'equipe': return <Users className="w-3 h-3 text-emerald-400 inline" />;
      case 'publico': return <Globe className="w-3 h-3 text-teal-400 inline" />;
    }
  };

  const getPriorityColor = (priority: PriorityType) => {
    switch (priority) {
      case 'urgente': return 'bg-rose-500';
      case 'alta': return 'bg-amber-500';
      case 'media': return 'bg-meel-green';
      case 'baixa': return 'bg-teal-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmado': return 'border-meel-green/30 bg-meel-green/5 text-meel-green';
      case 'negociacao': return 'border-amber-500/35 bg-amber-500/5 text-amber-300';
      case 'recusado': return 'border-rose-500/30 bg-rose-500/5 text-rose-300';
      case 'cancelado': return 'border-slate-800 bg-slate-900/40 text-slate-500 line-through';
      default: return 'border-slate-800 bg-slate-900/20 text-slate-300';
    }
  };

  const monthLabel = currentPivotDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-meel-bg-card border border-slate-800/80 rounded-3xl p-6 sm:p-8 font-sans text-slate-100 shadow-2xl relative overflow-hidden" id="calendar-view-container">
      {/* Decorative Blur Ambient */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-meel-green/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

      {/* HEADER: Nav, Mode selection, Filters */}
      <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between border-b border-slate-800/60 pb-6 relative z-10">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-3xl font-bold font-classic text-white capitalize tracking-tight flex items-center gap-3">
              <CalendarIcon className="w-7 h-7 text-meel-green" />
              {monthLabel}
            </h2>
            <button
              onClick={handleToday}
              className="px-3.5 py-1.5 bg-meel-bg-dark hover:bg-slate-800 text-xs font-bold rounded-xl text-meel-green border border-slate-850 transition duration-150"
            >
              Hoje (Jul 2026)
            </button>
          </div>
          <p className="text-xs text-meel-slate-muted font-mono mt-2 tracking-wide uppercase">
            Finais de semana destacados • Feriados cadastrados impedem agendamentos automáticos
          </p>
        </div>

        {/* View Mode & Google Sync Button */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Sync Button */}
          <button
            onClick={onTriggerGoogleSync}
            className={`flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-xs font-bold border transition-all duration-200 cursor-pointer ${
              googleSyncActive
                ? 'bg-meel-green/10 text-meel-green border-meel-green/30 shadow-md meel-glow-green/10'
                : 'bg-meel-bg-dark hover:bg-slate-800 text-slate-300 border-slate-850'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-meel-green" />
            {googleSyncActive ? 'Sincronizado com Google' : 'Sincronizar Google Calendar'}
          </button>

          {/* Mode switch */}
          <div className="flex bg-meel-bg-dark p-1 border border-slate-850 rounded-xl">
            <button
              onClick={() => setViewMode('month')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition duration-200 ${
                viewMode === 'month' ? 'bg-meel-green text-meel-bg-dark shadow-md font-extrabold' : 'text-meel-slate-muted hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Mês
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition duration-200 ${
                viewMode === 'week' ? 'bg-meel-green text-meel-bg-dark shadow-md font-extrabold' : 'text-meel-slate-muted hover:text-white'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              Semana
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition duration-200 ${
                viewMode === 'day' ? 'bg-meel-green text-meel-bg-dark shadow-md font-extrabold' : 'text-meel-slate-muted hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Dia
            </button>
          </div>

          {/* Navigation keys */}
          <div className="flex bg-meel-bg-dark border border-slate-850 rounded-xl p-0.5">
            <button onClick={() => handleNavigate('prev')} className="p-2 text-meel-slate-muted hover:text-white transition">
              <ChevronLeft className="w-4.5 h-4.5" />
            </button>
            <button onClick={() => handleNavigate('next')} className="p-2 text-meel-slate-muted hover:text-white transition">
              <ChevronRight className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="flex flex-wrap items-center gap-3 py-4 border-b border-slate-800/60 text-xs relative z-10">
        <div className="flex items-center gap-1 text-meel-slate-muted font-mono font-bold uppercase tracking-widest text-[9px]">
          <Filter className="w-3.5 h-3.5 text-meel-green" />
          Filtros:
        </div>

        {/* Sector filter */}
        <select
          value={sectorFilter}
          onChange={(e) => setSectorFilter(e.target.value)}
          className="bg-meel-bg-dark border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-meel-green cursor-pointer"
        >
          <option value="all">Setor: Todos</option>
          {sectors.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Priority Filter */}
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="bg-meel-bg-dark border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-meel-green cursor-pointer"
        >
          <option value="all">Prioridade: Todas</option>
          <option value="urgente">Urgente</option>
          <option value="alta">Alta</option>
          <option value="media">Média</option>
          <option value="baixa">Baixa</option>
        </select>

        {/* Visibilidade Filter */}
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          className="bg-meel-bg-dark border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-meel-green cursor-pointer"
        >
          <option value="all">Visibilidade: Todas</option>
          <option value="publico">Público / Geral</option>
          <option value="equipe">Setor / Equipe</option>
          <option value="direcionado">Direcionado</option>
          <option value="privado">Privado</option>
        </select>

        {/* Toggle Google events */}
        {googleSyncActive && (
          <label className="flex items-center gap-2 text-xs text-meel-slate-muted cursor-pointer ml-auto font-semibold">
            <input
              type="checkbox"
              checked={showGoogleEvents}
              onChange={(e) => setShowGoogleEvents(e.target.checked)}
              className="rounded-md bg-meel-bg-dark border-slate-850 text-meel-green focus:ring-0 cursor-pointer"
            />
            Ver Google Calendar
          </label>
        )}
      </div>

      {/* RENDER ACTIVE CALENDAR GRID */}
      <div className="mt-6 relative z-10">
        
        {/* MONTH VIEW */}
        {viewMode === 'month' && (
          <div className="grid grid-cols-7 gap-1.5" id="month-grid">
            {/* Week Headers */}
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, idx) => (
              <div 
                key={day} 
                className={`p-3 text-center text-xs font-bold font-mono uppercase tracking-wider ${
                  idx === 0 || idx === 6 ? 'text-amber-400' : 'text-meel-slate-muted'
                }`}
              >
                {day}
              </div>
            ))}

            {/* Day Cells */}
            {monthData.map(({ dateString, dayLabel, isCurrentMonth }) => {
              const weekend = isWeekend(dateString);
              const holiday = getHolidayForDate(dateString);
              
              const dayApps = filteredAppointments.filter(app => app.data === dateString);
              const dayGoogleEvents = showGoogleEvents && googleSyncActive
                ? googleEvents.filter(ev => {
                    const startD = ev.start.dateTime ? ev.start.dateTime.slice(0, 10) : ev.start.date;
                    return startD === dateString;
                  })
                : [];

              return (
                <div
                  key={dateString}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('.app-card')) return;
                    onSelectDate(dateString);
                  }}
                  className={`min-h-[120px] p-2.5 rounded-2xl border flex flex-col justify-between transition cursor-pointer relative group ${
                    isCurrentMonth 
                      ? 'bg-meel-bg-dark/80 border-slate-850 hover:border-meel-green/30 hover:bg-meel-bg-dark' 
                      : 'bg-meel-bg-dark/20 border-slate-900 text-slate-700'
                  } ${
                    weekend ? 'border-dashed border-slate-800 bg-meel-bg-dark/40' : ''
                  }`}
                >
                  {/* Top indicator of day cell */}
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold font-mono px-2 py-1 rounded-lg ${
                      weekend 
                        ? 'text-amber-400/80 bg-amber-500/5' 
                        : isCurrentMonth 
                        ? 'text-white' 
                        : 'text-slate-600'
                    }`}>
                      {dayLabel}
                    </span>

                    {holiday && (
                      <span 
                        title={`${holiday.nome} (${holiday.tipo.toUpperCase()})`}
                        className="text-[8px] px-2 py-0.5 rounded-lg font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      >
                        Feriado
                      </span>
                    )}
                  </div>

                  {/* Appointments list */}
                  <div className="space-y-1.5 mt-2 flex-1 max-h-[90px] overflow-y-auto scrollbar-thin pr-0.5">
                    {dayApps.map(app => (
                      <div
                        key={app.id}
                        onClick={() => onSelectAppointment(app)}
                        className={`app-card p-2 text-[10px] rounded-xl border text-left font-sans transition-all duration-150 hover:scale-[1.02] shadow-md flex flex-col gap-1 ${getStatusColor(app.status)}`}
                      >
                        <div className="font-bold line-clamp-1 flex items-center justify-between gap-1">
                          <span className="truncate">{app.titulo}</span>
                          <span className={`w-2 h-2 rounded-full ${getPriorityColor(app.prioridade)} shrink-0`} />
                        </div>
                        <div className="flex items-center justify-between text-[8px] opacity-80 font-mono">
                          <span>{app.hora_inicio} - {app.hora_fim}</span>
                          <span className="flex items-center gap-0.5">
                            {getVisibilityIcon(app.visibilidade)}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Google events */}
                    {dayGoogleEvents.map(gev => (
                      <div
                        key={gev.id}
                        className="p-1.5 bg-sky-950/20 border border-sky-500/20 text-sky-300 rounded-xl text-[9px] truncate hover:bg-sky-950/40 font-medium"
                        title={`[Google Calendar] ${gev.summary}`}
                      >
                        <span className="font-bold mr-1 text-[8px] text-sky-400">G</span>
                        {gev.summary}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* WEEK VIEW - LARGER NUMBERS & CLASSIC FONTS */}
        {viewMode === 'week' && (
          <div className="grid grid-cols-7 gap-2" id="week-grid">
            {weekDays.map((dayDate, idx) => {
              const dStr = formatDateString(dayDate);
              const dayLabel = dayDate.getDate();
              const weekend = idx === 0 || idx === 6;
              const holiday = getHolidayForDate(dStr);
              
              const dayApps = filteredAppointments.filter(app => app.data === dStr);
              const dayGoogleEvents = showGoogleEvents && googleSyncActive
                ? googleEvents.filter(ev => {
                    const startD = ev.start.dateTime ? ev.start.dateTime.slice(0, 10) : ev.start.date;
                    return startD === dStr;
                  })
                : [];

              return (
                <div key={dStr} className="min-h-[400px] p-4.5 rounded-3xl bg-meel-bg-dark/80 border border-slate-850 flex flex-col justify-between">
                  {/* Day Header with Large Classical displays */}
                  <div className="border-b border-slate-800/60 pb-3 mb-4">
                    <p className={`text-xs font-bold font-mono uppercase tracking-widest text-center ${weekend ? 'text-amber-400' : 'text-meel-slate-muted'}`}>
                      {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][idx]}
                    </p>
                    <p className="text-4xl font-bold font-classic text-white text-center mt-1 tracking-tight">{dayLabel}</p>
                    
                    {holiday && (
                      <p className="text-[8px] mt-2 text-center bg-rose-500/10 text-rose-400 border border-rose-500/20 py-1 px-1 rounded-lg font-mono truncate" title={holiday.nome}>
                        {holiday.nome}
                      </p>
                    )}
                  </div>

                  {/* Day Content */}
                  <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px] pr-0.5">
                    {dayApps.length === 0 && dayGoogleEvents.length === 0 ? (
                      <div 
                        onClick={() => onSelectDate(dStr)}
                        className="h-full min-h-[160px] flex items-center justify-center border border-dashed border-slate-800 hover:border-meel-green/20 hover:text-meel-green rounded-2xl p-4 text-[10px] text-slate-500 text-center cursor-pointer font-mono transition"
                      >
                        + Agendar
                      </div>
                    ) : (
                      <>
                        {dayApps.map(app => (
                          <div
                            key={app.id}
                            onClick={() => onSelectAppointment(app)}
                            className={`p-3 rounded-xl border text-left cursor-pointer transition hover:scale-[1.01] flex flex-col gap-1.5 shadow-md ${getStatusColor(app.status)}`}
                          >
                            <div className="font-bold text-xs truncate flex items-center justify-between gap-1 font-classic text-white">
                              <span>{app.titulo}</span>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${getPriorityColor(app.prioridade)}`} />
                            </div>
                            <p className="text-[10px] text-meel-slate-muted font-mono flex items-center justify-between">
                              <span>{app.hora_inicio} - {app.hora_fim}</span>
                              <span>{app.setor && `@${app.setor}`}</span>
                            </p>
                            <div className="flex items-center gap-1.5 mt-1.5 border-t border-slate-800/10 pt-1.5 text-[9px] text-slate-400">
                              {getVisibilityIcon(app.visibilidade)}
                              <span className="capitalize">{app.visibilidade}</span>
                            </div>
                          </div>
                        ))}

                        {dayGoogleEvents.map(gev => (
                          <div
                            key={gev.id}
                            className="p-3 bg-sky-950/20 border border-sky-500/20 rounded-xl text-[10px] text-sky-300 shadow-sm"
                          >
                            <span className="font-bold text-sky-400 block text-[9px] mb-1">Google Calendar</span>
                            <div className="truncate font-semibold text-white">{gev.summary}</div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* DAY VIEW - CLEAN LARGE DISPLAY */}
        {viewMode === 'day' && (
          <div className="space-y-4" id="day-grid">
            {(() => {
              const dStr = formatDateString(currentPivotDate);
              const holiday = getHolidayForDate(dStr);
              const weekend = isWeekend(dStr);
              
              const dayApps = filteredAppointments.filter(app => app.data === dStr);
              const dayGoogleEvents = showGoogleEvents && googleSyncActive
                ? googleEvents.filter(ev => {
                    const startD = ev.start.dateTime ? ev.start.dateTime.slice(0, 10) : ev.start.date;
                    return startD === dStr;
                  })
                : [];

              return (
                <div className="p-6 bg-meel-bg-dark/80 border border-slate-850 rounded-3xl">
                  {/* Day Info Header */}
                  <div className="flex flex-wrap items-center justify-between border-b border-slate-800/60 pb-4 mb-6 gap-4">
                    <div>
                      <h4 className="text-3xl font-bold text-white font-classic tracking-tight capitalize">
                        {currentPivotDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                      </h4>
                      {weekend && <p className="text-xs text-amber-400 font-mono mt-1">Fim de Semana</p>}
                    </div>

                    {holiday && (
                      <span className="bg-rose-500/10 text-rose-400 border border-rose-500/25 px-4 py-2 rounded-xl text-xs font-bold font-mono">
                        Feriado: {holiday.nome} ({getHolidayTypeLabel(holiday.tipo)})
                      </span>
                    )}
                  </div>

                  {/* Combined schedules list */}
                  <div className="space-y-3">
                    {dayApps.length === 0 && dayGoogleEvents.length === 0 ? (
                      <div className="text-center py-16 text-meel-slate-muted font-mono">
                        <p>Nenhum compromisso marcado para este dia.</p>
                        <button
                          onClick={() => onSelectDate(dStr)}
                          className="mt-6 px-5 py-3 bg-meel-green hover:bg-meel-green-light text-meel-bg-dark rounded-xl text-xs font-bold shadow-lg meel-glow-green"
                        >
                          Criar Novo Compromisso
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Corporate list */}
                        <div className="space-y-4">
                          <h5 className="text-xs font-mono font-bold uppercase tracking-widest text-meel-green">Agenda Corporativa ({dayApps.length})</h5>
                          {dayApps.map(app => (
                            <div
                              key={app.id}
                              onClick={() => onSelectAppointment(app)}
                              className={`p-5 rounded-2xl border cursor-pointer hover:border-slate-700 hover:scale-[1.01] transition flex flex-col gap-2.5 shadow-md ${getStatusColor(app.status)}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h6 className="font-bold text-base text-white font-classic leading-tight">{app.titulo}</h6>
                                <span className={`w-2.5 h-2.5 rounded-full mt-1.5 ${getPriorityColor(app.prioridade)}`} title={`Prioridade: ${app.prioridade}`} />
                              </div>
                              <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 font-sans">{app.descricao}</p>
                              <div className="flex items-center justify-between text-xs text-meel-slate-muted font-mono mt-3 border-t border-slate-800/10 pt-3">
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-meel-green" />
                                  <span>{app.hora_inicio} - {app.hora_fim}</span>
                                </div>
                                <span className="capitalize">{app.visibilidade} • {app.setor || 'Geral'}</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Google list */}
                        <div className="space-y-4">
                          <h5 className="text-xs font-mono font-bold uppercase tracking-widest text-sky-400">Google Calendar ({dayGoogleEvents.length})</h5>
                          {dayGoogleEvents.map(gev => (
                            <div
                              key={gev.id}
                              className="p-5 bg-sky-950/10 border border-sky-500/15 rounded-2xl text-sky-300 flex flex-col gap-2.5 shadow-md"
                            >
                              <div className="font-bold text-base text-white font-classic leading-tight">{gev.summary}</div>
                              {gev.description && <p className="text-xs text-slate-400 line-clamp-2">{gev.description}</p>}
                              <div className="text-xs text-sky-400/80 font-mono mt-auto flex items-center gap-1.5 pt-3 border-t border-sky-500/5">
                                <Clock className="w-4 h-4" />
                                <span>{gev.start.dateTime ? new Date(gev.start.dateTime).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : 'Dia Inteiro'}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      </div>
    </div>
  );
}
