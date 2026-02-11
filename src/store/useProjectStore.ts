import { create } from "zustand";
import type {
  ProjectData,
  TreeData,
  NodeData,
  EdgeData,
  ChainLink,
  NoiseBinItem,
  ViewMode,
  NodeCategory,
  StopReason,
  SerializedProject,
} from "../types";
import { generateId } from "../lib/idgen";
import { isValidTransition, canAddOutgoingEdge } from "../validation/transitions";
import { getNodeWarnings } from "../validation/nodeText";

export interface ProjectStore {
  // --- State ---
  project: ProjectData | null;
  trees: TreeData[];
  nodes: NodeData[];
  edges: EdgeData[];
  chainLinks: ChainLink[];
  noiseBin: NoiseBinItem[];
  selectedNodeId: string | null;
  activeView: ViewMode;
  hydrated: boolean;

  // --- Project ---
  createProject: (name: string) => void;
  renameProject: (name: string) => void;
  loadProject: (data: SerializedProject) => void;

  // --- Trees ---
  createTree: (name: string, entryPoint: NodeCategory) => void;
  renameTree: (treeId: string, name: string) => void;
  deleteTree: (treeId: string) => void;
  setActiveTree: (treeId: string) => void;

  // --- Nodes ---
  createNode: (treeId: string, type: NodeCategory, position: { x: number; y: number }) => string;
  updateNodeText: (nodeId: string, text: string) => void;
  updateNodePosition: (nodeId: string, x: number, y: number) => void;
  reclassifyNode: (nodeId: string, newType: NodeCategory) => void;
  markStopped: (nodeId: string, reason: StopReason) => void;
  clearStopped: (nodeId: string) => void;
  moveToNoiseBin: (nodeId: string) => void;
  restoreFromNoiseBin: (itemId: string, treeId: string) => void;
  deleteFromNoiseBin: (itemId: string) => void;
  addDeferredBelief: (actionNodeId: string, text: string) => void;
  removeDeferredBelief: (actionNodeId: string, index: number) => void;
  setSelectedNode: (nodeId: string | null) => void;

  // --- Edges ---
  createEdge: (treeId: string, sourceId: string, targetId: string) => boolean;
  deleteEdge: (edgeId: string) => void;

  // --- Chain Links ---
  createChainLink: (sourceTreeId: string, sourceNodeId: string, targetTreeId: string) => boolean;
  deleteChainLink: (linkId: string) => void;

  // --- View ---
  setActiveView: (view: ViewMode) => void;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  // --- State ---
  project: null,
  trees: [],
  nodes: [],
  edges: [],
  chainLinks: [],
  noiseBin: [],
  selectedNodeId: null,
  activeView: "tree",
  hydrated: false,

  // --- Project ---
  createProject: (name) => {
    const now = Date.now();
    set({
      project: {
        id: generateId(),
        name,
        activeTreeId: null,
        activeView: "tree",
        createdAt: now,
        updatedAt: now,
      },
      trees: [],
      nodes: [],
      edges: [],
      chainLinks: [],
      noiseBin: [],
      selectedNodeId: null,
      activeView: "tree",
    });
  },

  renameProject: (name) => {
    const { project } = get();
    if (!project) return;
    set({
      project: { ...project, name, updatedAt: Date.now() },
    });
  },

  loadProject: (data) => {
    set({
      project: data.project,
      trees: data.trees,
      nodes: data.nodes,
      edges: data.edges,
      chainLinks: data.chainLinks,
      noiseBin: data.noiseBin,
      selectedNodeId: null,
      activeView: data.project.activeView,
      hydrated: true,
    });
  },

  // --- Trees ---
  createTree: (name, entryPoint) => {
    const { project } = get();
    if (!project) return;
    const treeId = generateId();
    set((state) => ({
      trees: [
        ...state.trees,
        { id: treeId, projectId: project.id, name, entryPoint },
      ],
      project: { ...project, activeTreeId: treeId, updatedAt: Date.now() },
    }));
  },

  renameTree: (treeId, name) => {
    set((state) => ({
      trees: state.trees.map((t) =>
        t.id === treeId ? { ...t, name } : t
      ),
    }));
  },

  deleteTree: (treeId) => {
    set((state) => {
      const newTrees = state.trees.filter((t) => t.id !== treeId);
      const newActiveTreeId =
        state.project?.activeTreeId === treeId
          ? (newTrees[0]?.id ?? null)
          : state.project?.activeTreeId ?? null;
      return {
        trees: newTrees,
        nodes: state.nodes.filter((n) => n.treeId !== treeId),
        edges: state.edges.filter((e) => e.treeId !== treeId),
        noiseBin: state.noiseBin.filter((n) => n.treeId !== treeId),
        chainLinks: state.chainLinks.filter(
          (cl) => cl.sourceTreeId !== treeId && cl.targetTreeId !== treeId
        ),
        selectedNodeId:
          state.selectedNodeId &&
          state.nodes.some(
            (n) => n.id === state.selectedNodeId && n.treeId === treeId
          )
            ? null
            : state.selectedNodeId,
        project: state.project
          ? { ...state.project, activeTreeId: newActiveTreeId, updatedAt: Date.now() }
          : null,
      };
    });
  },

  setActiveTree: (treeId) => {
    set((state) => ({
      project: state.project
        ? { ...state.project, activeTreeId: treeId, updatedAt: Date.now() }
        : null,
      selectedNodeId: null,
    }));
  },

  // --- Nodes ---
  createNode: (treeId, type, position) => {
    const id = generateId();
    const node: NodeData = {
      id,
      treeId,
      type,
      text: "",
      positionX: position.x,
      positionY: position.y,
      stopped: null,
      deferredBeliefs: [],
      warnings: [],
    };
    set((state) => ({
      nodes: [...state.nodes, node],
    }));
    return id;
  },

  updateNodeText: (nodeId, text) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const warnings = getNodeWarnings(n.type, text);
        return { ...n, text, warnings };
      }),
    }));
  },

  updateNodePosition: (nodeId, x, y) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, positionX: x, positionY: y } : n
      ),
    }));
  },

  reclassifyNode: (nodeId, newType) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const warnings = getNodeWarnings(newType, n.text);
        return { ...n, type: newType, warnings };
      }),
    }));
  },

  markStopped: (nodeId, reason) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, stopped: reason } : n
      ),
    }));
  },

  clearStopped: (nodeId) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, stopped: null } : n
      ),
    }));
  },

  moveToNoiseBin: (nodeId) => {
    const { nodes } = get();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const noiseBinItem: NoiseBinItem = {
      id: generateId(),
      treeId: node.treeId,
      originalType: node.type,
      text: node.text,
      discardedAt: Date.now(),
    };

    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter(
        (e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId
      ),
      noiseBin: [...state.noiseBin, noiseBinItem],
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    }));
  },

  restoreFromNoiseBin: (itemId, treeId) => {
    const { noiseBin } = get();
    const item = noiseBin.find((i) => i.id === itemId);
    if (!item) return;

    const restoredNode: NodeData = {
      id: generateId(),
      treeId,
      type: item.originalType,
      text: item.text,
      positionX: 0,
      positionY: 0,
      stopped: null,
      deferredBeliefs: [],
      warnings: getNodeWarnings(item.originalType, item.text),
    };

    set((state) => ({
      nodes: [...state.nodes, restoredNode],
      noiseBin: state.noiseBin.filter((i) => i.id !== itemId),
    }));
  },

  deleteFromNoiseBin: (itemId) => {
    set((state) => ({
      noiseBin: state.noiseBin.filter((i) => i.id !== itemId),
    }));
  },

  addDeferredBelief: (actionNodeId, text) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === actionNodeId
          ? { ...n, deferredBeliefs: [...n.deferredBeliefs, text] }
          : n
      ),
    }));
  },

  removeDeferredBelief: (actionNodeId, index) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== actionNodeId) return n;
        const deferredBeliefs = [...n.deferredBeliefs];
        deferredBeliefs.splice(index, 1);
        return { ...n, deferredBeliefs };
      }),
    }));
  },

  setSelectedNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  // --- Edges ---
  createEdge: (treeId, sourceId, targetId) => {
    const { nodes, edges } = get();
    const sourceNode = nodes.find((n) => n.id === sourceId);
    const targetNode = nodes.find((n) => n.id === targetId);

    if (!sourceNode || !targetNode) return false;
    if (!isValidTransition(sourceNode.type, targetNode.type)) return false;
    if (!canAddOutgoingEdge(sourceNode, edges)) return false;

    const edge: EdgeData = {
      id: generateId(),
      treeId,
      sourceNodeId: sourceId,
      targetNodeId: targetId,
    };

    set((state) => ({
      edges: [...state.edges, edge],
    }));

    return true;
  },

  deleteEdge: (edgeId) => {
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== edgeId),
    }));
  },

  // --- Chain Links ---
  createChainLink: (sourceTreeId, sourceNodeId, targetTreeId) => {
    const { nodes, project } = get();
    if (!project) return false;

    const sourceNode = nodes.find((n) => n.id === sourceNodeId);
    if (!sourceNode || sourceNode.type !== "constraint") return false;

    const link: ChainLink = {
      id: generateId(),
      projectId: project.id,
      sourceTreeId,
      sourceNodeId,
      targetTreeId,
    };

    set((state) => ({
      chainLinks: [...state.chainLinks, link],
    }));

    return true;
  },

  deleteChainLink: (linkId) => {
    set((state) => ({
      chainLinks: state.chainLinks.filter((cl) => cl.id !== linkId),
    }));
  },

  // --- View ---
  setActiveView: (view) => {
    set((state) => ({
      activeView: view,
      project: state.project
        ? { ...state.project, activeView: view, updatedAt: Date.now() }
        : null,
    }));
  },
}));
