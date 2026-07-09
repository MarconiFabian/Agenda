import React from "react";

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
}

export function Logo({ className = "", iconOnly = false, size = "md" }: LogoProps) {
  // Sizing definitions
  const iconSizes = {
    sm: "w-8 h-8",
    md: "w-12 h-12",
    lg: "w-16 h-16",
    xl: "w-24 h-24",
  };

  const textSizes = {
    sm: {
      title: "text-xs tracking-wider",
      subtitle: "text-[7px]",
    },
    md: {
      title: "text-sm sm:text-base tracking-widest",
      subtitle: "text-[9px]",
    },
    lg: {
      title: "text-xl sm:text-2xl tracking-widest",
      subtitle: "text-[11px]",
    },
    xl: {
      title: "text-4xl md:text-5xl tracking-wide",
      subtitle: "text-xs sm:text-sm",
    },
  };

  return (
    <div className={`flex items-center gap-2 select-none ${className}`} id="brand-logo-component">
      {/* Brand Typography */}
      {!iconOnly && (
        <div className="flex flex-col" id="logo-text-block">
          <div className="flex flex-col -space-y-0.5">
            <span className={`font-black text-white font-display uppercase leading-none ${textSizes[size].title}`}>
              RAPHAELA
            </span>
            <span className={`font-black text-white font-display uppercase leading-none ${textSizes[size].title}`}>
              MORAES
            </span>
          </div>
          <span className={`text-meel-slate-muted font-classic italic tracking-wider border-t border-slate-800/40 pt-1 mt-1 leading-none ${textSizes[size].subtitle}`}>
            Advogada / Ativista da causa Animal
          </span>
        </div>
      )}
    </div>
  );
}
