import {
  Cat,
  Sparkles,
  FileText,
  Layers,
  ShieldCheck,
  ArrowRight,
  UploadCloud,
  MessageSquare,
  Quote,
} from "lucide-react";
import { Navbar } from "@/widgets/navbar/ui/Navbar";
import { Footer } from "@/widgets/footer/ui/Footer";

interface LandingPageProps {
  onGetStarted: (mode: "login" | "register") => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div className="relative min-h-screen bg-[#07050f] text-zinc-100 flex flex-col overflow-hidden selection:bg-purple-500/30 selection:text-purple-200">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-purple-600/25 blur-[130px] animate-pulse" />
        <div className="absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-fuchsia-600/20 blur-[140px]" />
        <div className="absolute -bottom-40 left-1/3 w-[560px] h-[560px] rounded-full bg-indigo-600/20 blur-[150px]" />
      </div>

      <Navbar onAuthAction={onGetStarted} />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-24 space-y-24">
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass text-xs text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>
              Розумна база знань нового покоління (RAG + Vector Search)
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.1]">
            Спілкуйся зі своїми{" "}
            <span className="bg-gradient-to-r from-purple-300 via-fuchsia-400 to-indigo-300 bg-clip-text text-transparent">
              документами
            </span>{" "}
            як з експертом
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Завантажуй PDF, конспекти чи технічну документацію у власні робочі
            простори. DocuMind AI миттєво знаходить потрібні факти та відповідає
            з точними посиланнями на джерела.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onGetStarted("register")}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 font-medium text-sm text-white shadow-xl shadow-purple-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Створити робочий простір</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onGetStarted("login")}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl liquid-glass liquid-glass-hover font-medium text-sm text-zinc-200 cursor-pointer"
            >
              У мене вже є акаунт
            </button>
          </div>

          <div className="pt-10 text-left">
            <div className="liquid-glass rounded-3xl p-5 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/70" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/70" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/70" />
                  <span className="ml-2 text-xs text-zinc-400 font-mono">
                    Workspace: Architecture_Docs
                  </span>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                  3 PDF індексовано
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-purple-600/30 border border-purple-400/30 text-sm text-zinc-100 max-w-md">
                    Які ліміти на розмір файлу та таймаути черги вказані в
                    специфікації?
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Cat className="w-4 h-4 text-white" />
                  </div>
                  <div className="space-y-2.5 max-w-2xl">
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      Згідно з технічною специфікацією, максимальний розмір
                      одного PDF-документа становить{" "}
                      <span className="text-purple-300 font-semibold">
                        25 МБ
                      </span>
                      , а таймаут фонового воркера на індексацію одного файлу
                      обмежений 120 секундами.
                    </p>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-purple-300">
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        Джерело: System_Requirements_v2.pdf • стор. 14
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Створено для швидкої роботи зі знаннями
            </h2>
            <p className="text-sm text-zinc-400">
              Без зайвого шуму — тільки твої файли, векторний пошук та точні
              відповіді
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="liquid-glass liquid-glass-hover rounded-3xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold">Ізольовані Workspaces</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Розділяй документи по проєктах, навчанню чи командах. AI шукає
                контекст строго в межах обраного робочого простору.
              </p>
            </div>

            <div className="liquid-glass liquid-glass-hover rounded-3xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/30 flex items-center justify-center text-fuchsia-300">
                <Quote className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold">Відповіді з цитатами</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Жодних вигадок: кожна теза підкріплена конкретним фрагментом і
                назвою документа з твоєї бази знань.
              </p>
            </div>

            <div className="liquid-glass liquid-glass-hover rounded-3xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold">Асинхронна обробка</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Великі PDF індексуються у фоновій черзі без зависання інтерфейсу
                — можна одразу продовжувати роботу.
              </p>
            </div>
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-8 sm:p-10">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-purple-400 font-semibold text-sm">
                <UploadCloud className="w-5 h-5" />
                <span>Крок 01</span>
              </div>
              <h4 className="text-base font-semibold">Завантаж матеріали</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Перетягни PDF, Markdown або TXT файли у свій Workspace. Система
                автоматично розіб’є їх на семантичні фрагменти.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-fuchsia-400 font-semibold text-sm">
                <MessageSquare className="w-5 h-5" />
                <span>Крок 02</span>
              </div>
              <h4 className="text-base font-semibold">Задай питання в чаті</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Пиши природною мовою — векторний пошук Qdrant миттєво знайде
                найбільш релевантні абзаци серед десятків сторінок.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-indigo-400 font-semibold text-sm">
                <Sparkles className="w-5 h-5" />
                <span>Крок 03</span>
              </div>
              <h4 className="text-base font-semibold">
                Отримай точний результат
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                AI згенерує структуровану відповідь у реальному часі та вкаже
                першоджерело, з якого взято інформацію.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
