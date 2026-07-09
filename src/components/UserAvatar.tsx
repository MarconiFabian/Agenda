import React, { useState } from "react";
import { Usuario } from "../types";

interface UserAvatarProps {
  user: Usuario;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function UserAvatar({ user, size = "md", className = "" }: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Reset image error state when user.foto_url changes so newly uploaded photos render correctly
  React.useEffect(() => {
    setImgError(false);
  }, [user.foto_url]);

  // Keep a periodic 15s timer to re-evaluate active statuses in real-time
  React.useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Define sizing classes
  const sizeClasses = {
    xs: "w-6 h-6 text-[10px]",
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };

  // Sizing of status dots relative to the avatar size
  const indicatorSizeClasses = {
    xs: "w-2 h-2 border",
    sm: "w-2.5 h-2.5 border",
    md: "w-3 h-3 border-2",
    lg: "w-3.5 h-3.5 border-2",
    xl: "w-4 h-4 border-2",
  };

  // Precision alignment values
  const indicatorPositionClasses = {
    xs: "-bottom-0.5 -right-0.5",
    sm: "-bottom-0.5 -right-0.5",
    md: "bottom-0 right-0",
    lg: "bottom-0.5 right-0.5",
    xl: "bottom-1 right-1",
  };

  const initials = user.nome ? user.nome.charAt(0).toUpperCase() : "?";

  // Use a stable, attractive background color based on name hash for unique, consistent fallback colors
  const getBgColor = (name: string) => {
    const colors = [
      "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      "bg-teal-500/10 text-teal-400 border-teal-500/20",
      "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
      "bg-blue-500/10 text-blue-400 border-blue-500/20",
      "bg-amber-500/10 text-amber-400 border-amber-500/20",
      "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      "bg-rose-500/10 text-rose-400 border-rose-500/20",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const bgClass = getBgColor(user.nome || "System");

  // Determine online state (active within last 45 seconds to account for slight network lag)
  const isOnline = user.last_seen
    ? now - new Date(user.last_seen).getTime() < 45000
    : false;

  const renderAvatarContent = () => {
    if (user.foto_url && !imgError) {
      return (
        <div 
          className="rounded-full overflow-hidden border border-slate-700/50 shadow-md w-full h-full"
          id={`avatar-inner-container-${user.id}`}
        >
          <img
            src={user.foto_url}
            alt={user.nome}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
            id={`avatar-img-${user.id}`}
          />
        </div>
      );
    }

    return (
      <div
        className={`rounded-full flex items-center justify-center font-bold font-classic border shadow-inner select-none w-full h-full ${bgClass}`}
        id={`avatar-fallback-${user.id}`}
      >
        {initials}
      </div>
    );
  };

  return (
    <div 
      className={`relative shrink-0 ${sizeClasses[size]} ${className}`}
      id={`avatar-wrapper-${user.id}`}
    >
      {renderAvatarContent()}
      
      {/* Indicador de Status Online / Offline */}
      <span
        id={`status-indicator-${user.id}`}
        className={`absolute rounded-full border-white dark:border-slate-950 transition-colors duration-300 ${
          indicatorSizeClasses[size]
        } ${indicatorPositionClasses[size]} ${
          isOnline
            ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"
            : "bg-slate-400 dark:bg-slate-600"
        }`}
        title={isOnline ? `${user.nome} está online` : `${user.nome} está offline`}
      />
    </div>
  );
}
