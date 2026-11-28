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
      {/* Pictogramme LUKAO : Forme géométrique dynamique avec accent menthe #3DDC97 */}
      <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-nuit-800 to-nuit border border-nuit-700 shadow-sm shrink-0 overflow-hidden group">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
        >
          {/* Forme 'L' stylisée moderne */}
          <path
            d="M8 8V24C8 26.2091 9.79086 28 12 28H28"
            stroke="#3DDC97"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Accent flèche / livraison express */}
          <path
            d="M17 12L25 20M25 20H18M25 20V13"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "font-display font-extrabold tracking-tight text-xl leading-none",
                isDark ? "text-white" : "text-nuit"
              )}
            >
              LUKAO
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-menthe shrink-0" />
          </div>
          <span
            className={cn(
              "text-[10px] tracking-wider uppercase font-semibold mt-0.5",
              isDark ? "text-nuit-400" : "text-nuit-500"
            )}
          >
            {subtitle || "E-COMMERCE · SÉNÉGAL"}
          </span>
        </div>
      )}
    </div>
  );
}
