// Small shared building blocks so every page looks and behaves the same.
// The look itself lives in src/styles/theme.css.
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, Inbox, RotateCw, X } from "lucide-react";

export function PageHeader({ eyebrow, title, subtitle, actions }: {
  eyebrow?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div style={{ minWidth: 0 }}>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="row-wrap">{actions}</div>}
    </header>
  );
}

type Tone = "error" | "success" | "warning" | "info";
const ALERT_ICON = { error: AlertCircle, success: CheckCircle2, warning: TriangleAlert, info: Info };

export function Alert({ tone = "info", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  const Icon = ALERT_ICON[tone];
  return (
    <div className={`alert alert-${tone} ${className}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={16} aria-hidden />
      <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
    </div>
  );
}

export function Loading({ label = "Loading..." }: { label?: string }) {
  return <div className="loading-block" role="status"><span className="spinner" aria-hidden />{label}</div>;
}

export function Empty({ icon: Icon = Inbox, title, children, action }: {
  icon?: React.ComponentType<{ size?: number }>; title: string; children?: ReactNode; action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="icon-tile icon-tile-lg icon-tile-ink" aria-hidden><Icon size={22} /></span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Error box with a "Try again" button, for data that failed to load. */
export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert tone="error">
      <div className="row-between">
        <span>Could not load this: {message}</span>
        {onRetry && <button type="button" className="btn btn-sm" onClick={onRetry}><RotateCw size={14} /> Try again</button>}
      </div>
    </Alert>
  );
}

/** Lines that shimmer while a list or table loads. */
export function SkeletonRows({ rows = 4, height = 18 }: { rows?: number; height?: number }) {
  return (
    <div className="stack-sm" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, width: `${92 - (i % 3) * 14}%` }} />
      ))}
    </div>
  );
}

type BadgeTone = "success" | "warning" | "danger" | "primary" | "gold" | "neutral";

export function Badge({ tone = "neutral", dot, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return <span className={`badge badge-${tone}${dot ? " badge-dot" : ""}`}>{children}</span>;
}

/** Application / call / email status as a stamp-like badge. */
const STATUS_TONE: Record<string, BadgeTone> = {
  pending: "warning", submitted: "warning", under_review: "gold", review: "gold", in_review: "gold",
  accepted: "success", approved: "success", eligible: "success", completed: "success", sent: "success", done: "success",
  ended: "neutral", active: "success", ready: "success", indexed: "success", online: "success", live: "success",
  rejected: "danger", failed: "danger", error: "danger", not_eligible: "danger", cancelled: "neutral",
  waitlisted: "warning", queued: "neutral", processing: "gold", scheduled: "neutral", ongoing: "gold", registered: "neutral",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const s = (status ?? "unknown").toLowerCase();
  return <Badge tone={STATUS_TONE[s] ?? "neutral"}>{s.replace(/_/g, " ")}</Badge>;
}

export function initials(name: string | null | undefined, fallback = "U") {
  return (name ?? "").trim().split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || fallback;
}

/** Centered dialog. Closes on Escape or a click outside; the page behind does not scroll. */
export function Modal({ title, subtitle, onClose, children, footer, width = 520 }: {
  title: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, []);
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} className="modal fade-up" role="dialog" aria-modal="true" style={{ maxWidth: width, outline: "none" }}>
        <div className="modal-head">
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: 18 }}>{title}</h3>
            {subtitle && <div className="xsmall muted" style={{ marginTop: 3, overflowWrap: "anywhere" }}>{subtitle}</div>}
          </div>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body" style={{ maxHeight: "calc(90dvh - 140px)", overflowY: "auto" }}>{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
