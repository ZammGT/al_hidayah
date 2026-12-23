import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-emerald-deep text-white hover:bg-emerald-main active:bg-emerald-deep/90 shadow-sm border border-transparent',
  secondary:
    'bg-emerald-soft text-emerald-deep hover:bg-emerald-100 border border-emerald-200/80',
  outline:
    'bg-white text-slate-dark border border-border-subtle hover:bg-ivory hover:border-slate-300',
  ghost: 'bg-transparent text-slate-dark hover:bg-slate-100/80 border border-transparent',
  danger: 'bg-status-danger text-white hover:bg-rose-800 border border-transparent shadow-sm',
  gold: 'bg-gold-accent text-white hover:bg-amber-800 border border-transparent shadow-sm',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2.5',
  icon: 'h-9 w-9 rounded-xl p-0',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-main/40',
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

type BadgeTone = 'emerald' | 'gold' | 'info' | 'danger' | 'neutral';

const badgeTones: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-soft text-status-success border-emerald-200',
  gold: 'bg-gold-light text-status-warning border-amber-200',
  info: 'bg-sky-50 text-status-info border-sky-200',
  danger: 'bg-rose-50 text-status-danger border-rose-200',
  neutral: 'bg-slate-100 text-slate-muted border-slate-200',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border-subtle bg-surface shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-slate-dark placeholder:text-slate-400 transition-colors focus:border-emerald-main focus:outline-none focus:ring-2 focus:ring-emerald-main/20 disabled:bg-slate-50 disabled:text-slate-muted',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-slate-dark transition-colors focus:border-emerald-main focus:outline-none focus:ring-2 focus:ring-emerald-main/20 disabled:bg-slate-50 disabled:text-slate-muted',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-border-subtle bg-white px-3.5 py-2.5 text-sm text-slate-dark placeholder:text-slate-400 transition-colors focus:border-emerald-main focus:outline-none focus:ring-2 focus:ring-emerald-main/20 disabled:bg-slate-50 disabled:text-slate-muted',
        className
      )}
      {...props}
    />
  );
}

export function FieldLabel({
  children,
  htmlFor,
  required,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-slate-dark">
      {children}
      {required && <span className="ml-0.5 text-status-danger">*</span>}
    </label>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-dark sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'emerald',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: 'emerald' | 'gold' | 'info' | 'danger';
}) {
  const iconBg = {
    emerald: 'bg-emerald-soft text-emerald-deep',
    gold: 'bg-gold-light text-gold-accent',
    info: 'bg-sky-50 text-status-info',
    danger: 'bg-rose-50 text-status-danger',
  }[tone];

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-muted">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-dark">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-muted">{sublabel}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconBg)}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function Alert({
  tone = 'info',
  children,
  className,
}: {
  tone?: 'emerald' | 'gold' | 'info' | 'danger';
  children: React.ReactNode;
  className?: string;
}) {
  const cls = {
    emerald: 'bg-emerald-soft border-emerald-200 text-emerald-deep',
    gold: 'bg-gold-light/70 border-amber-200 text-amber-900',
    info: 'bg-sky-50 border-sky-200 text-sky-900',
    danger: 'bg-rose-50 border-rose-200 text-rose-900',
  }[tone];
  return (
    <div className={cn('rounded-xl border px-3.5 py-2.5 text-sm', cls, className)}>
      {children}
    </div>
  );
}

export function LoadingSpinner({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-slate-muted">
      <Loader2 className="h-5 w-5 animate-spin text-emerald-main" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep">
        {icon}
      </div>
      <h3 className="text-sm font-bold text-slate-dark">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-slate-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
