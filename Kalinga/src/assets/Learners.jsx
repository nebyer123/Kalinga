import { useState } from "react";

const GRADES = ["All", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6"];
const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-50 disabled:text-slate-400";

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

function SelectField({ label, options, ...props }) {
  return (
    <div>
      {label && <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">{label}</label>}
      <div className="relative">
        <select {...props} className={`${inputCls} appearance-none pr-9`}>
          {options.map((opt) => {
            const val = typeof opt === "object" ? opt.value : opt;
            const text = typeof opt === "object" ? opt.label : opt;
            return <option key={val} value={val}>{text}</option>;
          })}
        </select>
        <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </div>
    </div>
  );
}

export default function Learners({
  schoolYears = ["SY 2026–2027 (current)"],
  learners = [],
  onAddLearner,
  onSaveObservation,
  onScheduleLearner,
}) {
  const [sy, setSy] = useState(schoolYears[0] || "");
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("All");
  const [expandedIds, setExpandedIds] = useState({});
  const [drafts, setDrafts] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lrnInput, setLrnInput] = useState("");
  const [modalError, setModalError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  function openAddModal() {
    setError("");
    setModalError("");
    setLrnInput("");
    setIsModalOpen(true);
  }

  async function handleAdd(e) {
    e.preventDefault();
    setModalError("");

    const fd = new FormData(e.target);
    const name = fd.get("name")?.trim();
    const lrn = lrnInput.trim();
    const gradeNum = fd.get("grade");
    const section = fd.get("section")?.trim();

    if (!name) return setModalError("Please enter the learner's full name.");
    if (!/^\d{12}$/.test(lrn)) {
      return setModalError("LRN must be exactly 12 numeric digits.");
    }

    // Frontend duplicate LRN check
    const duplicate = learners.find((l) => String(l.lrn).trim() === lrn);
    if (duplicate) {
      return setModalError(`LRN ${lrn} is already registered to ${duplicate.name}.`);
    }

    setBusyId("add");
    try {
      await onAddLearner?.({
        schoolYear: sy,
        name,
        lrn,
        grade: `Grade ${gradeNum}`,
        section,
        cases: [],
        observations: [],
      });
      e.target.reset();
      setLrnInput("");
      setIsModalOpen(false);
      notify(`Added ${name} to enrolled learners.`);
    } catch (err) {
      setModalError(err?.message || "Could not add learner.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveObs(learner) {
    const note = (drafts[learner.id] || "").trim();
    if (!note) return;
    setBusyId(learner.id);
    try {
      await onSaveObservation?.({
        learnerId: learner.id,
        learnerName: learner.name,
        schoolYear: sy,
        note,
        date: new Date().toISOString().split("T")[0],
      });
      setDrafts((p) => ({ ...p, [learner.id]: "" }));
      notify(`Saved observation for ${learner.name}.`);
    } catch (err) {
      setError(err?.message || "Failed to save observation.");
    } finally {
      setBusyId(null);
    }
  }

  const syLabel = sy.replace(" (current)", "");
  const filtered = learners.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      (!sy || !l.schoolYear || l.schoolYear === sy) &&
      (grade === "All" || l.grade?.toLowerCase() === grade.toLowerCase()) &&
      (!q || l.name?.toLowerCase().includes(q) || String(l.lrn).includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-10 font-sans text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="text-[22px] font-bold tracking-tight text-slate-900">Learners</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {learners.length} enrolled {learners.length === 1 ? "pupil" : "pupils"}. Search by name or LRN.
          </p>
        </header>

        {toast && (
          <div role="status" className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast("")} className="ml-4 font-bold text-emerald-600 hover:text-emerald-900">×</button>
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">{error}</div>
        )}

        {/* Record School Year Filter */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900">Record school year</h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">Showing current school-year records.</p>
          </div>
          <div className="w-full sm:w-56">
            <SelectField label="School year" value={sy} onChange={(e) => setSy(e.target.value)} options={schoolYears} />
          </div>
        </section>

        {/* Directory & Learner List */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">Find a learner</label>
              <input value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls} />
            </div>
            <SelectField label="Grade" value={grade} onChange={(e) => setGrade(e.target.value)} options={GRADES} />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 cursor-pointer rounded-lg border border-blue-900/50 bg-white px-4 py-2 text-[12.5px] font-semibold text-blue-950 transition hover:bg-slate-50"
          >
            Add a learner
          </button>

          {!filtered.length ? (
            <p className="mt-6 border-t border-slate-100 py-10 text-center text-[13px] text-slate-400">
              No learners to display.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {filtered.map((l) => {
                const isExpanded = Boolean(expandedIds[l.id]);
                const hasOngoingCase =
                  l.hasOngoingCase ||
                  l.cases?.some((c) => c.status?.toLowerCase() === "open" || c.status?.toLowerCase() === "ongoing");
                const hasPastRecord =
                  l.hasPastRecord ||
                  (!hasOngoingCase && l.cases?.some((c) => c.status?.toLowerCase() === "closed"));

                const sub = [
                  [l.grade, l.section].filter(Boolean).join(" – "),
                  l.adviser && `adviser ${l.adviser}`,
                  l.lrn && `LRN ${l.lrn}`,
                ]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <article key={l.id} className="py-4 first:pt-2 last:pb-1">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <h3 className="text-[14.5px] font-bold text-slate-900">{l.name}</h3>
                        {sub && <p className="mt-0.5 text-[12.5px] text-slate-500">{sub}</p>}
                      </div>

                      <div className="flex shrink-0 items-center justify-end gap-3">
                        {onScheduleLearner && (
                          <button
                            type="button"
                            onClick={() => onScheduleLearner(l)}
                            className="cursor-pointer rounded-lg border border-[#f5d08a] bg-[#fff7e6] px-3 py-1.5 text-[12px] font-semibold text-[#b45309] transition hover:bg-[#ffedd5]"
                          >
                            Schedule parent
                          </button>
                        )}

                        <div className="flex min-w-[104px] justify-end">
                          {hasOngoingCase ? (
                            <span className="inline-flex items-center justify-center rounded-md border border-[#f5d08a] bg-[#fff7e6] px-2.5 py-1 text-[11.5px] font-semibold text-[#b45309]">
                              Ongoing case
                            </span>
                          ) : hasPastRecord ? (
                            <span className="inline-flex items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">
                              Past record
                            </span>
                          ) : (
                            <span className="px-1 text-[12px] font-medium text-slate-500">
                              No record
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedIds((p) => ({ ...p, [l.id]: !p[l.id] }))}
                          className="w-[74px] cursor-pointer rounded-lg border border-blue-900/50 bg-white py-1.5 text-center text-[12px] font-semibold text-blue-950 transition hover:bg-slate-50"
                        >
                          {isExpanded ? "Hide" : "Details"}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-3">
                        <div className="rounded-lg border border-slate-200/70 border-l-[3px] border-l-[#d97706] bg-[#f4f6f9] p-4">
                          <h4 className="text-[13px] font-bold text-slate-900">Cases in {syLabel}</h4>
                          {!l.cases?.length ? (
                            <p className="mt-1 text-[12.5px] text-slate-500">None recorded.</p>
                          ) : (
                            l.cases.map((c, i) => (
                              <div key={c.id || i} className="mt-1.5">
                                <p className="text-[12.5px] text-slate-500">
                                  {fmtDate(c.date)} · {c.category} {c.status && `(${c.status})`}
                                </p>
                                <p className="text-[13px] text-slate-800">{c.summary}</p>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="rounded-lg border border-slate-200/70 border-l-[3px] border-l-[#d97706] bg-[#f4f6f9] p-4">
                          <h4 className="text-[13px] font-bold text-slate-900">Observations in {syLabel}</h4>
                          {!l.observations?.length ? (
                            <p className="mt-1 text-[12.5px] text-slate-500">None recorded.</p>
                          ) : (
                            l.observations.map((o, i) => (
                              <div key={o.id || i} className="mt-1.5">
                                {o.date && <p className="text-[12px] text-slate-500">{fmtDate(o.date)}</p>}
                                <p className="text-[13px] text-slate-800">{o.note}</p>
                              </div>
                            ))
                          )}
                        </div>

                        <textarea
                          rows={3}
                          value={drafts[l.id] || ""}
                          onChange={(e) => setDrafts((p) => ({ ...p, [l.id]: e.target.value }))}
                          className={inputCls}
                        />
                        <button
                          type="button"
                          disabled={busyId === l.id || !(drafts[l.id] || "").trim()}
                          onClick={() => handleSaveObs(l)}
                          className="cursor-pointer rounded-lg border border-blue-900/50 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-blue-950 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          {busyId === l.id ? "Saving…" : "Save observation"}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Add a Learner Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-learner-title"
          onClick={() => !busyId && setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="add-learner-title" className="text-[16px] font-bold text-slate-900">
              Add a learner
            </h2>

            <form onSubmit={handleAdd} noValidate className="mt-4 space-y-4">
              <div>
                <label htmlFor="modal-name" className="mb-1.5 block text-[12px] font-semibold text-slate-800">
                  Full name
                </label>
                <input
                  id="modal-name"
                  name="name"
                  type="text"
                  required
                  disabled={busyId === "add"}
                  onChange={() => modalError && setModalError("")}
                  className={inputCls}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="modal-lrn" className="text-[12px] font-semibold text-slate-800">
                    LRN (12 digits)
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">
                    {lrnInput.length}/12
                  </span>
                </div>
                <input
                  id="modal-lrn"
                  name="lrn"
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  value={lrnInput}
                  disabled={busyId === "add"}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 12);
                    setLrnInput(digitsOnly);
                    if (modalError) setModalError("");
                  }}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Grade"
                  name="grade"
                  disabled={busyId === "add"}
                  options={["1", "2", "3", "4", "5", "6"]}
                />
                <div>
                  <label htmlFor="modal-section" className="mb-1.5 block text-[12px] font-semibold text-slate-800">
                    Section
                  </label>
                  <input id="modal-section" name="section" type="text" disabled={busyId === "add"} className={inputCls} />
                </div>
              </div>

              {modalError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busyId === "add"}
                  className="w-full cursor-pointer rounded-lg border border-[#f5d08a] bg-[#fff7e6] py-2.5 text-[13px] font-semibold text-[#b45309] transition hover:bg-[#ffedd5] disabled:opacity-60"
                >
                  {busyId === "add" ? "Adding…" : "Add learner"}
                </button>
                <button
                  type="button"
                  disabled={busyId === "add"}
                  onClick={() => setIsModalOpen(false)}
                  className="w-full cursor-pointer rounded-lg border border-blue-900/50 bg-white py-2.5 text-[13px] font-semibold text-blue-950 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}