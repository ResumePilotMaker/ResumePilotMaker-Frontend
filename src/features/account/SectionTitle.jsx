const SectionTitle = ({ title, description }) => (
  <div className="mb-6 border-b border-slate-100 pb-4">
    <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
      {title}
    </h2>
    {description && (
      <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
        {description}
      </p>
    )}
  </div>
);

export default SectionTitle;
