import { NavLink } from "react-router-dom";

const navItems = [
  { label: "Overview", to: "/dashboard", },
  { label: "Cases", to: "/cases" },
  { label: "Appointment", to: "/appointments" },
  { label: "Learners", to: "/learners" },
  { label: "Forms", to: "/forms", },
  { label: "Records", to: "/records" },
  { label: "Helpdesk", to: "/helpdesk", },
  { label: "Settings", to: "/settings" },
];

export default function Feauture() {
  return (
    <nav className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-2 px-6 py-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition",
                isActive
                  ? "border-blue-900 bg-blue-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-900 hover:bg-slate-100",
              ].join(" ")
            }
          >
            <span>{item.label}</span>
            {item.count > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
                {item.count}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

