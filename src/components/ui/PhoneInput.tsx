"use client";

import React from "react";

export interface CountryPhoneRule {
  code: string;
  label: string;
  dialCode: string;
  minDigits: number;
  maxDigits: number;
  allowedLengths?: number[];
  placeholder: string;
}

export const COUNTRY_PHONE_RULES: CountryPhoneRule[] = [
  {
    code: "SN",
    label: "Sénégal",
    dialCode: "+221",
    minDigits: 9,
    maxDigits: 9,
    placeholder: "77 123 45 67",
  },
  {
    code: "GN",
    label: "Guinée",
    dialCode: "+224",
    minDigits: 9,
    maxDigits: 9,
    placeholder: "620 12 34 56",
  },
  {
    code: "ML",
    label: "Mali",
    dialCode: "+223",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "70 12 34 56",
  },
  {
    code: "CI",
    label: "Côte d'Ivoire",
    dialCode: "+225",
    minDigits: 10,
    maxDigits: 10,
    placeholder: "07 12 34 56 78",
  },
  {
    code: "BF",
    label: "Burkina Faso",
    dialCode: "+226",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "70 12 34 56",
  },
  {
    code: "BJ",
    label: "Bénin",
    dialCode: "+229",
    minDigits: 8,
    maxDigits: 10,
    allowedLengths: [8, 10],
    placeholder: "01 97 12 34 56",
  },
  {
    code: "TG",
    label: "Togo",
    dialCode: "+228",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "90 12 34 56",
  },
  {
    code: "MR",
    label: "Mauritanie",
    dialCode: "+222",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "22 12 34 56",
  },
  {
    code: "GM",
    label: "Gambie",
    dialCode: "+220",
    minDigits: 7,
    maxDigits: 7,
    placeholder: "301 2345",
  },
  {
    code: "OTHER",
    label: "Autre pays",
    dialCode: "+",
    minDigits: 7,
    maxDigits: 12,
    placeholder: "Numéro local (7 à 12 chiffres)",
  },
];

export function getCountryRule(countryCode: string): CountryPhoneRule {
  return (
    COUNTRY_PHONE_RULES.find((c) => c.code === countryCode) ||
    COUNTRY_PHONE_RULES[0]
  );
}

export function validatePhoneNumber(
  countryCode: string,
  rawLocalValue: string
): { valid: boolean; error?: string; formattedFull: string; digits: string } {
  const rule = getCountryRule(countryCode);
  const digits = rawLocalValue.replace(/\D/g, "");
  const full =
    rule.code === "OTHER"
      ? `+${digits}`
      : `${rule.dialCode} ${digits}`.trim();

  if (rule.allowedLengths && rule.allowedLengths.length > 0) {
    if (!rule.allowedLengths.includes(digits.length)) {
      return {
        valid: false,
        error: `Le numéro pour le ${rule.label} (${rule.dialCode}) doit contenir ${rule.allowedLengths.join(
          " ou "
        )} chiffres.`,
        formattedFull: full,
        digits,
      };
    }
    return { valid: true, formattedFull: full, digits };
  }

  if (rule.minDigits === rule.maxDigits) {
    if (digits.length !== rule.minDigits) {
      return {
        valid: false,
        error: `Le numéro pour ${
          rule.code === "SN" || rule.code === "ML" || rule.code === "BF" || rule.code === "TG" || rule.code === "BJ"
            ? `le ${rule.label}`
            : rule.label
        } (${rule.dialCode}) doit contenir exactement ${rule.minDigits} chiffres.`,
        formattedFull: full,
        digits,
      };
    }
    return { valid: true, formattedFull: full, digits };
  }

  if (digits.length < rule.minDigits || digits.length > rule.maxDigits) {
    return {
      valid: false,
      error: `Le numéro pour ${rule.label} doit contenir entre ${rule.minDigits} et ${rule.maxDigits} chiffres.`,
      formattedFull: full,
      digits,
    };
  }

  return { valid: true, formattedFull: full, digits };
}

interface PhoneInputProps {
  countryCode: string;
  onCountryChange: (nextCode: string) => void;
  localNumber: string;
  onLocalNumberChange: (nextLocal: string) => void;
  required?: boolean;
  label?: string;
  error?: string | null;
}

export function PhoneInput({
  countryCode,
  onCountryChange,
  localNumber,
  onLocalNumberChange,
  required = true,
  label,
  error,
}: PhoneInputProps) {
  const rule = getCountryRule(countryCode);
  const currentDigits = localNumber.replace(/\D/g, "");

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, rule.maxDigits);
    onLocalNumberChange(onlyDigits);
  };

  const handleSelectCountry = (nextCode: string) => {
    const nextRule = getCountryRule(nextCode);
    onCountryChange(nextCode);
    const trimmed = currentDigits.slice(0, nextRule.maxDigits);
    onLocalNumberChange(trimmed);
  };

  return (
    <div className="space-y-1 min-w-0 max-w-full">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-nuit block">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          <span className="text-[10px] font-bold text-nuit-400 tabular-nums">
            {currentDigits.length}/{rule.maxDigits} chiffres
          </span>
        </div>
      )}

      <div className="flex items-stretch gap-1.5 min-w-0 max-w-full">
        <select
          value={countryCode}
          onChange={(e) => handleSelectCountry(e.target.value)}
          aria-label="Indicatif pays"
          className="w-[126px] sm:w-[140px] shrink-0 px-2 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-base font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe truncate"
        >
          {COUNTRY_PHONE_RULES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code === "OTHER" ? "Autre (+)" : `${c.dialCode} ${c.label}`}
            </option>
          ))}
        </select>

        <input
          type="tel"
          inputMode="numeric"
          required={required}
          value={currentDigits}
          onChange={handleInputChange}
          maxLength={rule.maxDigits}
          placeholder={rule.placeholder}
          className="flex-1 min-w-0 w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-base font-semibold text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe tabular-nums"
        />
      </div>

      {error && (
        <p className="text-[11px] font-semibold text-red-600 leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}
