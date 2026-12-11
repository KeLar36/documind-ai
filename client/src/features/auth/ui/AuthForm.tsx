import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Cat, Loader2, Mail, Lock, User as UserIcon } from "lucide-react";
import { api } from "@/shared/api/axios";
import { useAuthStore, type User } from "@/entities/user/model/authStore";

interface AuthResponse {
  user: User;
  accessToken: string;
}

interface AuthFormProps {
  initialMode?: "login" | "register";
}

export function AuthForm({ initialMode = "login" }: AuthFormProps) {
  const [isRegister, setIsRegister] = useState(initialMode === "register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const setAuth = useAuthStore((s) => s.setAuth);

  const authMutation = useMutation({
    mutationFn: async () => {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister
        ? { name, email, password }
        : { email, password };
      const { data } = await api.post<AuthResponse>(endpoint, payload);
      return data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    authMutation.mutate();
  };

  const errorMessage =
    (authMutation.error as { response?: { data?: { message?: string } } })
      ?.response?.data?.message ||
    (authMutation.isError ? "Сталася помилка. Перевірте введені дані." : null);

  return (
    <div className="w-full max-w-md liquid-glass rounded-3xl p-8">
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-600/25 mb-3">
          <Cat className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-xl font-bold">
          {isRegister ? "Створити акаунт" : "Вхід у DocuMind AI"}
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          {isRegister
            ? "Отримайте персональний воркспейс для ваших документів"
            : "Увійдіть, щоб продовжити роботу з базою знань"}
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs text-center">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Ім’я</label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Deniel"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-purple-400 transition-colors"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Email</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-purple-400 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Пароль</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-purple-400 transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={authMutation.isPending}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 disabled:opacity-50 font-medium text-sm text-white shadow-lg shadow-purple-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {authMutation.isPending && (
            <Loader2 className="w-4 h-4 animate-spin" />
          )}
          {isRegister ? "Зареєструватися" : "Увійти"}
        </button>
      </form>

      <div className="mt-5 text-center text-xs text-zinc-400">
        {isRegister ? "Вже є акаунт?" : "Ще немає акаунту?"}{" "}
        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            authMutation.reset();
          }}
          className="text-purple-400 hover:text-purple-300 font-medium cursor-pointer"
        >
          {isRegister ? "Увійти" : "Зареєструватися"}
        </button>
      </div>
    </div>
  );
}
