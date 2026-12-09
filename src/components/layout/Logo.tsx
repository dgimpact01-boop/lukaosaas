import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  collapsed?: boolean;
  theme?: "dark" | "light";
  subtitle?: string;
}

export function Logo({ className, collapsed = false, theme = "dark", subtitle }: LogoProps) {
  const isDark = theme === "dark";

  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      {/* Symbole officiel LUKAO : Noir anthracite (#1A1D21) & Flèche Rouge (#E53935) sur fond Blanc */}
      <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] shadow-sm shrink-0 overflow-hidden group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon-192.png"
          alt="Logo Lukao"
          className="w-full h-full object-contain p-0.5 transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {!collapsed && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "font-display font-extrabold tracking-tight text-xl leading-none",
                isDark ? "text-white" : "text-[#1A1D21]"
              )}
            >
              LUKAO
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#E53935] shrink-0" />
          </div>
          <span
            className={cn(
              "text-[10px] tracking-wider uppercase font-semibold mt-0.5",
              isDark ? "text-[#B0B7C0]" : "text-[#646C77]"
            )}
          >
            {subtitle || "E-COMMERCE · SÉNÉGAL"}
          </span>
        </div>
      )}
    </div>
  );
}
