import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/shared/api/axios";
import { AmbientBackground } from "@/shared/ui/AmbientBackground";
import { useAuthStore, type User } from "@/entities/user/model/authStore";
import { AuthForm } from "@/features/auth/ui/AuthForm";
import { LandingPage } from "@/pages/landing/ui/LandingPage";
import { DashboardPage } from "@/pages/dashboard/ui/DashboardPage";
import { Navbar } from "@/widgets/navbar/ui/Navbar";
import { Footer } from "@/widgets/footer/ui/Footer";

export function App() {
  const { user, isInitialized, setAuth, clearAuth } = useAuthStore();
  const [authView, setAuthView] = useState<"landing" | "login" | "register">(
    "landing",
  );

  useEffect(() => {
    api
      .post<{ user: User; accessToken: string }>("/auth/refresh")
      .then((res) => setAuth(res.data.user, res.data.accessToken))
      .catch(() => clearAuth());
  }, [setAuth, clearAuth]);

  const handleLogout = async () => {
    await api.post("/auth/logout");
    clearAuth();
    setAuthView("landing");
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[#07050f] flex items-center justify-center text-purple-400">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    if (authView === "landing") {
      return <LandingPage onGetStarted={(mode) => setAuthView(mode)} />;
    }

    return (
      <div className="relative min-h-screen bg-[#07050f] text-zinc-100 flex flex-col overflow-hidden">
        <AmbientBackground />

        <Navbar
          onLogoClick={() => setAuthView("landing")}
          onAuthAction={(mode) => setAuthView(mode)}
        />

        <main className="relative z-10 flex-1 flex items-center justify-center p-6">
          <AuthForm key={authView} initialMode={authView} />
        </main>

        <Footer />
      </div>
    );
  }

  return <DashboardPage onLogout={handleLogout} />;
}
