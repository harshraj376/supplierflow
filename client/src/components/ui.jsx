import { X } from "lucide-react";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="ui-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="ui-actions">{children}</div>
    </div>
  );
}

// The first card is highlighted in orange.
export function StatCards({ items }) {
  return (
    <div className="ui-stats">
      {items.map(({ label, value, note, icon: Icon, tone = "orange" }) => (
        <article className="ui-stat" key={label}>
          <div className="ui-stat-top">
            <span>{label}</span>
            <span className={`ui-stat-icon ${tone}`}>
              <Icon size={19} />
            </span>
          </div>
          <strong>{value}</strong>
          <small>{note}</small>
        </article>
      ))}
    </div>
  );
}

// A single bar split by status, with a legend.
export function Breakdown({ title, segments, format = (v) => v }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  return (
    <section className="ui-card">
      <h2>{title}</h2>
      <div className="ui-bar">
        {total > 0 &&
          segments.map((s) => (
            <span
              key={s.label}
              className={s.tone}
              style={{ width: `${(s.value / total) * 100}%` }}
            />
          ))}
      </div>
      <div className="ui-legend">
        {segments.map((s) => (
          <span key={s.label}>
            <i className={s.tone} />
            {s.label} <b>{format(s.value)}</b>
          </span>
        ))}
      </div>
    </section>
  );
}

export function Tabs({ options, value, onChange }) {
  return (
    <div className="ui-tabs">
      {options.map((option) => (
        <button
          type="button"
          key={option}
          className={value === option ? "active" : ""}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

const avatarTones = ["orange", "blue", "green", "purple", "amber"];

export function Company({ name }) {
  const text = name || "Unknown Supplier";
  const tone = avatarTones[text.charCodeAt(0) % avatarTones.length];

  return (
    <span className="ui-company">
      <span className={`ui-avatar ${tone}`}>{text.slice(0, 2).toUpperCase()}</span>
      {text}
    </span>
  );
}

export function Modal({ title, subtitle, onClose, children }) {
  return (
    <div className="ui-backdrop" onClick={onClose}>
      <div className="ui-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ui-modal-head">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button type="button" className="ui-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}