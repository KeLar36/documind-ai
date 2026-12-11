export function CatThinkingLoader() {
  return (
    <div className="inline-flex items-center gap-2.5 py-0.5 select-none">
      <div className="relative flex items-center justify-center w-7 h-7 rounded-xl bg-purple-500/20 border border-purple-400/30 shadow-sm shadow-purple-500/20">
        <svg
          viewBox="0 0 36 36"
          className="w-5 h-5 text-purple-300 animate-bounce"
          style={{ animationDuration: "1.4s" }}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Вушка */}
          <path
            d="M7 14L9.5 6.5L15 11.5"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M29 14L26.5 6.5L21 11.5"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Голова */}
          <path
            d="M6.5 19.5C6.5 13.7 11.4 10 18 10C24.6 10 29.5 13.7 29.5 19.5C29.5 25.3 24.6 29 18 29C11.4 29 6.5 25.3 6.5 19.5Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="2"
          />
          {/* Очі */}
          <circle cx="13.5" cy="18.5" r="1.5" fill="currentColor" />
          <circle cx="22.5" cy="18.5" r="1.5" fill="currentColor" />
          {/* Носик і ротик */}
          <path
            d="M16.8 21.5L18 22.7L19.2 21.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 24C16 25 17.2 25 18 23.8C18.8 25 20 25 21 24"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Вуса */}
          <path
            d="M4.5 19.5H8.5M4.5 22H8.5M27.5 19.5H31.5M27.5 22H31.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-medium text-purple-200/90">
        <span>Котик шукає в документах</span>
        <span className="inline-flex gap-0.5">
          <span className="w-1 h-1 rounded-full bg-purple-400 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1 h-1 rounded-full bg-purple-400 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" />
        </span>
      </div>
    </div>
  );
}
