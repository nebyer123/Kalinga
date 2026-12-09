import { NavLink } from "react-router-dom";

const navItems = [
  { label: "Refer a pupil", to: "/teacher/refer-pupil" },
  { label: "Referral progress", to: "/teacher/referral-progress" },
  { label: "Call slips", to: "/teacher/call-slips" },
  { label: "Class overview", to: "/teacher/overview", end: true },
];

function Navigate() {
  return (
    <nav
      aria-label="Teacher navigation"
      className="border-b border-slate-200 bg-slate-50"
    >
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-2 px-6 py-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              [
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition",
                isActive
                  ? "border-blue-900 bg-blue-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-900 hover:bg-slate-100",
              ].join(" ")
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default Navigate;
