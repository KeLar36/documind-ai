import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FolderKanban,
  Plus,
  Trash2,
  Loader2,
  FileText,
  Check,
  X,
} from "lucide-react";
import { workspaceApi } from "@/entities/workspace/api/workspaceApi";
import { useWorkspaceStore } from "@/entities/workspace/model/workspaceStore";

export function WorkspaceSidebar() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspaceStore();

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const { data: workspaces = [], isLoading } = useQuery({
    queryKey: ["workspaces"],
    queryFn: workspaceApi.getAll,
  });

  useEffect(() => {
    if (workspaces.length === 0) {
      if (activeWorkspaceId !== null) setActiveWorkspaceId(null);
      return;
    }

    const exists = workspaces.some((w) => w.id === activeWorkspaceId);
    if (!activeWorkspaceId || !exists) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  const createMutation = useMutation({
    mutationFn: workspaceApi.create,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      setActiveWorkspaceId(created.id);
      setNewName("");
      setIsCreating(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: workspaceApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) return;
    createMutation.mutate({ name: newName.trim() });
  };

  return (
    <aside className="w-full lg:w-72 shrink-0 liquid-glass rounded-3xl p-4 flex flex-col gap-4 h-fit lg:min-h-[540px]">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Робочі простори
        </span>
        <button
          type="button"
          onClick={() => setIsCreating((prev) => !prev)}
          title="Створити воркспейс"
          className="w-7 h-7 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 flex items-center justify-center text-purple-300 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {isCreating && (
        <form
          onSubmit={handleCreate}
          className="space-y-2 p-2.5 rounded-2xl bg-white/[0.03] border border-white/10"
        >
          <input
            type="text"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Назва простору..."
            maxLength={50}
            className="w-full px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-purple-400"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setNewName("");
              }}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || newName.trim().length < 2}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-xs font-medium text-white cursor-pointer"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>Створити</span>
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="py-10 flex justify-center text-purple-400">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : workspaces.length === 0 ? (
        <div className="py-8 px-2 text-center text-xs text-zinc-500">
          Список порожній. Натисни <span className="text-purple-400">+</span>,
          щоб додати перший простір.
        </div>
      ) : (
        <div className="space-y-1.5">
          {workspaces.map((ws) => {
            const isActive = ws.id === activeWorkspaceId;
            return (
              <div
                key={ws.id}
                onClick={() => setActiveWorkspaceId(ws.id)}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                  isActive
                    ? "bg-purple-600/20 border-purple-400/40 text-white shadow-lg shadow-purple-900/20"
                    : "bg-transparent border-transparent hover:bg-white/[0.04] text-zinc-300"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FolderKanban
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-purple-400" : "text-zinc-500"
                    }`}
                  />
                  <div className="truncate">
                    <div className="text-sm font-medium truncate">
                      {ws.name}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <FileText className="w-3 h-3" />
                      <span>{ws._count.documents} док.</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(ws.id);
                  }}
                  disabled={deleteMutation.isPending}
                  title="Видалити простір"
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
