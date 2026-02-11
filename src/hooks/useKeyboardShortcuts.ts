import { useEffect } from "react";
import { useProjectStore } from "../store/useProjectStore";
import { viewportRef } from "../lib/viewportRef";
import type { NodeCategory, ViewMode } from "../types";

function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

function getViewportCenter(): { x: number; y: number } {
  if (viewportRef.screenToFlowPosition) {
    return viewportRef.screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
  }
  return { x: 0, y: 0 };
}

export function useKeyboardShortcuts() {
  const store = useProjectStore;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (isInputFocused()) return;

      const state = store.getState();
      const { project, trees, activeView, selectedNodeId } = state;
      if (!project) return;

      const activeTreeId = project.activeTreeId;

      switch (e.key) {
        // --- Node creation (Tree View only) ---
        case "a":
        case "b":
        case "c": {
          if (activeView !== "tree" || !activeTreeId) return;
          const typeMap: Record<string, NodeCategory> = {
            a: "action",
            b: "belief",
            c: "constraint",
          };
          const nodeType = typeMap[e.key];
          const position = getViewportCenter();
          const nodeId = store.getState().createNode(activeTreeId, nodeType, position);
          store.getState().setSelectedNode(nodeId);
          e.preventDefault();
          break;
        }

        // --- Discard selected node ---
        case "Delete":
        case "Backspace": {
          if (!selectedNodeId) return;
          // Confirm then discard
          const node = state.nodes.find((n) => n.id === selectedNodeId);
          if (!node) return;
          const confirmed = window.confirm(
            `Move "${node.text || "(empty)"}" to the noise bin? Connected edges will be removed.`
          );
          if (confirmed) {
            store.getState().moveToNoiseBin(selectedNodeId);
            store.getState().setSelectedNode(null);
          }
          e.preventDefault();
          break;
        }

        // --- Stop selected node ---
        case "s": {
          if (!selectedNodeId) return;
          const node = state.nodes.find((n) => n.id === selectedNodeId);
          if (!node) return;

          if (node.stopped) {
            // Toggle off
            store.getState().clearStopped(selectedNodeId);
          } else {
            // Check for outgoing edges
            const outgoingEdges = state.edges.filter(
              (ed) => ed.sourceNodeId === selectedNodeId
            );
            if (outgoingEdges.length > 0) {
              const confirmed = window.confirm(
                `This node has ${outgoingEdges.length} outgoing connection${outgoingEdges.length > 1 ? "s" : ""}. They must be removed to mark it as stopped. Remove them?`
              );
              if (!confirmed) break;
              for (const edge of outgoingEdges) {
                store.getState().deleteEdge(edge.id);
              }
            }
            store.getState().markStopped(selectedNodeId, "emotional");
          }
          e.preventDefault();
          break;
        }

        // --- Cycle trees ---
        case "Tab": {
          if (trees.length === 0) return;
          e.preventDefault();
          const currentIndex = activeTreeId
            ? trees.findIndex((t) => t.id === activeTreeId)
            : -1;
          const nextIndex = (currentIndex + 1) % trees.length;
          store.getState().setActiveTree(trees[nextIndex].id);
          break;
        }

        // --- View switching ---
        case "1":
        case "2":
        case "3": {
          const viewMap: Record<string, ViewMode> = {
            "1": "tree",
            "2": "column",
            "3": "chain",
          };
          store.getState().setActiveView(viewMap[e.key]);
          e.preventDefault();
          break;
        }

        // --- Deselect / close ---
        case "Escape": {
          if (selectedNodeId) {
            store.getState().setSelectedNode(null);
            e.preventDefault();
          }
          break;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [store]);
}
