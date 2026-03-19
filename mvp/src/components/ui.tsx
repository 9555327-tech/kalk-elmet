import { ReactNode } from 'react';
import { cn } from '../lib/utils';

export function SectionCard({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('card-glow rounded-[28px] border border-white/10 bg-white/6 backdrop-blur-xl', className)}>{children}</section>;
}

export function Pill({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.25em] text-cyan-200/80', className)}>{children}</span>;
}
