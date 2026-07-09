import React from 'react';
import { Notificacao } from '../types';
import { Bell, BellOff, X, Check, Calendar, MessageSquare, ShieldAlert, UserPlus } from 'lucide-react';

interface NotificationCenterProps {
  notifications: Notificacao[];
  onMarkAsRead: (notificationId: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export default function NotificationCenter({
  notifications,
  onMarkAsRead,
  onClearAll,
  onClose
}: NotificationCenterProps) {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'negociacao':
        return <MessageSquare className="w-4 h-4 text-amber-400" />;
      case 'criacao':
        return <Calendar className="w-4 h-4 text-meel-green" />;
      case 'cadastro':
        return <UserPlus className="w-4 h-4 text-meel-green" />;
      case 'permissao':
        return <ShieldAlert className="w-4 h-4 text-rose-450" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.lida).length;

  return (
    <div className="absolute right-0 md:right-auto md:left-0 bottom-full mb-2 bg-meel-bg-card border border-slate-850 rounded-2xl w-80 sm:w-96 max-w-[calc(100vw-2.5rem)] shadow-2xl z-50 font-sans text-slate-100 animate-fade-in" id="notification-center-dropdown">
      <div className="flex items-center justify-between p-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-meel-green" />
          <h3 className="text-sm font-bold text-white font-classic">Notificações</h3>
          {unreadCount > 0 && (
            <span className="bg-meel-green text-meel-bg-dark text-[10px] px-2 py-0.5 rounded-full font-extrabold font-mono">
              {unreadCount} novas
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={onClearAll}
              className="text-[10px] text-slate-400 hover:text-meel-green font-mono font-bold transition cursor-pointer"
            >
              Limpar todas
            </button>
          )}
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-850">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4">
            <BellOff className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">Nenhum alerta pendente.</p>
            <p className="text-[10px] text-slate-600 mt-1 font-mono">Tudo limpo por aqui!</p>
          </div>
        ) : (
          notifications
            .sort((a, b) => b.data_envio.localeCompare(a.data_envio))
            .map(notif => (
              <div 
                key={notif.id} 
                className={`p-4 flex gap-3 transition ${
                  notif.lida ? 'bg-meel-bg-card/30 opacity-70' : 'bg-meel-bg-dark/40 hover:bg-meel-bg-dark/60'
                }`}
              >
                <div className="p-2 bg-meel-bg-dark border border-slate-850 rounded-xl self-start shrink-0">
                  {getNotificationIcon(notif.tipo)}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-slate-200 leading-relaxed font-sans">{notif.mensagem}</p>
                  <p className="text-[9px] text-slate-500 font-mono">
                    {new Date(notif.data_envio).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
                  </p>
                </div>
                {!notif.lida && (
                  <button
                    onClick={() => onMarkAsRead(notif.id)}
                    className="p-1.5 text-slate-500 hover:text-meel-green self-center transition rounded-full hover:bg-slate-800 cursor-pointer"
                    title="Marcar como lida"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
        )}
      </div>
    </div>
  );
}
