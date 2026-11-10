/** Centered card used by the public account pages (matches Login/Register). */
const AuthCard = ({ icon: Icon, title, subtitle, children }) => (
  <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-linear-to-b from-slate-50 to-blue-50/40 px-4 py-12">
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-7 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 shadow-md">
          <Icon className="h-7 w-7 text-white" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  </div>
);

export default AuthCard;
