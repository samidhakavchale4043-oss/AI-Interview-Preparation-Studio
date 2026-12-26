import { Menu, Plus } from "lucide-react";
import type { WorkspaceTab } from "../types.ts";

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNewSet: () => void;
  onToggleMobileSidebar: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: "studio", label: "Study Studio" },
  { id: "saved", label: "Saved Sets" },
  { id: "digest", label: "Email Digest" },
];

export function TopNav({
  activeTab,
  onSelectTab,
  onNewSet,
  onToggleMobileSidebar,
}: TopNavProps) {
  return (
    <header className="no-print sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#060A13]/95 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label="Open topic generator"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-300 transition-colors hover:border-slate-700 hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("studio")}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 rounded-md"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="8" fill="#1D4ED8" />
              <path
                d="M9 8.5H15.25C17.8734 8.5 20 10.5147 20 13C20 15.4853 17.8734 17.5 15.25 17.5H12.25V20.5H9V8.5Z"
                fill="#FFFFFF"
              />
              <rect x="12.25" y="11.5" width="3.5" height="3" rx="0.8" fill="#1D4ED8" />
              <circle cx="19" cy="20" r="1.75" fill="#93C5FD" />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
              PrepDesk
            </span>
          </button>
        </div>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 h-full shrink-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex h-full items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-blue-500"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewSet}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Set</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav strip below header inside mobile screens */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-slate-800/80 bg-[#060A13] px-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative py-2.5 px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive ? "text-blue-400" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-blue-500"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
