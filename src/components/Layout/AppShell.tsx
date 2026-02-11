import { useState, useCallback } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import Sidebar from "./Sidebar";
import Toolbar from "./Toolbar";
import TreeCanvas from "../TreeView/TreeCanvas";
import ColumnView from "../ColumnView/ColumnView";
import ChainView from "../ChainView/ChainView";
import NoiseBin from "../NoiseBin/NoiseBin";

export default function AppShell() {
  const store = useProjectStore;
  const project = useProjectStore((s) => s.project);
  const activeView = useProjectStore((s) => s.activeView);
  const activeTreeId = useProjectStore((s) => s.project?.activeTreeId);

  useKeyboardShortcuts();

  // Create project form state
  const [projectName, setProjectName] = useState("");

  const createProject = useCallback(() => {
    const trimmed = projectName.trim();
    if (!trimmed) return;
    store.getState().createProject(trimmed);
    setProjectName("");
  }, [projectName, store]);

  // No project — show create project form
  if (!project) {
    return (
      <div
        style={{
          width: "100vw",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F9FAFB",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 600,
              marginBottom: 16,
              color: "#111827",
            }}
          >
            Decision-Tree Thinking
          </h1>
          <p style={{ fontSize: 14, color: "#6B7280", marginBottom: 24 }}>
            Create a project to get started
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createProject();
              }}
              placeholder="Project name"
              style={{
                padding: "8px 12px",
                fontSize: 14,
                border: "1px solid #D1D5DB",
                borderRadius: 6,
                outline: "none",
                width: 200,
              }}
              autoFocus
            />
            <button
              onClick={createProject}
              disabled={!projectName.trim()}
              style={{
                padding: "8px 16px",
                fontSize: 14,
                fontWeight: 500,
                background: projectName.trim() ? "#3B82F6" : "#D1D5DB",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: projectName.trim() ? "pointer" : "default",
              }}
            >
              Create
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main layout
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100vw",
        height: "100vh",
      }}
    >
      <Toolbar />
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <Sidebar />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, minHeight: 0 }}>
            {activeView === "chain" ? (
              <ChainView />
            ) : !activeTreeId ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  background: "#F9FAFB",
                }}
              >
                <p style={{ color: "#9CA3AF", fontSize: 14 }}>
                  Create a tree to begin.
                </p>
              </div>
            ) : activeView === "tree" ? (
              <TreeCanvas />
            ) : activeView === "column" ? (
              <ColumnView />
            ) : null}
          </div>
          <NoiseBin />
        </div>
      </div>
    </div>
  );
}
