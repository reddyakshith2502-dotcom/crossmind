import React from 'react';
import { ChevronDown } from 'lucide-react';
import { COLOR_VARIANTS, type ColorVariant } from '../theme';

interface ByotoneHeroProps {
  variant: ColorVariant;
  memoryCount: number;
  servicesCount: number;
  edgesCount: number;
  onPrimaryAction: () => void;
  onSecondaryAction: () => void;
  onCompareAction: () => void;
  onScrollToWorkspace: () => void;
}

export const ByotoneHero: React.FC<ByotoneHeroProps> = ({
  variant,
  memoryCount,
  servicesCount,
  edgesCount,
  onPrimaryAction,
  onSecondaryAction,
  onCompareAction,
  onScrollToWorkspace,
}) => {
  const palette = COLOR_VARIANTS[variant];

  return (
    <section className="relative mx-auto flex min-h-[calc(100vh-124px)] max-w-[1320px] flex-col justify-between px-4 pb-6 pt-4 sm:px-8">
      {/* Floating Bracketed Telemetry Nodes around the 3D Particle Ring */}
      <div className="pointer-events-none relative mx-auto flex w-full max-w-[1140px] flex-1 flex-col justify-center py-6">
        {/* Top Row Floating Tags */}
        <div className="mb-3 flex items-center justify-between px-2 sm:px-8">
          <div className="bracket-tag">
            <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: 'var(--accent-1)' }} />
            <span>HINDSIGHT</span>
          </div>
          <div className="bracket-tag">
            <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: 'var(--accent-1)' }} />
            <span>{memoryCount} MEMORIES</span>
          </div>
        </div>

        {/* Mid-Upper Floating Tag */}
        <div className="mb-2 flex justify-center">
          <div className="bracket-tag">
            <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: 'var(--accent-1)' }} />
            <span>{servicesCount} APPS · {edgesCount} LINKS</span>
          </div>
        </div>

        {/* Staggered Byotone-Style Oversized Slab-Serif Typography */}
        <div className="relative z-10 select-none">
          <div className="font-slab hero-slab-text text-[clamp(3.1rem,8.4vw,6.8rem)] font-medium leading-[0.9] tracking-[-0.02em] uppercase">
            <div className="text-left">YOUR</div>
            <div className="mt-1 text-right pr-2 sm:pr-10">TEAM</div>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <span>MEMORY</span>
              <span>IS</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
              <span>OVERLOADED</span>
            </div>
          </div>

          {/* Lower Floating Tags */}
          <div className="mt-2 flex items-center justify-between px-4 sm:px-16">
            <div className="bracket-tag">
              <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: 'var(--accent-1)' }} />
              <span>PR GATE</span>
            </div>
            <div className="bracket-tag">
              <span className="h-1.5 w-1.5 rounded-[1px]" style={{ background: 'var(--accent-1)' }} />
              <span>100% SOURCED</span>
            </div>
          </div>
        </div>

        {/* Centered Editorial Description + Dashed Dual CTA Pill */}
        <div className="relative z-20 mx-auto mt-6 max-w-xl text-center">
          <p className="text-sm font-medium leading-relaxed text-main sm:text-[15.5px]">
            CROSSMIND creates persistent organizational memory designed to turn scattered code, decisions, and outages into clear answers and safe changes.
          </p>

          <div className="mt-6 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-dashed border-white/25 p-1.5 backdrop-blur-sm">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="accent-primary-pill rounded-full px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition hover:brightness-105 active:scale-[0.98]"
              >
                Ask Memory
              </button>
              <button
                type="button"
                onClick={onSecondaryAction}
                className="surface-solid rounded-full px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-main transition hover:border-white/35 active:scale-[0.98]"
              >
                Impact Map 3D
              </button>
              <button
                type="button"
                onClick={onCompareAction}
                className="surface-solid rounded-full px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-main transition hover:border-white/35 active:scale-[0.98]"
              >
                Compare Replay
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Frequency / Telemetry Bar (exact Byotone footer rhythm) */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 pt-3">
        <div className="hidden w-48 sm:block" />

        <button
          type="button"
          onClick={onScrollToWorkspace}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-muted transition hover:text-main"
          title="Enter Interactive Workspace"
        >
          <ChevronDown className="h-4 w-4 animate-bounce" />
          <span className="hidden md:inline">Explore Workspace</span>
        </button>

        <div className="flex items-center gap-3 font-mono text-[11px] tracking-widest text-muted">
          <span>{palette.code}</span>
          <div className="hidden items-center gap-1 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full border border-white/30" />
            <span className="h-px w-6 bg-white/20" />
            <span
              className="h-2.5 w-2 rounded-full border"
              style={{ borderColor: 'var(--accent-1)' }}
            />
            <span className="h-px w-6 bg-white/20" />
            <span className="h-1.5 w-1.5 rounded-full border border-white/30" />
          </div>
          <button
            type="button"
            onClick={onScrollToWorkspace}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-main transition hover:border-white/45"
            title="Jump to Workspace"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M3 13c2.5-6 4.5-6 6.5 0s4 6 6 0 3.5-6 5.5 0" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
};
