export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 py-6 px-4 text-center text-xs text-zinc-500">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>DocuMind AI • Розумна база знань 🐾</span>
        <span className="text-zinc-600">
          © {new Date().getFullYear()} Усі права захищено
        </span>
      </div>
    </footer>
  );
}
