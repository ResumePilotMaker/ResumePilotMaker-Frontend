const SectionTitle = ({ title, description }) => (
  <div className="mb-6 border-b border-slate-100 pb-5">
    <h2 className="text-xl font-bold text-slate-900">{title}</h2>
    {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
  </div>
);

export default SectionTitle;
