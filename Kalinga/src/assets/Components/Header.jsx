import KalingaLogo from "./Image/KalingaLogo.png";

export default function Header({
  title = "KALINGA",
  subtitle = "Parent-Counselor Conference Management and Student Guidance Intervention System with Dual-Channel Notification and Document Digitization",
  logoSrc = KalingaLogo,
  user,
  onLogout,
}) {
  return (
    <header className="w-full border-b-[3px] border-amber-500 bg-blue-900 text-white">
      <div className="w-full px-6 py-3 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex items-center gap-3">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
       {logoSrc && (  <img src={logoSrc} alt="KALINGA logo"className="h-full w-full object-contain" /> )}
            </div>
            <h1 className="m-0 text-2xl font-extrabold leading-[1.1] tracking-[0.08em]">
              {title}
            </h1>
          </div>

          {user && (
            <div className="ml-auto mt-2 flex shrink-0 items-center justify-end gap-3 text-sm">
              <div className="whitespace-nowrap font-semibold text-slate-200"><div className="text-white">{}</div>{" "}
                {user.role && `(${user.role})`} </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-1.5 font-semibold text-white transition hover:bg-slate-700"
                >
                  Sign out
                </button>
              )}
            </div>
          )}
        </div>

        <p className="mt-1 max-w-[900px] text-[13.5px] text-slate-200">
          {subtitle}
        </p>
      </div>
    </header>
  );
}