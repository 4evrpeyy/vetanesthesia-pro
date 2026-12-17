"use client";

import React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

interface CollapsibleSectionProps {
  title: string;
  icon?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  summaryBadges?: React.ReactNode;
  children: React.ReactNode;
  darkMode?: boolean;
  className?: string;
}

export function CollapsibleSection({
  title,
  icon,
  isOpen,
  onToggle,
  summaryBadges,
  children,
  darkMode = false,
  className = "",
}: CollapsibleSectionProps) {
  return (
    <section
      className={`rounded-xl border transition-colors ${
        darkMode
          ? "border-slate-700 bg-slate-900/90 text-slate-100"
          : "border-slate-200 bg-white text-slate-900 shadow-xs"
      } ${className}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left transition-colors touch-manipulation ${
          darkMode
            ? "hover:bg-slate-800/80 active:bg-slate-800"
            : "hover:bg-slate-50 active:bg-slate-100"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={darkMode ? "text-slate-400" : "text-slate-500"}
            aria-hidden="true"
          >
            {isOpen ? (
              <ChevronDown className="h-5 w-5" />
            ) : (
              <ChevronRight className="h-5 w-5" />
            )}
          </span>
          {icon && <span className="shrink-0">{icon}</span>}
          <h2 className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {summaryBadges}
        </div>
      </button>

      {isOpen && (
        <div
          className={`border-t px-4 py-3.5 ${
            darkMode ? "border-slate-800" : "border-slate-100"
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
}
