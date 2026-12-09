function Settings() {
  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-10 font-sans text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
              Settings
            </h1>
            <p className="mt-1 text-[14px] leading-relaxed text-slate-500">
              Super Admin Command Center: Review access requests, authorize guidance
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-slate-500">
              personnel and teachers and manage staff permissions under DepEd Child Protection Policy (DO 40, s. 2012).
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 shadow-sm transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            Add personnel account
          </button>
        </header>
      </div>
    </div>
  );
}

export default Settings;
