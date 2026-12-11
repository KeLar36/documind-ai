import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FolderPlus,
  Layers,
  Sparkles,
  Loader2,
  MessageSquare,
  FileText,
  FolderKanban,
  X,
} from "lucide-react";
import { AmbientBackground } from "@/shared/ui/AmbientBackground";
import { Navbar } from "@/widgets/navbar/ui/Navbar";
import { Footer } from "@/widgets/footer/ui/Footer";
import { WorkspaceSidebar } from "@/widgets/workspace-sidebar/ui/WorkspaceSidebar";
import { workspaceApi } from "@/entities/workspace/api/workspaceApi";
import { useWorkspaceStore } from "@/entities/workspace/model/workspaceStore";
import { WorkspaceDocuments } from "@/widgets/workspace-documents/ui/WorkspaceDocuments";
import { WorkspaceChat } from "@/widgets/workspace-chat";

interface DashboardPageProps {
  onLogout: () => void;
}

export function DashboardPage({ onLogout }: DashboardPageProps) {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspaceStore();
  const [quickName, setQuickName] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "documents">("chat");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const { data: workspaces = [], isLoading } = useQuery({
    queryKey: ["workspaces"],
    queryFn: workspaceApi.getAll,
  });

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  const quickCreateMutation = useMutation({
    mutationFn: workspaceApi.create,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setActiveWorkspaceId(created.id);
      setQuickName("");
    },
  });

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickName.trim().length < 2) return;
    quickCreateMutation.mutate({ name: quickName.trim() });
  };

  const isChatMode = Boolean(activeWorkspace && activeTab === "chat");

  return (
    <div
      className={`relative bg-[#07050f] text-zinc-100 flex flex-col ${
        isChatMode ? "h-dvh overflow-hidden" : "min-h-screen overflow-x-hidden"
      }`}
    >
      <AmbientBackground />
      <Navbar onLogout={onLogout} />

      {/* Мобільна шторка (Drawer) для робочих просторів */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div
            className="relative z-10 w-[85%] max-w-xs h-full bg-[#0d0a1a] border-r border-white/10 p-4 flex flex-col gap-3 overflow-y-auto shadow-2xl"
            onClick={(e) => {
              // Автоматично закриваємо шторку після кліку на елемент списку просторів
              if ((e.target as HTMLElement).closest("[data-workspace-item]")) {
                setIsMobileSidebarOpen(false);
              }
            }}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Робочі простори
              </span>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="p-1.5 rounded-xl bg-white/[0.05] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <WorkspaceSidebar />
          </div>
        </div>
      )}

      <main
        className={`relative z-10 flex-1 max-w-6xl w-full mx-auto flex flex-col lg:flex-row gap-6 ${
          isChatMode
            ? "min-h-0 px-0 sm:px-4 lg:px-0 pt-7 sm:pt-24 pb-0 sm:py-4 lg:py-6"
            : "px-3 sm:px-4 lg:px-0 py-4 sm:py-6"
        }`}
      >
        {/* На десктопі сайдбар завжди видимий, на мобілці показуємо лише коли ще не обрано воркспейс */}
        <div className={activeWorkspace ? "hidden lg:block shrink-0" : "block"}>
          <WorkspaceSidebar />
        </div>

        <section
          className={`flex-1 flex flex-col ${
            isChatMode
              ? "min-h-0 overflow-hidden bg-transparent sm:liquid-glass rounded-none sm:rounded-3xl p-0 sm:p-6 lg:p-7"
              : "liquid-glass rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7"
          }`}
        >
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center text-purple-400">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
          ) : !activeWorkspace ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto py-8 sm:py-12 space-y-5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-400">
                <Layers className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-bold">
                  Немає активного робочого простору
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Створи новий простір, щоб завантажувати туди документи та
                  спілкуватися з AI по їх контексту.
                </p>
              </div>

              <form onSubmit={handleQuickCreate} className="w-full flex gap-2">
                <input
                  type="text"
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="Наприклад: Конспекти з архітектури"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm focus:outline-none focus:border-purple-400"
                />
                <button
                  type="submit"
                  disabled={
                    quickCreateMutation.isPending || quickName.trim().length < 2
                  }
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 disabled:opacity-40 text-sm font-medium text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Створити</span>
                </button>
              </form>
            </div>
          ) : (
            <div
              className={`flex flex-col ${
                isChatMode
                  ? "flex-1 min-h-0 gap-0 sm:gap-4"
                  : "space-y-4 sm:space-y-6"
              }`}
            >
              {/* Компактна шапка воркспейсу */}
              <div
                className={`shrink-0 flex items-center justify-between gap-2 border-b border-white/10 ${
                  isChatMode
                    ? "px-3 py-2.5 sm:px-0 sm:pt-0 sm:pb-4 bg-white/[0.02] sm:bg-transparent"
                    : "pb-3.5 sm:pb-4"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setIsMobileSidebarOpen(true)}
                    title="Робочі простори"
                    className="lg:hidden p-2 rounded-xl bg-purple-500/15 border border-purple-400/30 text-purple-300 hover:bg-purple-500/25 shrink-0 cursor-pointer"
                  >
                    <FolderKanban className="w-4 h-4" />
                  </button>

                  <div className="min-w-0">
                    <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-purple-400 mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Активний робочий простір</span>
                    </div>
                    <h1 className="text-base sm:text-2xl font-bold truncate">
                      {activeWorkspace.name}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl sm:rounded-2xl bg-white/[0.04] border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab("chat")}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl text-xs font-medium transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                      activeTab === "chat"
                        ? "bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-600/20"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Чат</span>
                    <span className="opacity-75">
                      ({activeWorkspace._count.chatSessions})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("documents")}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl text-xs font-medium transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                      activeTab === "documents"
                        ? "bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-600/20"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline sm:inline">
                      Документи
                    </span>
                    <span className="opacity-75">
                      ({activeWorkspace._count.documents})
                    </span>
                  </button>
                </div>
              </div>

              {activeTab === "chat" ? (
                <WorkspaceChat workspaceId={activeWorkspace.id} />
              ) : (
                <WorkspaceDocuments workspaceId={activeWorkspace.id} />
              )}
            </div>
          )}
        </section>
      </main>

      {!isChatMode && <Footer />}
    </div>
  );
}
