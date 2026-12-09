import React, { useState, useEffect } from "react";

const TIME_SLOTS = ["08:30 AM", "10:00 AM", "01:30 PM", "03:00 PM"];

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
  return dateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function normalizeLearner(item, index) {
  if (!item) return null;
  if (typeof item === "string") {
    return {
      id: item,
      name: item.split(",")[0].trim(),
      label: item,
      raw: item,
    };
  }
  const name =
    item.fullName ||
    item.name ||
    [item.firstName, item.lastName].filter(Boolean).join(" ") ||
    `Learner ${index + 1}`;

  const gradeSection = [item.gradeLevel || item.grade, item.section]
    .filter(Boolean)
    .join(" – ");

  return {
    id: String(item.id ?? item._id ?? name),
    name,
    label: gradeSection ? `${name}, ${gradeSection}` : name,
    raw: item,
  };
}

function Appointment({
  schoolYears = ["SY 2026–2027 (current)"],
  learners = [],
  selectedLearner = null,
  conferences = [],
  notices = [],
  onScheduleParent,
  onSendReminder,
}) {
  const normalizedLearners = learners
    .map((item, idx) => normalizeLearner(item, idx))
    .filter(Boolean);

  const [schoolYear, setSchoolYear] = useState(schoolYears[0] || "");
  const [localConferences, setLocalConferences] = useState(conferences);
  const [localNotices, setLocalNotices] = useState(notices);

  useEffect(() => {
    setLocalConferences(conferences);
  }, [conferences]);

  useEffect(() => {
    setLocalNotices(notices);
  }, [notices]);

  const [selectedLearnerId, setSelectedLearnerId] = useState("");
  const [type, setType] = useState("Parent conference");
  const [language, setLanguage] = useState("English");
  const [formDate, setFormDate] = useState(getTodayISO);
  const [formTime, setFormTime] = useState("08:30 AM");
  const [venue, setVenue] = useState("Guidance Office");

  useEffect(() => {
    if (selectedLearner) {
      const normalized = normalizeLearner(selectedLearner, 0);
      if (normalized) setSelectedLearnerId(normalized.id);
    } else if (!selectedLearnerId && normalizedLearners.length > 0) {
      setSelectedLearnerId(normalizedLearners[0].id);
    }
  }, [selectedLearner, normalizedLearners.length]);

  const [agendaDate, setAgendaDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remindingId, setRemindingId] = useState(null);
  const [toastMessage, setToastMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const cleanSchoolYearLabel = schoolYear.replace(" (current)", "");

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  }

  async function handleScheduleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");

    const chosenLearner = normalizedLearners.find((l) => l.id === selectedLearnerId);

    if (!chosenLearner) {
      setErrorMessage(
        normalizedLearners.length === 0
          ? "No learners found yet. Add a learner in the Learners page first."
          : "Please select a learner before scheduling."
      );
      return;
    }
    if (!formDate) {
      setErrorMessage("Please choose a date before scheduling.");
      return;
    }

    const displayDate = formatDisplayDate(formDate);

    const payload = {
      schoolYear,
      learnerId: chosenLearner.id,
      learnerName: chosenLearner.name,
      learnerLabel: chosenLearner.label,
      learnerData: chosenLearner.raw,
      type,
      language,
      date: formDate,
      displayDate,
      time: formTime,
      venue,
    };

    setSubmitting(true);
    try {
      if (onScheduleParent) {
        await onScheduleParent(payload);
      } else {
        const newConf = { id: `conf-${Date.now()}`, ...payload, status: "Delivered" };
        const msg =
          language === "Filipino"
            ? `San Roque ES Guidance: Call slip para kay ${chosenLearner.name}. Mangyaring dumalo sa ${type.toLowerCase()} sa ${displayDate}, ${formTime}, ${venue}. Kumpirmahin sa Parent Portal.`
            : `San Roque ES Guidance: Call slip for ${chosenLearner.name}. Please attend a ${type.toLowerCase()} on ${displayDate} at ${formTime}, ${venue}. Confirm in the Parent Portal.`;

        setLocalConferences((prev) => [newConf, ...prev]);
        setLocalNotices((prev) => [
          {
            id: `not-email-${Date.now()}`,
            schoolYear,
            channel: "Email",
            status: "Sent",
            provider: "SMTP2GO",
            learnerName: chosenLearner.name,
            timestamp: "Just now",
            message: msg,
          },
          {
            id: `not-sms-${Date.now() + 1}`,
            schoolYear,
            channel: "SMS",
            status: "Sent",
            provider: "Twilio",
            learnerName: chosenLearner.name,
            timestamp: "Just now",
            message: msg,
          },
          ...prev,
        ]);
      }

      setAgendaDate(formDate);
      showToast(`Scheduled ${chosenLearner.name} and notified parent.`);
    } catch (err) {
      setErrorMessage(err?.message || "Failed to schedule parent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReminderClick(conf) {
    setErrorMessage("");
    setRemindingId(conf.id);

    try {
      if (onSendReminder) {
        await onSendReminder(conf);
      } else {
        const learnerName = conf.learnerName || conf.learner;
        const msg = `San Roque ES Guidance: Reminder. ${conf.type} for ${learnerName} on ${conf.displayDate} at ${conf.time}, ${conf.venue}. Please confirm in the Parent Portal.`;
        setLocalNotices((prev) => [
          {
            id: `rem-email-${Date.now()}`,
            schoolYear: conf.schoolYear,
            channel: "Email",
            status: "Sent",
            provider: "SMTP2GO",
            learnerName,
            timestamp: "Just now",
            message: msg,
          },
          {
            id: `rem-sms-${Date.now() + 1}`,
            schoolYear: conf.schoolYear,
            channel: "SMS",
            status: "Sent",
            provider: "Twilio",
            learnerName,
            timestamp: "Just now",
            message: msg,
          },
          ...prev,
        ]);
      }
      showToast(`Reminder sent to ${conf.learnerName || conf.learner}'s parent.`);
    } catch (err) {
      setErrorMessage(err?.message || "Could not send reminder. Please try again.");
    } finally {
      setRemindingId(null);
    }
  }

  const filteredConferences = localConferences.filter((c) =>
    schoolYear ? c.schoolYear === schoolYear : true
  );
  const filteredNotices = localNotices.filter((n) =>
    schoolYear ? n.schoolYear === schoolYear : true
  );

  function getAgendaSlotBooking(slotTime) {
    if (!agendaDate) return null;
    return filteredConferences.find(
      (item) => item.date === agendaDate && item.time === slotTime
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-10 font-sans text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
            Schedule
          </h1>
          <p className="mt-1 max-w-md text-[13px] leading-relaxed text-slate-500">
            Book parents, approve their requests, and see which times are open. Parents get a
            message every time.
          </p>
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
              htmlFor="school-year"
              className="mb-1.5 block text-[12px] font-semibold text-slate-700"
            >
              School year
            </label>
            <div className="relative">
              <select
                id="school-year"
                value={schoolYear}
                onChange={(e) => setSchoolYear(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {schoolYears.map((sy) => (
                  <option key={sy} value={sy}>
                    {sy}
                  </option>
                ))}
              </select>
              <ChevronDownIcon />
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200/80 border-l-[3px] border-l-[#d97706] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Schedule a parent
              </h2>
            </div>

            <form onSubmit={handleScheduleSubmit} noValidate className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                  Learner
                </label>
                <div className="relative">
                  <select
                    value={selectedLearnerId}
                    disabled={submitting || normalizedLearners.length === 0}
                    onChange={(e) => {
                      setSelectedLearnerId(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {normalizedLearners.length === 0
                        ? "Waiting for learners..."
                        : "Select a learner"}
                    </option>
                    {normalizedLearners.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Type
                  </label>
                  <div className="relative">
                    <select
                      value={type}
                      disabled={submitting}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    >
                      <option value="Parent conference">Parent conference</option>
                      <option value="Guidance consultation">Guidance consultation</option>
                      <option value="Academic follow-up">Academic follow-up</option>
                    </select>
                    <ChevronDownIcon />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Language
                  </label>
                  <div className="relative">
                    <select
                      value={language}
                      disabled={submitting}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    >
                      <option value="English">English</option>
                      <option value="Filipino">Filipino</option>
                    </select>
                    <ChevronDownIcon />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    disabled={submitting}
                    onChange={(e) => {
                      setFormDate(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Time
                  </label>
                  <div className="relative">
                    <select
                      value={formTime}
                      disabled={submitting}
                      onChange={(e) => setFormTime(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                  Venue
                </label>
                <div className="relative">
                  <select
                    value={venue}
                    disabled={submitting}
                    onChange={(e) => setVenue(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-9 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  >
                    <option value="Guidance Office">Guidance Office</option>
                    <option value="Faculty Room">Faculty Room</option>
                    <option value="Online (Google Meet)">Online (Google Meet)</option>
                  </select>
                  <ChevronDownIcon />
                </div>
              </div>

              {/* Inline Feedback Banners */}
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              {toastMessage && (
                <div
                  role="status"
                  className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                >
                  <span>{toastMessage}</span>
                  <button
                    type="button"
                    onClick={() => setToastMessage("")}
                    className="ml-3 font-bold text-emerald-600 hover:text-emerald-900"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-lg border border-[#f5d08a] bg-[#fff7e6] px-4 py-2.5 text-[13px] font-semibold text-[#b45309] transition hover:bg-[#ffedd5] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Scheduling…" : "Schedule and notify parent"}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Daily agenda
              </h2>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                Pick a date
              </label>
              <input
                type="date"
                value={agendaDate}
                onChange={(e) => setAgendaDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            {!agendaDate ? (
              <p className="py-8 text-center text-[13px] text-slate-400">
                Pick a date above to view open slots and scheduled conferences.
              </p>
            ) : (
              <div className="mt-5 divide-y divide-slate-100">
                {TIME_SLOTS.map((slot) => {
                  const booking = getAgendaSlotBooking(slot);

                  return (
                    <div
                      key={slot}
                      onClick={() => {
                        if (!booking) {
                          setFormDate(agendaDate);
                          setFormTime(slot);
                        }
                      }}
                      title={!booking ? "Click to pre-fill this slot in the form" : ""}
                      className={`flex items-start justify-between gap-4 py-4 first:pt-2 last:pb-1 ${
                        !booking
                          ? "-mx-2 cursor-pointer rounded-lg px-2 transition hover:bg-slate-50/80"
                          : ""
                      }`}
                    >
                      <div className="flex items-start gap-5">
                        <span className="whitespace-nowrap pt-0.5 text-[13px] font-bold text-slate-800">
                          {slot}
                        </span>

                        {booking && (
                          <div className="space-y-0.5">
                            <p className="text-[13.5px] font-bold text-slate-900">
                              {booking.learnerName || booking.learner}
                            </p>
                            <p className="text-[12.5px] text-slate-600">
                              {booking.type}, {booking.venue}
                            </p>
                            {booking.note && (
                              <p className="text-[12px] text-slate-400">
                                {booking.note}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0">
                        {booking ? (
                          <span className="text-[12px] font-semibold text-slate-800">
                            {booking.status}
                          </span>
                        ) : (
                          <span className="inline-block rounded-md border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-700">
                            Open
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Conferences{cleanSchoolYearLabel ? ` in ${cleanSchoolYearLabel}` : ""}
              </h2>
            </div>

            {filteredConferences.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-slate-400">
                No conferences scheduled yet.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-slate-100">
                {filteredConferences.map((conf) => {
                  const isNoShow = conf.status === "No-show";
                  const isSending = remindingId === conf.id;

                  return (
                    <div
                      key={conf.id}
                      className="flex items-center justify-between gap-4 py-4 first:pt-2 last:pb-1"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-slate-900">
                          {conf.learnerName || conf.learner}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-snug text-slate-500">
                          {conf.type}, {conf.displayDate} at {conf.time}, {conf.venue}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {isNoShow ? (
                          <span className="inline-block rounded-md border border-red-200/80 bg-red-50 px-2.5 py-1 text-[11.5px] font-semibold text-red-600">
                            No-show
                          </span>
                        ) : (
                          <>
                            <span className="text-[12px] font-bold text-slate-800">
                              {conf.status}
                            </span>
                            <button
                              type="button"
                              disabled={isSending}
                              onClick={() => handleReminderClick(conf)}
                              className="cursor-pointer rounded-lg border border-blue-900/40 bg-white px-3 py-1.5 text-[12px] font-semibold text-blue-950 transition hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isSending ? "Sending…" : "Send reminder"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200/80 border-l-[3px] border-l-[#d97706] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Notices sent{cleanSchoolYearLabel ? ` in ${cleanSchoolYearLabel}` : ""}
              </h2>
            </div>

            {filteredNotices.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-slate-400">
                No notices sent yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {filteredNotices.map((notice) => (
                  <article
                    key={notice.id}
                    className="rounded-xl border border-slate-200/70 bg-[#eff4fa] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="rounded bg-[#1e3a5f] px-2 py-0.5 text-[11px] font-bold text-white">
                        {notice.channel}
                      </span>
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {notice.status}
                      </span>
                      <span className="text-slate-500">
                        via {notice.provider} {notice.learnerName || notice.learner},{" "}
                        {notice.timestamp}
                      </span>
                    </div>

                    {/* Message Body */}
                    <p className="mt-2.5 text-[13px] leading-relaxed text-slate-800">
                      {notice.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default Appointment;