import { useRef, useCallback, useState } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import { NODE_COLORS } from "../../constants";
import { exportProject, importProject } from "../../lib/exportImport";
import { useToast } from "../shared/ToastContext";
import { viewportRef } from "../../lib/viewportRef";
import type { NodeCategory, ViewMode } from "../../types";

const NODE_BUTTONS: { type: NodeCategory; label: string }[] = [
  { type: "action", label: "A" },
  { type: "belief", label: "B" },
  { type: "constraint", label: "C" },
];

const VIEW_BUTTONS: { view: ViewMode; label: string }[] = [
  { view: "tree", label: "Tree" },
  { view: "column", label: "Column" },
  { view: "chain", label: "Chain" },
];

export default function Toolbar() {
  const store = useProjectStore;
  const activeView = useProjectStore((s) => s.activeView);
  const activeTreeId = useProjectStore((s) => s.project?.activeTreeId);
  const hasProject = useProjectStore((s) => !!s.project);
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showHelp, setShowHelp] = useState(false);

  const canCreateNode = activeView === "tree" && !!activeTreeId;

  const createNode = useCallback(
    (type: NodeCategory) => {
      if (!activeTreeId) return;
      let position = { x: 0, y: 0 };
      if (viewportRef.screenToFlowPosition) {
        position = viewportRef.screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
      }
      const nodeId = store.getState().createNode(activeTreeId, type, position);
      store.getState().setSelectedNode(nodeId);
    },
    [activeTreeId, store]
  );

  const handleExport = useCallback(() => {
    try {
      const state = store.getState();
      exportProject(state);
      showToast("Project exported.", "success");
    } catch {
      showToast("Export failed.", "error");
    }
  }, [store, showToast]);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const data = await importProject(file);
        store.getState().loadProject(data);
        showToast(`Project imported: ${data.project.name}`, "success");
      } catch (err) {
        showToast(
          `Import failed: ${err instanceof Error ? err.message : "Unknown error"}`,
          "error"
        );
      }
      e.target.value = "";
    },
    [store, showToast]
  );

  const handleViewChange = useCallback(
    (view: ViewMode) => {
      store.getState().setActiveView(view);
    },
    [store]
  );

  return (
    <>
      <div
        style={{
          height: 48,
          borderBottom: "1px solid #E5E7EB",
          display: "flex",
          alignItems: "center",
          padding: "0 12px",
          background: "white",
          flexShrink: 0,
          gap: 8,
        }}
      >
        {/* Left: Node creation buttons */}
        <div style={{ display: "flex", gap: 4 }}>
          {NODE_BUTTONS.map(({ type, label }) => (
            <button
              key={type}
              onClick={() => createNode(type)}
              disabled={!canCreateNode}
              title={`Create ${type} node`}
              style={{
                width: 32,
                height: 32,
                borderRadius: 4,
                border: "none",
                background: canCreateNode
                  ? NODE_COLORS[type].border
                  : "#E5E7EB",
                color: "white",
                fontWeight: 700,
                fontSize: 14,
                cursor: canCreateNode ? "pointer" : "default",
                opacity: canCreateNode ? 1 : 0.5,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Separator */}
        <div style={{ width: 1, height: 24, background: "#E5E7EB" }} />

        {/* Center: View toggle */}
        <div
          style={{
            display: "flex",
            gap: 2,
            flex: 1,
            justifyContent: "center",
          }}
        >
          {VIEW_BUTTONS.map(({ view, label }) => (
            <button
              key={view}
              onClick={() => handleViewChange(view)}
              disabled={!hasProject}
              style={{
                padding: "4px 12px",
                fontSize: 12,
                fontWeight: activeView === view ? 600 : 400,
                border: "none",
                borderRadius: 4,
                background: activeView === view ? "#3B82F6" : "transparent",
                color: activeView === view ? "white" : "#6B7280",
                cursor: hasProject ? "pointer" : "default",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Separator */}
        <div style={{ width: 1, height: 24, background: "#E5E7EB" }} />

        {/* Right: Export, Import, Help */}
        <div style={{ display: "flex", gap: 4 }}>
          <button
            onClick={handleExport}
            disabled={!hasProject}
            title="Export project"
            style={{
              padding: "4px 10px",
              fontSize: 12,
              border: "1px solid #D1D5DB",
              borderRadius: 4,
              background: "white",
              cursor: hasProject ? "pointer" : "default",
              color: hasProject ? "#374151" : "#9CA3AF",
            }}
          >
            Export
          </button>
          <button
            onClick={handleImport}
            title="Import project"
            style={{
              padding: "4px 10px",
              fontSize: 12,
              border: "1px solid #D1D5DB",
              borderRadius: 4,
              background: "white",
              cursor: "pointer",
              color: "#374151",
            }}
          >
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
          <button
            onClick={() => setShowHelp(true)}
            title="Help"
            style={{
              padding: "4px 10px",
              fontSize: 12,
              border: "1px solid #D1D5DB",
              borderRadius: 4,
              background: "white",
              cursor: "pointer",
              color: "#374151",
            }}
          >
            ?
          </button>
        </div>
      </div>

      {/* Help modal */}
      {showHelp && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
          onClick={() => setShowHelp(false)}
        >
          <div
            style={{
              background: "white",
              borderRadius: 8,
              padding: 24,
              maxWidth: 500,
              maxHeight: "80vh",
              overflow: "auto",
              boxShadow: "0 4px 24px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
              Decision-Tree Thinking
            </h2>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: "#374151" }}>
              <p style={{ fontWeight: 500 }}>One node = one sentence.</p>
              <p style={{ marginTop: 8 }}>
                Every node must be one of three types:
              </p>
              <ul style={{ paddingLeft: 20, margin: "4px 0" }}>
                <li>
                  <strong>Action</strong> &mdash; &ldquo;I will&nbsp;...&rdquo;
                </li>
                <li>
                  <strong>Belief</strong> &mdash; &ldquo;If I do that,
                  then&nbsp;...&rdquo;
                </li>
                <li>
                  <strong>Constraint</strong> &mdash; &ldquo;This cannot proceed
                  unless&nbsp;...&rdquo;
                </li>
              </ul>
              <p style={{ marginTop: 8 }}>
                <strong>Transitions:</strong> Action &rarr; Belief &rarr;
                Constraint &rarr; Action (repeating cycle).
              </p>
              <p style={{ marginTop: 8 }}>
                <strong>Stop when:</strong> the next step is emotional, requires
                guessing psychology, or the constraint is factual/verifiable.
              </p>
              <p style={{ marginTop: 8, fontWeight: 500 }}>Keyboard shortcuts</p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "auto 1fr",
                  gap: "2px 12px",
                  fontSize: 12,
                  marginTop: 4,
                }}
              >
                <kbd>A</kbd><span>Create Action node</span>
                <kbd>B</kbd><span>Create Belief node</span>
                <kbd>C</kbd><span>Create Constraint node</span>
                <kbd>Del</kbd><span>Discard selected node</span>
                <kbd>S</kbd><span>Toggle stopped</span>
                <kbd>1 / 2 / 3</kbd><span>Tree / Column / Chain view</span>
                <kbd>Tab</kbd><span>Cycle trees</span>
                <kbd>Esc</kbd><span>Deselect</span>
              </div>
            </div>
            <button
              onClick={() => setShowHelp(false)}
              style={{
                marginTop: 16,
                padding: "6px 16px",
                fontSize: 13,
                border: "1px solid #D1D5DB",
                borderRadius: 4,
                background: "white",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
