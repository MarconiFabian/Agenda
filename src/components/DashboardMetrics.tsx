import React, { useMemo, useState } from 'react';
import { Compromisso, Usuario } from '../types';
import { 
  TrendingUp, CheckCircle, AlertCircle, XCircle, Clock, 
  BarChart3, ShieldAlert, Award, CalendarDays, Zap, Trash
} from 'lucide-react';

interface DashboardMetricsProps {
  appointments: Compromisso[];
  allUsers: Usuario[];
  currentUser: Usuario;
  onDeleteUser?: (userId: string) => void;
}

export default function DashboardMetrics({ appointments, allUsers, currentUser, onDeleteUser }: DashboardMetricsProps) {
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Filters: Active users who have schedules
  const activeEmployees = useMemo(() => {
    return allUsers.filter(u => u.status === 'ativo');
  }, [allUsers]);

  // Overall statistics
  const stats = useMemo(() => {
    const total = appointments.length;
    let confirmed = 0;
    let inNegotiation = 0;
    let rejected = 0;
    let totalInvites = 0;
    let acceptedInvites = 0;
    let rejectedInvites = 0;

    appointments.forEach(app => {
      if (app.status === 'confirmado') confirmed++;
      if (app.status === 'negociacao') inNegotiation++;
      if (app.status === 'recusado') rejected++;

      app.destinatarios.forEach(dest => {
        totalInvites++;
        if (dest.status_individual === 'aceito') acceptedInvites++;
        if (dest.status_individual === 'recusado') rejectedInvites++;
      });
    });

    const globalAcceptance = totalInvites > 0 ? Math.round((acceptedInvites / totalInvites) * 100) : 100;
    const globalRejection = totalInvites > 0 ? Math.round((rejectedInvites / totalInvites) * 100) : 0;

    return {
      total,
      confirmed,
      inNegotiation,
      rejected,
      globalAcceptance,
      globalRejection,
      totalInvites
    };
  }, [appointments]);

  // Acceptance ratios per person
  const employeeRatios = useMemo(() => {
    return activeEmployees.map(emp => {
      let totalAssigned = 0;
      let accepted = 0;
      let rejected = 0;
      let pending = 0;

      appointments.forEach(app => {
        const record = app.destinatarios.find(d => d.usuario_id === emp.id);
        if (record) {
          totalAssigned++;
          if (record.status_individual === 'aceito') accepted++;
          if (record.status_individual === 'recusado') rejected++;
          if (record.status_individual === 'pendente') pending++;
        }
      });

      const acceptRate = totalAssigned > 0 ? Math.round((accepted / totalAssigned) * 100) : 0;
      const rejectRate = totalAssigned > 0 ? Math.round((rejected / totalAssigned) * 100) : 0;

      // Simulated average response time in minutes
      const mockAvgResponseMin = emp.papel === 'administrador' ? 12 : emp.papel === 'gestor' ? 18 : 34;

      return {
        ...emp,
        totalAssigned,
        accepted,
        rejected,
        pending,
        acceptRate,
        rejectRate,
        avgResponseTime: `${mockAvgResponseMin}m`
      };
    });
  }, [appointments, activeEmployees]);

  // Busy-ness / Workload analyzer
  const workloadData = useMemo(() => {
    return activeEmployees.map(emp => {
      // Count total hours or meetings scheduled for this user this week
      const count = appointments.filter(app => {
        const isOrganizer = app.criado_por === emp.id;
        const isParticipant = app.destinatarios.some(d => d.usuario_id === emp.id);
        return (isOrganizer || isParticipant) && app.status !== 'cancelado';
      }).length;

      let statusLabel = 'Equilibrada';
      let textColor = 'text-meel-green';
      let bgColor = 'bg-meel-green/5 border-meel-green/25';

      if (count > 4) {
        statusLabel = 'Sobrecarga (Alerta)';
        textColor = 'text-rose-400';
        bgColor = 'bg-rose-500/10 border-rose-500/20';
      } else if (count <= 1) {
        statusLabel = 'Ociosa / Disponível';
        textColor = 'text-sky-400';
        bgColor = 'bg-sky-500/10 border-sky-500/20';
      }

      return {
        ...emp,
        count,
        statusLabel,
        textColor,
        bgColor
      };
    });
  }, [appointments, activeEmployees]);

  // Scheduling peaks by weekday
  const weekdayPeaks = useMemo(() => {
    const days = [0, 0, 0, 0, 0, 0, 0]; // Sun to Sat
    appointments.forEach(app => {
      const dayIdx = new Date(app.data + 'T00:00:00').getDay();
      days[dayIdx]++;
    });

    const labels = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const max = Math.max(...days, 1);

    return days.map((val, idx) => ({
      label: labels[idx],
      count: val,
      percent: Math.round((val / max) * 100)
    }));
  }, [appointments]);

  return (
    <div className="space-y-8 text-slate-100 font-sans" id="dashboard-metrics-container">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold font-classic text-white flex items-center gap-3">
            <BarChart3 className="w-7 h-7 text-meel-green" />
            Métricas & Produtividade
          </h2>
          <p className="text-xs text-meel-slate-muted font-mono mt-2 uppercase tracking-wide">
            Indicadores corporativos e analytics de agendamentos em tempo real.
          </p>
        </div>
      </div>

      {/* STATS OVERVIEW CARDS - VERY LARGE INFORMATION AND SERIF FONTS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total meetings */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl flex items-center justify-between gap-4 shadow-xl">
          <div>
            <span className="text-[10px] text-meel-slate-muted font-mono font-bold uppercase tracking-widest">Total de Eventos</span>
            <p className="text-5xl font-bold text-white font-classic mt-2 tracking-tight">{stats.total}</p>
          </div>
          <div className="p-4 bg-meel-green/10 rounded-2xl text-meel-green border border-meel-green/20">
            <CalendarDays className="w-6 h-6" />
          </div>
        </div>

        {/* Global Acceptance */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl flex items-center justify-between gap-4 shadow-xl">
          <div>
            <span className="text-[10px] text-meel-slate-muted font-mono font-bold uppercase tracking-widest">Taxa de Aceite</span>
            <p className="text-5xl font-bold text-meel-green font-classic mt-2 tracking-tight">{stats.globalAcceptance}%</p>
          </div>
          <div className="p-4 bg-meel-green/10 rounded-2xl text-meel-green border border-meel-green/20">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        {/* In negotiation */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl flex items-center justify-between gap-4 shadow-xl">
          <div>
            <span className="text-[10px] text-meel-slate-muted font-mono font-bold uppercase tracking-widest">Em Negociação</span>
            <p className="text-5xl font-bold text-amber-400 font-classic mt-2 tracking-tight">{stats.inNegotiation}</p>
          </div>
          <div className="p-4 bg-amber-500/10 rounded-2xl text-amber-400 border border-amber-500/20">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        {/* Global rejection rate */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl flex items-center justify-between gap-4 shadow-xl">
          <div>
            <span className="text-[10px] text-meel-slate-muted font-mono font-bold uppercase tracking-widest">Taxa de Recusa</span>
            <p className="text-5xl font-bold text-rose-400 font-classic mt-2 tracking-tight">{stats.globalRejection}%</p>
          </div>
          <div className="p-4 bg-rose-500/10 rounded-2xl text-rose-400 border border-rose-500/20">
            <XCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PANEL: Accept vs Reject ratio per Person */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl space-y-6 shadow-xl">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white font-classic flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-meel-green" />
              Taxa de Aceite / Recusa & Tempo de Resposta
            </h3>
            <p className="text-[11px] text-meel-slate-muted font-mono mt-1">Mapeamento de engajamento individual nas reuniões corporativas.</p>
          </div>

          <div className="space-y-5 max-h-96 overflow-y-auto pr-1">
            {employeeRatios.map(emp => (
              <div key={emp.id} className="space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-200">
                  <div>
                    <strong className="text-white font-classic text-sm">{emp.nome}</strong>
                    <span className="text-[10px] text-meel-slate-muted font-mono ml-2">({emp.cargo})</span>
                  </div>
                  <span className="text-slate-400 font-mono text-[10px]">Tempo resp: <strong className="text-meel-green">{emp.avgResponseTime}</strong></span>
                </div>

                {/* Progress bar ratio representation */}
                <div className="relative h-3 w-full bg-meel-bg-dark rounded-full overflow-hidden flex">
                  {emp.totalAssigned === 0 ? (
                    <div className="w-full bg-slate-850 text-slate-600 flex items-center justify-center text-[8px] font-mono">Sem convites atribuídos</div>
                  ) : (
                    <>
                      <div className="h-full bg-meel-green shadow-inner" style={{ width: `${emp.acceptRate}%` }} title={`Aceite: ${emp.acceptRate}%`} />
                      <div className="h-full bg-rose-500" style={{ width: `${emp.rejectRate}%` }} title={`Recusa: ${emp.rejectRate}%`} />
                      <div className="h-full bg-slate-800" style={{ width: `${100 - emp.acceptRate - emp.rejectRate}%` }} title={`Pendente: ${100 - emp.acceptRate - emp.rejectRate}%`} />
                    </>
                  )}
                </div>

                {emp.totalAssigned > 0 && (
                  <div className="flex justify-between text-[9px] text-meel-slate-muted font-mono">
                    <span>{emp.accepted} aceito(s)</span>
                    <span>{emp.rejected} recusado(s)</span>
                    <span>{emp.pending} pendente(s)</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* PANEL: Workload & Availability Tracker */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl space-y-6 shadow-xl">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white font-classic flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              Análise de Ociosidade x Sobrecarga de Agenda
            </h3>
            <p className="text-[11px] text-meel-slate-muted font-mono mt-1">Cruza agendas para evitar sobrecarga de colaboradores com excesso de reuniões.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-1">
            {workloadData.map(emp => (
              <div key={emp.id} className={`p-4 border rounded-2xl flex flex-col justify-between gap-3 text-xs ${emp.bgColor}`}>
                <div className="flex justify-between items-start gap-2">
                  <div className="space-y-1">
                    <strong className="text-white font-classic font-bold text-sm leading-tight">{emp.nome}</strong>
                    <p className="text-[10px] text-meel-slate-muted truncate">{emp.cargo}</p>
                  </div>
                  {currentUser.papel === 'administrador' && onDeleteUser && emp.id !== currentUser.id && (
                    <div className="flex items-center gap-1 shrink-0">
                      {confirmDeleteUserId === emp.id ? (
                        <div className="flex items-center gap-1 bg-rose-500/10 border border-rose-500/20 rounded-lg p-1 animate-fade-in">
                          <span className="text-[9px] text-rose-400 font-bold px-1 font-mono uppercase">Apagar?</span>
                          <button
                            onClick={() => {
                              onDeleteUser(emp.id);
                              setConfirmDeleteUserId(null);
                            }}
                            className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[9px] rounded-md transition cursor-pointer"
                          >
                            Sim
                          </button>
                          <button
                            onClick={() => setConfirmDeleteUserId(null)}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] rounded-md transition cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteUserId(emp.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                          title="Excluir Colaborador"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/10 text-[10px] font-mono">
                  <span className="text-slate-400">Total de Compromissos:</span>
                  <span className={`font-bold ${emp.textColor}`}>{emp.count} eventos</span>
                </div>
                <div className="text-[9px] font-mono tracking-wider uppercase font-bold text-slate-300 bg-meel-bg-dark/60 py-2 px-2 rounded-xl border border-slate-850/80 text-center">
                  Status: <span className={emp.textColor}>{emp.statusLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PANEL: Weekday scheduling peak chart */}
        <div className="bg-meel-bg-card border border-slate-800/80 p-6 rounded-3xl space-y-6 lg:col-span-2 shadow-xl">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white font-classic flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" />
              Volume de Agendamentos por Dia da Semana
            </h3>
            <p className="text-[11px] text-meel-slate-muted font-mono mt-1">Identifique picos de ocupação para planejar marcos ou tarefas focadas sem reuniões.</p>
          </div>

          <div className="grid grid-cols-7 gap-3 pt-4 items-end min-h-36">
            {weekdayPeaks.map(peak => (
              <div key={peak.label} className="flex flex-col items-center gap-2 text-center text-xs h-full justify-end">
                <span className="text-xs font-mono font-bold text-meel-green">{peak.count}</span>
                
                {/* Simulated bar chart bar using Meel Brand Color */}
                <div className="w-full bg-meel-bg-dark rounded-xl overflow-hidden h-28 flex items-end">
                  <div 
                    className="w-full bg-meel-green rounded-xl hover:bg-meel-green-light transition duration-150 shadow-md meel-glow-green/10" 
                    style={{ height: `${peak.percent}%` }}
                    title={`Total de eventos: ${peak.count}`}
                  />
                </div>

                <span className="text-[10px] font-mono text-meel-slate-muted truncate max-w-full font-bold uppercase tracking-wider">{peak.label.substring(0, 3)}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
