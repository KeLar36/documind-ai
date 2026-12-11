import { create } from "zustand";

export interface Workspace {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  _count: {
    documents: number;
    chatSessions: number;
  };
}

interface WorkspaceState {
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeWorkspaceId: null,
  setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
}));
