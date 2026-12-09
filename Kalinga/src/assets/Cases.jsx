import { useState } from "react";

function Cases({ schoolYears = ["SY 2026–2027 (current)"] }) {
  const [schoolYear, setSchoolYear] = useState(schoolYears[0] || "");

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-10 font-sans text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
              Cases
            </h1>
            <p className="mt-1 text-[14px] leading-relaxed text-slate-500">
              Notes here are visible to guidance only. Advisers and parents never see them.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 shadow-sm transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            New intake interview
          </button>
        </header>

        <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900">
              Record school year
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Showing current school-year records.
            </p>
          </div>

          <div className="w-full sm:w-56">
            <label
              htmlFor="cases-school-year"
              className="mb-1.5 block text-[12px] font-semibold text-slate-700"
            >
              School year
            </label>
            <select
              id="cases-school-year"
              value={schoolYear}
              onChange={(event) => setSchoolYear(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              {schoolYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Cases;
