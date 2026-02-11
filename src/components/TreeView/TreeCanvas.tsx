import { useCallback, useEffect, useMemo, useRef } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlowProvider,
  useReactFlow,
} from "reactflow";
import type { Connection, Edge, NodeChange, Node } from "reactflow";
import "reactflow/dist/style.css";
import { useProjectStore } from "../../store/useProjectStore";
import { getActiveTree, getTreeNodes, getTreeEdges, getInvalidEdges } from "../../store/selectors";
import { getTransitionError, canAddOutgoingEdge, getExpectedTarget } from "../../validation/transitions";
import { ERROR_EDGE_COLOR } from "../../constants";
import { nodeTypes } from "./nodeTypes";
import { useToast } from "../shared/ToastContext";
import { viewportRef } from "../../lib/viewportRef";
import NodeDetail from "./NodeDetail";

function TreeCanvasInner() {
  const { showToast } = useToast();
  const { screenToFlowPosition } = useReactFlow();

  const activeTree = useProjectStore(getActiveTree);
  const treeId = activeTree?.id;

  // Register viewport function for toolbar node creation
  useEffect(() => {
    viewportRef.screenToFlowPosition = screenToFlowPosition;
    return () => {
      viewportRef.screenToFlowPosition = null;
    };
  }, [screenToFlowPosition]);

  const storeNodes = useProjectStore((s) => (treeId ? getTreeNodes(s, treeId) : []));
  const storeEdges = useProjectStore((s) => (treeId ? getTreeEdges(s, treeId) : []));
  const invalidEdgeSet = useProjectStore((s) => {
    if (!treeId) return new Set<string>();
    return new Set(getInvalidEdges(s, treeId).map((e) => e.id));
  });
  const chainLinks = useProjectStore((s) => s.chainLinks);
  const trees = useProjectStore((s) => s.trees);

  const store = useProjectStore;

  // Transform NodeData[] → ReactFlow Node[]
  const rfNodes: Node[] = useMemo(() =>
    storeNodes.map((node) => {
      // For constraint nodes, find chain link target tree name
      let chainLinkTargetName: string | undefined;
      if (node.type === "constraint") {
        const link = chainLinks.find(
          (cl) => cl.sourceNodeId === node.id
        );
        if (link) {
          const targetTree = trees.find((t) => t.id === link.targetTreeId);
          chainLinkTargetName = targetTree?.name;
        }
      }

      return {
        id: node.id,
        type: node.type,
        position: { x: node.positionX, y: node.positionY },
        data: { nodeData: node, chainLinkTargetName },
      };
    }),
    [storeNodes, chainLinks, trees]
  );

  // Transform EdgeData[] → ReactFlow Edge[]
  const rfEdges: Edge[] = useMemo(() =>
    storeEdges.map((edge) => {
      const isInvalid = invalidEdgeSet.has(edge.id);
      return {
        id: edge.id,
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        type: "smoothstep",
        animated: isInvalid,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: isInvalid ? { stroke: ERROR_EDGE_COLOR, strokeWidth: 2 } : undefined,
      };
    }),
    [storeEdges, invalidEdgeSet]
  );

  // --- Connection tracking refs ---
  const connectSourceRef = useRef<string | null>(null);
  const connectHandledRef = useRef(false);

  const onConnectStart = useCallback(
    (_event: React.MouseEvent | React.TouchEvent, params: { nodeId: string | null }) => {
      connectSourceRef.current = params.nodeId;
      connectHandledRef.current = false;
    },
    []
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      connectHandledRef.current = true;

      if (!connection.source || !connection.target || !treeId) return;

      const state = store.getState();
      const sourceNode = state.nodes.find((n) => n.id === connection.source);
      const targetNode = state.nodes.find((n) => n.id === connection.target);

      if (!sourceNode || !targetNode) return;

      const error = getTransitionError(sourceNode.type, targetNode.type);
      if (error) {
        showToast(error, "error");
        return;
      }

      if (!canAddOutgoingEdge(sourceNode, state.edges)) {
        showToast("This node already has an outgoing connection.", "error");
        return;
      }

      store.getState().createEdge(treeId, connection.source, connection.target);
    },
    [treeId, store, showToast]
  );

  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent) => {
      if (connectHandledRef.current) {
        connectSourceRef.current = null;
        return;
      }

      const sourceId = connectSourceRef.current;
      connectSourceRef.current = null;

      if (!sourceId || !treeId) return;

      const state = store.getState();
      const sourceNode = state.nodes.find((n) => n.id === sourceId);
      if (!sourceNode) return;

      if (!canAddOutgoingEdge(sourceNode, state.edges)) return;

      const expectedType = getExpectedTarget(sourceNode.type);

      // Get position from event
      let clientX: number;
      let clientY: number;
      if ("changedTouches" in event) {
        clientX = event.changedTouches[0].clientX;
        clientY = event.changedTouches[0].clientY;
      } else {
        clientX = event.clientX;
        clientY = event.clientY;
      }

      const position = screenToFlowPosition({ x: clientX, y: clientY });

      const newNodeId = store.getState().createNode(treeId, expectedType, position);
      store.getState().createEdge(treeId, sourceId, newNodeId);
      store.getState().setSelectedNode(newNodeId);
    },
    [treeId, store, screenToFlowPosition]
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === "position" && change.dragging === false && change.position) {
          store.getState().updateNodePosition(
            change.id,
            change.position.x,
            change.position.y
          );
        }
      }
    },
    [store]
  );

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      store.getState().setSelectedNode(node.id);
    },
    [store]
  );

  const onPaneClick = useCallback(() => {
    store.getState().setSelectedNode(null);
  }, [store]);

  if (!treeId) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        No tree selected
      </div>
    );
  }

  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          onConnect={onConnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          onNodesChange={onNodesChange}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          defaultEdgeOptions={{
            type: "smoothstep",
            animated: false,
            markerEnd: { type: MarkerType.ArrowClosed },
          }}
          fitView
          snapToGrid
          snapGrid={[16, 16]}
          deleteKeyCode={null}
        >
          <Background variant={BackgroundVariant.Dots} gap={16} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <NodeDetail />
    </div>
  );
}

export default function TreeCanvas() {
  return (
    <ReactFlowProvider>
      <TreeCanvasInner />
    </ReactFlowProvider>
  );
}
