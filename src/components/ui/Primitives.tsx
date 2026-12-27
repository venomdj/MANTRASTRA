import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type PointerEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CHAYAN_EASE, CHAYAN_RUBBER, NumberOdometer } from './Motion';

export type ButtonVariant = 'primary' | 'editorial' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  onPointerEnter,
  onPointerMove,
  ...rest
}: ButtonProps) {
  const updateRippleOrigin = (e: PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--btn-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--btn-y', `${e.clientY - rect.top}px`);
  };

  const hasDisplayClass = /(?:^|\s)(?:hidden|block|inline-block|flex|inline-flex|grid|inline-grid)(?=\s|$)/.test(className);
  const base =
    `btn-tactile btn-fluid ${hasDisplayClass ? '' : 'inline-flex '}items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none`;

  const sizes: Record<ButtonSize, string> = {
    sm: 'px-3.5 py-1.5 text-xs min-h-9 sm:min-h-8',
    md: 'px-5 py-2 text-sm min-h-11 sm:min-h-10',
    lg: 'px-7 py-3.5 text-sm sm:text-[15px] min-h-12',
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'btn-fluid-primary bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border border-transparent hover:border-[var(--accent-soft)]/50',
    editorial:
      'btn-fluid-editorial bg-[var(--btn-editorial-bg)] text-[var(--btn-editorial-ink)] border border-transparent',
    secondary:
      'btn-fluid-secondary neu-raised-btn bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-control)]',
    ghost:
      'btn-fluid-ghost bg-transparent text-[var(--text-primary)] border border-transparent',
    danger:
      'btn-fluid-danger bg-[var(--danger-bg)] text-[var(--danger)] border border-dashed border-[var(--danger)] hover:border-solid',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onPointerEnter={(e) => {
        updateRippleOrigin(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        updateRippleOrigin(e);
        onPointerMove?.(e);
      }}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {loading ? (
          <span
            className="inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
            aria-hidden="true"
          />
        ) : null}
        {children}
      </span>
    </button>
  );
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

const STATUS_TONE_MAP: Record<string, StatusTone> = {
  Eligible: 'success',
  Verified: 'success',
  Approved: 'success',
  Published: 'success',
  Selected: 'success',
  Completed: 'success',
  Shortlisted: 'accent',
  Assessment: 'accent',
  Interview: 'accent',
  'Recommended for shortlist': 'accent',
  Submitted: 'neutral',
  'Under Review': 'warning',
  'Pending review': 'warning',
  'Pending verification': 'warning',
  'Pending profile information': 'warning',
  'Submitted for review': 'warning',
  'Changes requested': 'warning',
  'Needs changes': 'warning',
  Hold: 'warning',
  Draft: 'neutral',
  'Applications closed': 'neutral',
  'Deadline passed': 'neutral',
  Withdrawn: 'neutral',
  'Not eligible': 'danger',
  Rejected: 'danger',
  'Not recommended': 'danger',
};

export function StatusTag({
  status,
  tone,
  className = '',
}: {
  status: string;
  tone?: StatusTone;
  className?: string;
}) {
  const resolved = tone ?? STATUS_TONE_MAP[status] ?? 'neutral';

  const toneClasses: Record<StatusTone, string> = {
    success: 'bg-[var(--success-bg)] text-[var(--success-ink)] border-[var(--success)]/45',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning)]/45',
    danger: 'bg-[var(--danger-bg)] text-[var(--danger)] border-dashed border-[var(--danger)]',
    accent: 'bg-[var(--bg-selected)] text-[var(--text-primary)] border-[var(--border-control)]',
    neutral: 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)] border-[var(--border-subtle)]',
  };

  const Icon =
    resolved === 'success'
      ? CheckCircle2
      : resolved === 'warning'
        ? Clock
        : resolved === 'danger'
          ? XCircle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${toneClasses[resolved]} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {status}
    </span>
  );
}

interface FieldWrapperProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor: string;
  children: ReactNode;
}

export function Field({ label, hint, error, required, htmlFor, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[var(--ink)]">
        {label}
        {required ? (
          <span className="text-[var(--danger)] ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)] flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--ink-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] px-3.5 py-2.5 text-sm min-h-11 sm:min-h-10 transition-[border-color,background-color] duration-150 focus:border-[var(--focus-ring)] disabled:opacity-60 disabled:cursor-not-allowed';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  soft?: boolean;
}

export function Input({
  label,
  hint,
  error,
  id,
  className = '',
  required,
  leftIcon,
  rightSlot,
  soft = false,
  ...rest
}: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const inputEl = (
    <input
      id={fieldId}
      required={required}
      aria-invalid={Boolean(error)}
      className={`${controlBase} ${soft ? 'form-input-soft' : ''} ${leftIcon ? 'pl-11' : ''} ${rightSlot ? 'pr-20' : ''} ${error ? 'border-[var(--danger)]' : ''} ${className}`}
      {...rest}
    />
  );
  const control =
    leftIcon || rightSlot ? (
      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-[var(--text-muted)] inline-flex items-center"
          >
            {leftIcon}
          </span>
        ) : null}
        {inputEl}
        {rightSlot ? (
          <span className="absolute right-2.5 inline-flex items-center">{rightSlot}</span>
        ) : null}
      </div>
    ) : (
      inputEl
    );
  if (!label) return control;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      {control}
    </Field>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  soft?: boolean;
}

export function Select({
  label,
  hint,
  error,
  id,
  className = '',
  required,
  soft = false,
  children,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const control = (
    <select
      id={fieldId}
      required={required}
      aria-invalid={Boolean(error)}
      className={`${controlBase} ${soft ? 'form-input-soft' : ''} ${error ? 'border-[var(--danger)]' : ''} ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
  if (!label) return control;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      {control}
    </Field>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  soft?: boolean;
}

export function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  required,
  soft = false,
  rows = 3,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const control = (
    <textarea
      id={fieldId}
      rows={rows}
      required={required}
      aria-invalid={Boolean(error)}
      className={`${controlBase} rounded-[14px] min-h-[88px] py-3 ${soft ? 'form-input-soft' : ''} ${error ? 'border-[var(--danger)]' : ''} ${className}`}
      {...rest}
    />
  );
  if (!label) return control;
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={fieldId}>
      {control}
    </Field>
  );
}

export function Checkbox({
  label,
  hint,
  checked,
  onChange,
  id,
  required,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  required?: boolean;
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className="flex items-start gap-3">
      <input
        id={fieldId}
        type="checkbox"
        checked={checked}
        required={required}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded border border-[var(--border-strong)] accent-[var(--accent)] cursor-pointer shrink-0"
      />
      <div className="space-y-0.5">
        <label htmlFor={fieldId} className="text-sm text-[var(--ink)] cursor-pointer leading-snug">
          {label}
        </label>
        {hint ? <p className="text-xs text-[var(--ink-muted)]">{hint}</p> : null}
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  meta,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border)] pb-5 mb-7">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[30px] font-semibold tracking-[-0.03em] text-[var(--ink)] leading-tight">
            {title}
          </h1>
          {meta}
        </div>
        {description ? (
          <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] max-w-[65ch]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'accent',
  showValue = false,
}: {
  value: number;
  max?: number;
  label: string;
  tone?: 'accent' | 'success' | 'warning' | 'danger';
  showValue?: boolean;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const barColor =
    tone === 'success'
      ? 'bg-[var(--success)]'
      : tone === 'warning'
        ? 'bg-[var(--warning)]'
        : tone === 'danger'
          ? 'bg-[var(--danger)]'
          : 'bg-[var(--accent)]';

  return (
    <div className="w-full space-y-1.5">
      {showValue ? (
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>{label}</span>
          <span className="tabular-nums font-mono font-medium text-[var(--ink)]">
            {Math.round(pct)}%
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={max}
        className="neu-inset w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden"
      >
        <div
          className={`h-full rounded-full ${barColor} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left`}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="neu-panel-sm flex flex-col items-center justify-center text-center py-12 px-6 rounded-[12px]">
      {icon ? (
        <div className="mb-3 text-[var(--ink-muted)]" aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1 text-sm text-[var(--ink-muted)] max-w-md">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  const width = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: CHAYAN_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay-scrim)]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="dialog-panel"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: CHAYAN_EASE }}
            className={`neu-panel w-full ${width} max-h-[90vh] flex flex-col rounded-[14px] text-[var(--ink)] focus:outline-none`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border)]">
              <div className="space-y-1">
                <h2 id={titleId} className="text-lg font-semibold text-[var(--ink)]">
                  {title}
                </h2>
                {description ? <p className="text-sm text-[var(--ink-muted)]">{description}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-2 rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{children}</div>
            {footer ? (
              <div className="px-5 py-4 border-t border-[var(--border)] flex flex-wrap justify-end gap-2.5">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-[var(--ink-muted)]">
        This updates the local demo store immediately across all three CHAYAN portals.
      </p>
    </Dialog>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T, origin: { x: number; y: number }) => void;
  ariaLabel: string;
  className?: string;
}) {
  const layoutGroupId = useId();
  const reduce = useReducedMotion();
  const isGrid = /\bgrid\b/.test(className);
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`neu-inset-sm max-w-full ${isGrid ? 'items-center rounded-full' : 'inline-flex flex-wrap items-center rounded-[20px] sm:rounded-full'} gap-1 p-1.5 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            whileTap={reduce ? undefined : { scale: 0.93 }}
            transition={CHAYAN_RUBBER}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onChange(opt.value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
            className={`relative px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[32px] transition-colors ${
              active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {active ? (
              <motion.span
                layoutId={`seg-${layoutGroupId}`}
                transition={reduce ? { duration: 0 } : CHAYAN_RUBBER}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--surface-shadow-sm)] pointer-events-none"
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center justify-center">
              {opt.label}
              {typeof opt.count === 'number' ? (
                <span className="ml-1.5 tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                  ({opt.count})
                </span>
              ) : null}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
  totalItems,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
  totalItems?: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)] text-sm">
      <span className="text-[var(--ink-muted)] tabular-nums">
        Page {page} of {totalPages}
        {typeof totalItems === 'number' ? ` · ${totalItems} records` : ''}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-4 right-4 left-4 sm:left-auto z-[60] flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none no-print"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const toneBorder =
            t.tone === 'success'
              ? 'border-[var(--success)]/50'
              : t.tone === 'warning'
                ? 'border-[var(--warning)]/50'
                : t.tone === 'danger'
                  ? 'border-dashed border-[var(--danger)]'
                  : t.tone === 'reward'
                    ? 'border-[var(--accent-primary)]'
                    : 'border-[var(--border-control)]';
          return (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.2, ease: CHAYAN_EASE }}
              className={`neu-panel pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-[14px] border text-[var(--ink)] ${toneBorder} ${
                t.tone === 'reward' ? 'animate-reward-settle' : ''
              }`}
            >
              <span className="text-sm flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] p-0.5 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-[var(--ink)] tracking-[-0.02em]">{title}</h2>
        {description ? <p className="text-sm text-[var(--ink-muted)]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatMetric({
  label,
  value,
  note,
  elevated = false,
}: {
  label: string;
  value: string | number;
  note?: string;
  elevated?: boolean;
}) {
  return (
    <div
      className={
        elevated
          ? 'neu-panel-sm neu-interactive rounded-[14px] p-4 space-y-1'
          : 'space-y-1'
      }
    >
      <p className="text-xs font-medium text-[var(--ink-muted)]">{label}</p>
      <p className="text-2xl sm:text-[28px] font-semibold text-[var(--ink)] tabular-nums tracking-[-0.03em] leading-tight">
        {/\d/.test(String(value)) ? <NumberOdometer value={value} duration={0.8} stagger={0.06} /> : value}
      </p>
      {note ? <p className="text-xs text-[var(--ink-muted)]">{note}</p> : null}
    </div>
  );
}
