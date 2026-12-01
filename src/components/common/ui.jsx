export const Button = ({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) => {
  const variants = {
    primary:
      "bg-brand-600 text-white shadow-2xs hover:bg-brand-700 focus-visible:ring-brand-500/30",
    secondary:
      "border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-slate-400/30",
    ghost:
      "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400/30",
    danger:
      "bg-red-600 text-white shadow-2xs hover:bg-red-700 focus-visible:ring-red-500/30",
    "soft-danger":
      "bg-red-50 text-red-700 hover:bg-red-100 focus-visible:ring-red-500/30",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-sm",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size] ?? sizes.md} ${variants[variant] ?? variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const Card = ({ children, className = "", ...props }) => (
  <section
    className={`rounded-xl border border-slate-200 bg-white shadow-2xs ${className}`}
    {...props}
  >
    {children}
  </section>
);

export const StatusMessage = ({ tone = "error", children, className = "" }) => {
  const tones = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-brand-200 bg-brand-50 text-brand-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${tones[tone] ?? tones.error} ${className}`}
    >
      {children}
    </div>
  );
};
