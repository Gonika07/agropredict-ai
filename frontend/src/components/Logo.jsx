export default function Logo({ className = 'w-9 h-9', showText = true }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${className} rounded-xl bg-gradient-to-br from-emerald-600 to-forest-900 p-1.5 shadow-sm flex items-center justify-center`}
      >
        <svg viewBox="0 0 32 32" fill="none" className="w-full h-full" aria-hidden="true">
          {/* Minimal leaf silhouette */}
          <path
            d="M25.5 6.5C15.5 6.5 8.5 11.8 7 22.5C14.8 23.2 22.5 19.2 25.5 6.5Z"
            stroke="#ECFDF5"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M7 25.5C9.5 21 13.5 17.5 19.5 14"
            stroke="#6EE7B7"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Integrated ascending analytics bars */}
          <rect x="14" y="18" width="2.4" height="6" rx="1" fill="#A7F3D0" />
          <rect x="18" y="15" width="2.4" height="9" rx="1" fill="#ECFDF5" />
          <rect x="22" y="11.5" width="2.4" height="12.5" rx="1" fill="#34D399" />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className="text-base font-bold tracking-tight text-slate-900">
            AgroPredict <span className="text-emerald-700">AI</span>
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Smart Agriculture ML
          </div>
        </div>
      )}
    </div>
  );
}
