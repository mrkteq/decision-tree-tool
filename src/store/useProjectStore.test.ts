import { describe, it, expect, beforeEach } from "vitest";
import { useProjectStore } from "./useProjectStore";

function resetStore() {
  useProjectStore.setState({
    project: null,
    trees: [],
    nodes: [],
    edges: [],
    chainLinks: [],
    noiseBin: [],
    selectedNodeId: null,
    activeView: "tree",
    hydrated: false,
  });
}

/** Set up a project with one tree and return the treeId */
function setupProjectWithTree(): string {
  const store = useProjectStore.getState();
  store.createProject("Test Project");
  store.createTree("Tree 1", "action");
  const treeId = useProjectStore.getState().trees[0].id;
  return treeId;
}

describe("useProjectStore", () => {
  beforeEach(resetStore);

  // --- hydrated field ---
  describe("hydrated", () => {
    it("initializes to false", () => {
      expect(useProjectStore.getState().hydrated).toBe(false);
    });

    it("is set to true after loadProject", () => {
      const store = useProjectStore.getState();
      store.createProject("P");
      const state = useProjectStore.getState();
      store.loadProject({
        version: 1,
        project: state.project!,
        trees: [],
        nodes: [],
        edges: [],
        chainLinks: [],
        noiseBin: [],
      });
      expect(useProjectStore.getState().hydrated).toBe(true);
    });
  });

  // --- createProject ---
  describe("createProject", () => {
    it("creates a project with the given name", () => {
      useProjectStore.getState().createProject("My Project");
      const { project } = useProjectStore.getState();
      expect(project).not.toBeNull();
      expect(project!.name).toBe("My Project");
      expect(project!.activeTreeId).toBeNull();
    });
  });

  // --- createTree ---
  describe("createTree", () => {
    it("creates a tree and sets it as active", () => {
      const treeId = setupProjectWithTree();
      const state = useProjectStore.getState();
      expect(state.trees).toHaveLength(1);
      expect(state.trees[0].name).toBe("Tree 1");
      expect(state.project!.activeTreeId).toBe(treeId);
    });
  });

  // --- createNode ---
  describe("createNode", () => {
    it("creates a node and returns its id", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 100, y: 200 });
      const state = useProjectStore.getState();
      const node = state.nodes.find((n) => n.id === nodeId);
      expect(node).toBeDefined();
      expect(node!.type).toBe("action");
      expect(node!.positionX).toBe(100);
      expect(node!.positionY).toBe(200);
      expect(node!.text).toBe("");
      expect(node!.stopped).toBeNull();
    });
  });

  // --- createEdge validation ---
  describe("createEdge", () => {
    it("allows valid transition: action → belief", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, actionId, beliefId);
      expect(result).toBe(true);
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("allows valid transition: belief → constraint", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 0 });
      const constraintId = store.createNode(treeId, "constraint", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, beliefId, constraintId);
      expect(result).toBe(true);
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("allows valid transition: constraint → action", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const constraintId = store.createNode(treeId, "constraint", { x: 0, y: 0 });
      const actionId = store.createNode(treeId, "action", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, constraintId, actionId);
      expect(result).toBe(true);
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("rejects invalid transition: action → action", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a1 = store.createNode(treeId, "action", { x: 0, y: 0 });
      const a2 = store.createNode(treeId, "action", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, a1, a2);
      expect(result).toBe(false);
      expect(useProjectStore.getState().edges).toHaveLength(0);
    });

    it("rejects invalid transition: action → constraint", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const c = store.createNode(treeId, "constraint", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, a, c);
      expect(result).toBe(false);
      expect(useProjectStore.getState().edges).toHaveLength(0);
    });

    it("rejects second outgoing edge from action node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b1 = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const b2 = store.createNode(treeId, "belief", { x: 100, y: 100 });

      const r1 = useProjectStore.getState().createEdge(treeId, actionId, b1);
      expect(r1).toBe(true);

      const r2 = useProjectStore.getState().createEdge(treeId, actionId, b2);
      expect(r2).toBe(false);
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("rejects second outgoing edge from belief node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 0 });
      const c1 = store.createNode(treeId, "constraint", { x: 0, y: 100 });
      const c2 = store.createNode(treeId, "constraint", { x: 100, y: 100 });

      const r1 = useProjectStore.getState().createEdge(treeId, beliefId, c1);
      expect(r1).toBe(true);

      const r2 = useProjectStore.getState().createEdge(treeId, beliefId, c2);
      expect(r2).toBe(false);
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("allows multiple outgoing edges from constraint node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const constraintId = store.createNode(treeId, "constraint", { x: 0, y: 0 });
      const a1 = store.createNode(treeId, "action", { x: 0, y: 100 });
      const a2 = store.createNode(treeId, "action", { x: 100, y: 100 });

      const r1 = useProjectStore.getState().createEdge(treeId, constraintId, a1);
      expect(r1).toBe(true);

      const r2 = useProjectStore.getState().createEdge(treeId, constraintId, a2);
      expect(r2).toBe(true);
      expect(useProjectStore.getState().edges).toHaveLength(2);
    });

    it("rejects edge from stopped node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().markStopped(actionId, "emotional");
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, actionId, beliefId);
      expect(result).toBe(false);
      expect(useProjectStore.getState().edges).toHaveLength(0);
    });

    it("returns false for nonexistent source node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const result = useProjectStore.getState().createEdge(treeId, "nonexistent", beliefId);
      expect(result).toBe(false);
    });
  });

  // --- reclassifyNode ---
  describe("reclassifyNode", () => {
    it("changes the node type", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().reclassifyNode(nodeId, "constraint");
      const node = useProjectStore.getState().nodes.find((n) => n.id === nodeId);
      expect(node!.type).toBe("constraint");
    });

    it("does NOT delete edges when reclassifying", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, actionId, beliefId);
      expect(useProjectStore.getState().edges).toHaveLength(1);

      // Reclassify action → constraint makes the edge invalid (constraint→belief)
      useProjectStore.getState().reclassifyNode(actionId, "constraint");

      // Edge must still exist — UI handles flagging
      expect(useProjectStore.getState().edges).toHaveLength(1);
      const node = useProjectStore.getState().nodes.find((n) => n.id === actionId);
      expect(node!.type).toBe("constraint");
    });

    it("recomputes warnings for the new type", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      // "I can't proceed" is fine for action, but triggers warning for constraint
      useProjectStore.getState().updateNodeText(nodeId, "I can't proceed");
      expect(useProjectStore.getState().nodes.find((n) => n.id === nodeId)!.warnings).toHaveLength(0);

      useProjectStore.getState().reclassifyNode(nodeId, "constraint");
      const node = useProjectStore.getState().nodes.find((n) => n.id === nodeId)!;
      expect(node.warnings.length).toBeGreaterThan(0);
    });
  });

  // --- updateNodeText ---
  describe("updateNodeText", () => {
    it("updates text and recomputes warnings", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().updateNodeText(nodeId, "Think about it");
      const node = useProjectStore.getState().nodes.find((n) => n.id === nodeId)!;
      expect(node.text).toBe("Think about it");
      expect(node.warnings.length).toBeGreaterThan(0);
    });
  });

  // --- markStopped / clearStopped ---
  describe("markStopped", () => {
    it("sets the stopped field without deleting edges", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, actionId, beliefId);

      useProjectStore.getState().markStopped(actionId, "emotional");
      const node = useProjectStore.getState().nodes.find((n) => n.id === actionId)!;
      expect(node.stopped).toBe("emotional");
      // Edge still exists — UI must handle deletion
      expect(useProjectStore.getState().edges).toHaveLength(1);
    });

    it("clearStopped removes the stopped status", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().markStopped(nodeId, "factual_verifiable");
      useProjectStore.getState().clearStopped(nodeId);
      const node = useProjectStore.getState().nodes.find((n) => n.id === nodeId)!;
      expect(node.stopped).toBeNull();
    });
  });

  // --- moveToNoiseBin ---
  describe("moveToNoiseBin", () => {
    it("removes the node from nodes array", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().updateNodeText(nodeId, "Send email");
      useProjectStore.getState().moveToNoiseBin(nodeId);

      const state = useProjectStore.getState();
      expect(state.nodes.find((n) => n.id === nodeId)).toBeUndefined();
    });

    it("adds a NoiseBinItem with the correct data", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "belief", { x: 0, y: 0 });
      useProjectStore.getState().updateNodeText(nodeId, "the cost doubles");
      useProjectStore.getState().moveToNoiseBin(nodeId);

      const state = useProjectStore.getState();
      expect(state.noiseBin).toHaveLength(1);
      expect(state.noiseBin[0].originalType).toBe("belief");
      expect(state.noiseBin[0].text).toBe("the cost doubles");
      expect(state.noiseBin[0].treeId).toBe(treeId);
    });

    it("removes all edges where the node is source or target", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const c = store.createNode(treeId, "constraint", { x: 0, y: 200 });
      useProjectStore.getState().createEdge(treeId, a, b);  // a→b
      useProjectStore.getState().createEdge(treeId, b, c);  // b→c
      expect(useProjectStore.getState().edges).toHaveLength(2);

      // Remove the belief node — both edges should go
      useProjectStore.getState().moveToNoiseBin(b);
      expect(useProjectStore.getState().edges).toHaveLength(0);
    });

    it("clears selectedNodeId if the moved node was selected", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().setSelectedNode(nodeId);
      useProjectStore.getState().moveToNoiseBin(nodeId);
      expect(useProjectStore.getState().selectedNodeId).toBeNull();
    });

    it("preserves edges not connected to the removed node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a1 = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b1 = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const a2 = store.createNode(treeId, "action", { x: 200, y: 0 });
      const b2 = store.createNode(treeId, "belief", { x: 200, y: 100 });
      useProjectStore.getState().createEdge(treeId, a1, b1);
      useProjectStore.getState().createEdge(treeId, a2, b2);
      expect(useProjectStore.getState().edges).toHaveLength(2);

      useProjectStore.getState().moveToNoiseBin(a1);
      const state = useProjectStore.getState();
      expect(state.edges).toHaveLength(1);
      expect(state.edges[0].sourceNodeId).toBe(a2);
    });
  });

  // --- restoreFromNoiseBin ---
  describe("restoreFromNoiseBin", () => {
    it("creates a new node from the noise bin item", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "constraint", { x: 50, y: 50 });
      useProjectStore.getState().updateNodeText(nodeId, "a signed contract");
      useProjectStore.getState().moveToNoiseBin(nodeId);

      const binItem = useProjectStore.getState().noiseBin[0];
      useProjectStore.getState().restoreFromNoiseBin(binItem.id, treeId);

      const state = useProjectStore.getState();
      expect(state.noiseBin).toHaveLength(0);
      expect(state.nodes).toHaveLength(1);
      const restored = state.nodes[0];
      expect(restored.type).toBe("constraint");
      expect(restored.text).toBe("a signed contract");
      expect(restored.id).not.toBe(nodeId); // new ID
    });

    it("does not restore any edges", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, a, b);
      useProjectStore.getState().moveToNoiseBin(b);

      const binItem = useProjectStore.getState().noiseBin[0];
      useProjectStore.getState().restoreFromNoiseBin(binItem.id, treeId);

      // Only the original action node's edge was already removed,
      // and restoring doesn't create new edges
      expect(useProjectStore.getState().edges).toHaveLength(0);
    });
  });

  // --- createChainLink validation ---
  describe("createChainLink", () => {
    it("allows chain link from constraint node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      store.createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;
      const constraintId = store.createNode(treeId, "constraint", { x: 0, y: 0 });

      const result = useProjectStore.getState().createChainLink(treeId, constraintId, tree2Id);
      expect(result).toBe(true);
      expect(useProjectStore.getState().chainLinks).toHaveLength(1);
    });

    it("rejects chain link from action node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      store.createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });

      const result = useProjectStore.getState().createChainLink(treeId, actionId, tree2Id);
      expect(result).toBe(false);
      expect(useProjectStore.getState().chainLinks).toHaveLength(0);
    });

    it("rejects chain link from belief node", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      store.createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;
      const beliefId = store.createNode(treeId, "belief", { x: 0, y: 0 });

      const result = useProjectStore.getState().createChainLink(treeId, beliefId, tree2Id);
      expect(result).toBe(false);
      expect(useProjectStore.getState().chainLinks).toHaveLength(0);
    });

    it("rejects chain link when no project exists", () => {
      // No project created
      const result = useProjectStore.getState().createChainLink("t1", "n1", "t2");
      expect(result).toBe(false);
    });

    it("rejects chain link for nonexistent node", () => {
      setupProjectWithTree();
      const store = useProjectStore.getState();
      store.createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;

      const result = useProjectStore.getState().createChainLink("t1", "nonexistent", tree2Id);
      expect(result).toBe(false);
    });
  });

  // --- deleteTree cascade ---
  describe("deleteTree", () => {
    it("removes tree and its nodes, edges, noise bin items, and chain links", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, a, b);

      // Add a second tree with chain link
      useProjectStore.getState().createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;
      const c = useProjectStore.getState().createNode(treeId, "constraint", { x: 0, y: 200 });
      useProjectStore.getState().createChainLink(treeId, c, tree2Id);

      useProjectStore.getState().deleteTree(treeId);
      const state = useProjectStore.getState();
      expect(state.trees).toHaveLength(1);
      expect(state.nodes).toHaveLength(0);
      expect(state.edges).toHaveLength(0);
      expect(state.chainLinks).toHaveLength(0);
    });
  });

  // --- deferred beliefs ---
  describe("deferred beliefs", () => {
    it("adds and removes deferred beliefs", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const actionId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().addDeferredBelief(actionId, "first belief");
      useProjectStore.getState().addDeferredBelief(actionId, "second belief");

      let node = useProjectStore.getState().nodes.find((n) => n.id === actionId)!;
      expect(node.deferredBeliefs).toEqual(["first belief", "second belief"]);

      useProjectStore.getState().removeDeferredBelief(actionId, 0);
      node = useProjectStore.getState().nodes.find((n) => n.id === actionId)!;
      expect(node.deferredBeliefs).toEqual(["second belief"]);
    });
  });

  // --- view ---
  describe("setActiveView", () => {
    it("updates activeView", () => {
      setupProjectWithTree();
      useProjectStore.getState().setActiveView("column");
      expect(useProjectStore.getState().activeView).toBe("column");
      expect(useProjectStore.getState().project!.activeView).toBe("column");
    });
  });
});
