import { Cat, LogOut } from "lucide-react";
import { useAuthStore } from "@/entities/user/model/authStore";

interface NavbarProps {
  onAuthAction?: (mode: "login" | "register") => void;
  onLogout?: () => void;
  onLogoClick?: () => void;
}

export function Navbar({ onAuthAction, onLogout, onLogoClick }: NavbarProps) {
  const user = useAuthStore((s) => s.user);

  return (
    <header className="sticky top-4 z-50 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto liquid-glass rounded-2xl px-5 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-500/30 group-hover:scale-105 transition-transform">
            <Cat className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-lg tracking-tight">
            DocuMind <span className="text-purple-400">AI</span>
          </span>
        </button>

        {user ? (
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-300 hidden sm:inline">
              Привіт,{" "}
              <span className="text-purple-400 font-medium">{user.name}</span>
            </span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Вийти</span>
              </button>
            )}
          </div>
        ) : (
          onAuthAction && (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => onAuthAction("login")}
                className="px-4 py-2 rounded-xl text-sm text-zinc-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                Увійти
              </button>
              <button
                type="button"
                onClick={() => onAuthAction("register")}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
              >
                Почати безкоштовно
              </button>
            </div>
          )
        )}
      </div>
    </header>
  );
}
