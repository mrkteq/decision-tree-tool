import { useMemo, useCallback } from "react";
import ReactFlow, {
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
  ReactFlowProvider,
} from "reactflow";
import type { Node, Edge, NodeProps } from "reactflow";
import "reactflow/dist/style.css";
import dagre from "dagre";
import { useProjectStore } from "../../store/useProjectStore";
import { computeTreeStatus } from "../../validation/treeStatus";
import { STATUS_COLORS } from "../../constants";
import type { NodeCategory, TreeStatus } from "../../types";

const CARD_WIDTH = 280;
const CARD_HEIGHT = 120;

const ENTRY_LABELS: Record<NodeCategory, string> = {
  action: "Action",
  belief: "Belief",
  constraint: "Constraint",
};

// ---------- TreeCard custom node ----------

interface TreeCardData {
  treeName: string;
  status: TreeStatus;
  nodeCount: number;
  entryPoint: NodeCategory;
  treeId: string;
}

function TreeCardNode({ data }: NodeProps<TreeCardData>) {
  const store = useProjectStore;

  const handleClick = useCallback(() => {
    store.getState().setActiveTree(data.treeId);
    store.getState().setActiveView("tree");
  }, [data.treeId, store]);

  return (
    <div
      onClick={handleClick}
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        background: "white",
        border: "1px solid #D1D5DB",
        borderRadius: 8,
        padding: 16,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      }}
    >
      {/* Top: name + status */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: STATUS_COLORS[data.status],
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: "#111827",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {data.treeName}
        </span>
      </div>

      {/* Bottom: metadata */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 12,
          color: "#6B7280",
        }}
      >
        <span>{data.nodeCount} node{data.nodeCount !== 1 ? "s" : ""}</span>
        <span
          style={{
            background: "#F3F4F6",
            padding: "2px 8px",
            borderRadius: 4,
            fontSize: 11,
            fontWeight: 500,
          }}
        >
          Entry: {ENTRY_LABELS[data.entryPoint]}
        </span>
      </div>
    </div>
  );
}

const nodeTypes = { treeCard: TreeCardNode } as const;

// ---------- Dagre layout ----------

function computeLayout(
  nodes: Node[],
  edges: Edge[]
): Node[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", ranksep: 80, nodesep: 60 });

  for (const node of nodes) {
    g.setNode(node.id, { width: CARD_WIDTH, height: CARD_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - CARD_WIDTH / 2,
        y: pos.y - CARD_HEIGHT / 2,
      },
    };
  });
}

// ---------- ChainView inner ----------

function ChainViewInner() {
  const trees = useProjectStore((s) => s.trees);
  const chainLinks = useProjectStore((s) => s.chainLinks);
  const allNodes = useProjectStore((s) => s.nodes);
  const allEdges = useProjectStore((s) => s.edges);

  // Build ReactFlow nodes from trees
  const rfNodes: Node[] = useMemo(() => {
    return trees.map((tree) => {
      const treeNodes = allNodes.filter((n) => n.treeId === tree.id);
      const treeEdges = allEdges.filter((e) => e.treeId === tree.id);
      const treeStatus = computeTreeStatus(treeNodes, treeEdges);

      return {
        id: tree.id,
        type: "treeCard",
        position: { x: 0, y: 0 }, // will be set by dagre
        data: {
          treeName: tree.name,
          status: treeStatus,
          nodeCount: treeNodes.length,
          entryPoint: tree.entryPoint,
          treeId: tree.id,
        } satisfies TreeCardData,
      };
    });
  }, [trees, allNodes, allEdges]);

  // Build ReactFlow edges from chain links
  const rfEdges: Edge[] = useMemo(() => {
    return chainLinks.map((link) => {
      // Find the source constraint node's text for the edge label
      const sourceNode = allNodes.find((n) => n.id === link.sourceNodeId);
      const labelText = sourceNode?.text
        ? sourceNode.text.length > 50
          ? sourceNode.text.slice(0, 50) + "\u2026"
          : sourceNode.text
        : "";

      return {
        id: link.id,
        source: link.sourceTreeId,
        target: link.targetTreeId,
        type: "smoothstep",
        animated: false,
        label: labelText || undefined,
        labelStyle: { fontSize: 11, fill: "#6B7280" },
        labelBgStyle: { fill: "white", fillOpacity: 0.9 },
        labelBgPadding: [6, 4] as [number, number],
        labelBgBorderRadius: 4,
        style: {
          stroke: "#6B7280",
          strokeWidth: 1.5,
          strokeDasharray: "6 3",
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#6B7280" },
      };
    });
  }, [chainLinks, allNodes]);

  // Apply dagre layout
  const layoutNodes = useMemo(
    () => (rfNodes.length > 0 ? computeLayout(rfNodes, rfEdges) : []),
    [rfNodes, rfEdges]
  );

  if (trees.length === 0) {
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
          No trees in this project.
        </p>
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={layoutNodes}
      edges={rfEdges}
      nodeTypes={nodeTypes}
      fitView
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      panOnDrag
      zoomOnScroll
      deleteKeyCode={null}
    >
      <Background variant={BackgroundVariant.Dots} gap={16} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

// ---------- ChainView wrapper ----------

export default function ChainView() {
  return (
    <ReactFlowProvider>
      <ChainViewInner />
    </ReactFlowProvider>
  );
}
