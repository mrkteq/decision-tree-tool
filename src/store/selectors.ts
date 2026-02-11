import type { ProjectStore } from "./useProjectStore";
import type { TreeData, NodeData, EdgeData, NoiseBinItem, TreeStatus } from "../types";
import { computeTreeStatus } from "../validation/treeStatus";
import { isValidTransition } from "../validation/transitions";

export function getActiveTree(state: ProjectStore): TreeData | null {
  if (!state.project?.activeTreeId) return null;
  return state.trees.find((t) => t.id === state.project!.activeTreeId) ?? null;
}

export function getTreeNodes(state: ProjectStore, treeId: string): NodeData[] {
  return state.nodes.filter((n) => n.treeId === treeId);
}

export function getTreeEdges(state: ProjectStore, treeId: string): EdgeData[] {
  return state.edges.filter((e) => e.treeId === treeId);
}

export function getTreeNoiseBin(state: ProjectStore, treeId: string): NoiseBinItem[] {
  return state.noiseBin.filter((item) => item.treeId === treeId);
}

export function getTreeStatus(state: ProjectStore, treeId: string): TreeStatus {
  const nodes = getTreeNodes(state, treeId);
  const edges = getTreeEdges(state, treeId);
  return computeTreeStatus(nodes, edges);
}

export function getInvalidEdges(state: ProjectStore, treeId: string): EdgeData[] {
  const edges = getTreeEdges(state, treeId);
  return edges.filter((edge) => {
    const sourceNode = state.nodes.find((n) => n.id === edge.sourceNodeId);
    const targetNode = state.nodes.find((n) => n.id === edge.targetNodeId);
    if (!sourceNode || !targetNode) return true;
    return !isValidTransition(sourceNode.type, targetNode.type);
  });
}
