import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import { getTreeNodes, getTreeEdges, getInvalidEdges } from "../../store/selectors";
import { isValidTransition } from "../../validation/transitions";
import { NODE_COLORS, LANGUAGE_PREFIXES } from "../../constants";
import { useToast } from "../shared/ToastContext";
import NodeDetail from "../TreeView/NodeDetail";
import type { NodeCategory, NodeData } from "../../types";

const COLUMNS: NodeCategory[] = ["action", "belief", "constraint"];

const COLUMN_LABELS: Record<NodeCategory, string> = {
  action: "Action",
  belief: "Belief",
  constraint: "Constraint",
};

// NOTE: If total cards exceed 100, virtualization (e.g. react-window) would be
// needed for smooth scrolling performance. Not implemented for the current scale.

interface EdgeLineData {
  id: string;
  color: string;
  isWrapAround: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  belowY?: number;
}

export default function ColumnView() {
  const { showToast } = useToast();
  const store = useProjectStore;
  const activeTreeId = useProjectStore((s) => s.project?.activeTreeId);
  const nodes = useProjectStore((s) =>
    activeTreeId ? getTreeNodes(s, activeTreeId) : []
  );
  const edges = useProjectStore((s) =>
    activeTreeId ? getTreeEdges(s, activeTreeId) : []
  );
  const invalidEdgeSet = useProjectStore((s) => {
    if (!activeTreeId) return new Set<string>();
    return new Set(getInvalidEdges(s, activeTreeId).map((e) => e.id));
  });
  const chainLinks = useProjectStore((s) => s.chainLinks);
  const trees = useProjectStore((s) => s.trees);
  const selectedNodeId = useProjectStore((s) => s.selectedNodeId);

  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const containerRef = useRef<HTMLDivElement>(null);
  const [resizeCount, setResizeCount] = useState(0);
  const [edgeLines, setEdgeLines] = useState<EdgeLineData[]>([]);

  // Group nodes by type, preserving creation order (array order from store)
  const groupedNodes = useMemo(() => {
    const groups: Record<NodeCategory, NodeData[]> = {
      action: [],
      belief: [],
      constraint: [],
    };
    for (const node of nodes) {
      groups[node.type].push(node);
    }
    return groups;
  }, [nodes]);

  const setCardRef = useCallback(
    (nodeId: string, el: HTMLDivElement | null) => {
      if (el) {
        cardRefs.current.set(nodeId, el);
      } else {
        cardRefs.current.delete(nodeId);
      }
    },
    []
  );

  // Recalculate edge positions on container resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      setResizeCount((c) => c + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Calculate SVG edge line positions after render
  useEffect(() => {
    const container = containerRef.current;
    if (!container || edges.length === 0) {
      setEdgeLines([]);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const lines: EdgeLineData[] = [];

    for (const edge of edges) {
      const sourceEl = cardRefs.current.get(edge.sourceNodeId);
      const targetEl = cardRefs.current.get(edge.targetNodeId);
      if (!sourceEl || !targetEl) continue;

      const sourceRect = sourceEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      const sourceNode = nodes.find((n) => n.id === edge.sourceNodeId);
      const targetNode = nodes.find((n) => n.id === edge.targetNodeId);

      const isInvalid = invalidEdgeSet.has(edge.id);
      const isWrapAround =
        !isInvalid &&
        sourceNode?.type === "constraint" &&
        targetNode?.type === "action";

      let color = "#6B7280"; // dark gray for valid forward edges
      if (isInvalid) {
        color = "#EC4899"; // pink for invalid edges
      } else if (isWrapAround) {
        color = "#3B82F6"; // blue for wrap-around
      }

      if (isWrapAround) {
        // Wrap-around: bottom-center of source → curve below → bottom-center of target
        const sx =
          sourceRect.left + sourceRect.width / 2 - containerRect.left;
        const sy = sourceRect.bottom - containerRect.top;
        const tx =
          targetRect.left + targetRect.width / 2 - containerRect.left;
        const ty = targetRect.bottom - containerRect.top;
        const belowY = Math.max(sy, ty) + 40;

        lines.push({
          id: edge.id,
          color,
          isWrapAround: true,
          x1: sx,
          y1: sy,
          x2: tx,
          y2: ty,
          belowY,
        });
      } else {
        // Forward: right-center of source → left-center of target
        lines.push({
          id: edge.id,
          color,
          isWrapAround: false,
          x1: sourceRect.right - containerRect.left,
          y1: sourceRect.top + sourceRect.height / 2 - containerRect.top,
          x2: targetRect.left - containerRect.left,
          y2: targetRect.top + targetRect.height / 2 - containerRect.top,
        });
      }
    }

    setEdgeLines(lines);
  }, [edges, nodes, invalidEdgeSet, resizeCount]);

  // --- Drag and drop ---

  const handleDragStart = useCallback(
    (e: React.DragEvent, nodeId: string) => {
      e.dataTransfer.setData("text/plain", nodeId);
      e.dataTransfer.effectAllowed = "move";
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetType: NodeCategory) => {
      e.preventDefault();
      const nodeId = e.dataTransfer.getData("text/plain");
      if (!nodeId || !activeTreeId) return;

      const node = store.getState().nodes.find((n) => n.id === nodeId);
      if (!node || node.type === targetType) return;

      store.getState().reclassifyNode(nodeId, targetType);

      // Check edges connected to the reclassified node for newly invalid transitions
      const state = store.getState();
      const connectedEdges = state.edges.filter(
        (ed) =>
          ed.treeId === activeTreeId &&
          (ed.sourceNodeId === nodeId || ed.targetNodeId === nodeId)
      );
      const invalidCount = connectedEdges.filter((ed) => {
        const src = state.nodes.find((n) => n.id === ed.sourceNodeId);
        const tgt = state.nodes.find((n) => n.id === ed.targetNodeId);
        if (!src || !tgt) return true;
        return !isValidTransition(src.type, tgt.type);
      }).length;

      if (invalidCount > 0) {
        showToast(
          `${invalidCount} edge${invalidCount > 1 ? "s" : ""} became invalid after reclassification.`,
          "warning"
        );
      }
    },
    [activeTreeId, store, showToast]
  );

  // --- Selection ---

  const handleCardClick = useCallback(
    (nodeId: string) => {
      store.getState().setSelectedNode(nodeId);
    },
    [store]
  );

  const handlePaneClick = useCallback(() => {
    store.getState().setSelectedNode(null);
  }, [store]);

  if (!activeTreeId) {
    return (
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
          Select a tree to view columns.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      <div
        style={{ flex: 1, minWidth: 0, overflow: "auto" }}
        onClick={handlePaneClick}
      >
        <div
          ref={containerRef}
          style={{
            position: "relative",
            display: "flex",
            minHeight: "100%",
            paddingBottom: 60,
          }}
        >
          {/* Three columns */}
          {COLUMNS.map((type) => {
            const colors = NODE_COLORS[type];
            return (
              <div
                key={type}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  borderRight:
                    type !== "constraint" ? "1px solid #E5E7EB" : undefined,
                }}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, type)}
              >
                {/* Column header */}
                <div
                  style={{
                    background: colors.border,
                    color: "white",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "8px 12px",
                    textAlign: "center",
                    flexShrink: 0,
                  }}
                >
                  {COLUMN_LABELS[type]}
                </div>

                {/* Cards */}
                <div
                  style={{
                    flex: 1,
                    padding: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  {groupedNodes[type].map((node) => (
                    <NodeCard
                      key={node.id}
                      node={node}
                      isSelected={node.id === selectedNodeId}
                      chainLinks={chainLinks}
                      trees={trees}
                      onRef={(el) => setCardRef(node.id, el)}
                      onDragStart={handleDragStart}
                      onClick={handleCardClick}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* SVG edge overlay */}
          <svg
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            {edgeLines.map((line) => {
              if (line.isWrapAround && line.belowY != null) {
                // Wrap-around: cubic bezier curving below both cards
                return (
                  <path
                    key={line.id}
                    d={`M ${line.x1} ${line.y1} C ${line.x1} ${line.belowY}, ${line.x2} ${line.belowY}, ${line.x2} ${line.y2}`}
                    fill="none"
                    stroke={line.color}
                    strokeWidth={2}
                  />
                );
              }
              // Forward edge: smooth cubic bezier left-to-right
              const dx = line.x2 - line.x1;
              return (
                <path
                  key={line.id}
                  d={`M ${line.x1} ${line.y1} C ${line.x1 + dx * 0.4} ${line.y1}, ${line.x2 - dx * 0.4} ${line.y2}, ${line.x2} ${line.y2}`}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* NodeDetail panel works in Column View too */}
      <NodeDetail />
    </div>
  );
}

// ---------- Node Card ----------

function NodeCard({
  node,
  isSelected,
  chainLinks,
  trees,
  onRef,
  onDragStart,
  onClick,
}: {
  node: NodeData;
  isSelected: boolean;
  chainLinks: { id: string; sourceNodeId: string; targetTreeId: string }[];
  trees: { id: string; name: string }[];
  onRef: (el: HTMLDivElement | null) => void;
  onDragStart: (e: React.DragEvent, nodeId: string) => void;
  onClick: (nodeId: string) => void;
}) {
  const colors = NODE_COLORS[node.type];
  const isStopped = node.stopped !== null;
  const hasWarnings = node.warnings.length > 0;

  // Chain link target name for constraint cards
  let chainLinkTargetName: string | undefined;
  if (node.type === "constraint") {
    const link = chainLinks.find((cl) => cl.sourceNodeId === node.id);
    if (link) {
      const targetTree = trees.find((t) => t.id === link.targetTreeId);
      chainLinkTargetName = targetTree?.name;
    }
  }

  return (
    <div
      ref={onRef}
      draggable
      onDragStart={(e) => onDragStart(e, node.id)}
      onClick={(e) => {
        e.stopPropagation();
        onClick(node.id);
      }}
      style={{
        background: colors.bg,
        border: `2px ${isStopped ? "dashed" : "solid"} ${isSelected ? "#1D4ED8" : colors.border}`,
        borderRadius: 6,
        padding: 10,
        cursor: "grab",
        opacity: isStopped ? 0.6 : 1,
        position: "relative",
        boxShadow: isSelected ? "0 0 0 2px #93C5FD" : undefined,
      }}
    >
      {/* Language prefix */}
      <div
        style={{
          fontSize: 11,
          color: colors.prefix,
          fontWeight: 500,
          marginBottom: 4,
        }}
      >
        {LANGUAGE_PREFIXES[node.type]}
      </div>

      {/* Node text */}
      <div
        style={{
          fontSize: 13,
          color: colors.text,
          lineHeight: 1.4,
          wordBreak: "break-word",
        }}
      >
        {node.text || (
          <span style={{ color: "#9CA3AF", fontStyle: "italic" }}>
            Empty
          </span>
        )}
      </div>

      {/* Badges */}
      {(hasWarnings || chainLinkTargetName) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            marginTop: 6,
          }}
        >
          {hasWarnings && (
            <span
              title={node.warnings.join("\n")}
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#F59E0B",
                display: "inline-block",
                flexShrink: 0,
              }}
            />
          )}

          {chainLinkTargetName && (
            <span
              style={{
                fontSize: 10,
                background: "#EF4444",
                color: "white",
                padding: "1px 6px",
                borderRadius: 3,
                fontWeight: 500,
              }}
            >
              {"\u2192"} {chainLinkTargetName}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
