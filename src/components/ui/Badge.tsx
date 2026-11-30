import React from "react";
import { cn } from "@/lib/utils";
import { PaymentStatus } from "@/types";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info" | "neutral" | "wave" | "orange";
  className?: string;
  dot?: boolean;
}

export function Badge({ children, variant = "default", className, dot }: BadgeProps) {
  // Palette stricte : Blanc pur #FFFFFF de base, bordures très légères, touches menthe #3DDC97
  const variantStyles = {
    default: "bg-white text-nuit border border-[#E2E8F0] shadow-sm",
    success: "bg-menthe-50 text-menthe-700 border border-menthe/30 font-semibold",
    warning: "bg-white text-nuit border border-[#E2E8F0] shadow-sm font-medium",
    danger: "bg-white text-alerte-texte border border-[#FECACA] shadow-sm font-medium",
    info: "bg-white text-[#0369A1] border border-[#BAE6FD] shadow-sm font-medium",
    neutral: "bg-white text-nuit-600 border border-[#E2E8F0] shadow-sm font-medium",
    wave: "bg-white text-[#0284C7] border border-[#BAE6FD] shadow-sm font-medium",
    orange: "bg-white text-[#C2410C] border border-[#FED7AA] shadow-sm font-medium",
  };

  const dotStyles = {
    default: "bg-nuit-400",
    success: "bg-menthe",
    warning: "bg-attente",
    danger: "bg-alerte",
    info: "bg-[#0284C7]",
    neutral: "bg-nuit-400",
    wave: "bg-[#1DA1F2]",
    orange: "bg-[#FF7900]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors",
        variantStyles[variant],
        className
      )}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotStyles[variant])} />}
      {children}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  switch (status) {
    case "paye_wave":
      return (
        <Badge variant="wave" dot>
          Payé (Wave)
        </Badge>
      );
    case "paye_orange":
      return (
        <Badge variant="orange" dot>
          Payé (Orange)
        </Badge>
      );
    case "cash_livraison":
      return (
        <Badge variant="neutral" dot>
          Cash livraison
        </Badge>
      );
    case "en_attente":
    default:
      return (
        <Badge variant="warning" dot>
          En attente
        </Badge>
      );
  }
}

export function DeliveryBadge({ status }: { status: string }) {
  switch (status) {
    case "Livré":
    case "Livrée":
      return (
        <Badge variant="success" dot>
          Livrée
        </Badge>
      );
    case "En cours":
    case "En route":
      return (
        <Badge variant="info" dot>
          En route
        </Badge>
      );
    case "Confirmée":
    case "En préparation":
      return (
        <Badge variant="info" dot>
          Confirmée
        </Badge>
      );
    case "Non expédié":
    case "Nouvelle":
      return (
        <Badge variant="neutral" dot>
          Nouvelle
        </Badge>
      );
    case "Reporté":
      return (
        <Badge variant="warning" dot>
          Reporté
        </Badge>
      );
    case "Annulé":
    case "Annulée":
      return (
        <Badge variant="danger" dot>
          Annulée
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}
