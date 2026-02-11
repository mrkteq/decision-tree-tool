import { describe, it, expect, beforeEach } from "vitest";
import { useProjectStore } from "./useProjectStore";
import {
  getActiveTree,
  getTreeNodes,
  getTreeEdges,
  getTreeNoiseBin,
  getTreeStatus,
  getInvalidEdges,
} from "./selectors";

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

function setupProjectWithTree(): string {
  const store = useProjectStore.getState();
  store.createProject("Test Project");
  store.createTree("Tree 1", "action");
  return useProjectStore.getState().trees[0].id;
}

describe("selectors", () => {
  beforeEach(resetStore);

  describe("getActiveTree", () => {
    it("returns null when no project exists", () => {
      expect(getActiveTree(useProjectStore.getState())).toBeNull();
    });

    it("returns null when no active tree is set", () => {
      useProjectStore.getState().createProject("P");
      expect(getActiveTree(useProjectStore.getState())).toBeNull();
    });

    it("returns the active tree", () => {
      const treeId = setupProjectWithTree();
      const tree = getActiveTree(useProjectStore.getState());
      expect(tree).not.toBeNull();
      expect(tree!.id).toBe(treeId);
      expect(tree!.name).toBe("Tree 1");
    });
  });

  describe("getTreeNodes", () => {
    it("returns only nodes for the given tree", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      store.createNode(treeId, "action", { x: 0, y: 0 });
      store.createNode(treeId, "belief", { x: 0, y: 100 });

      // Create second tree with a node
      useProjectStore.getState().createTree("Tree 2", "action");
      const tree2Id = useProjectStore.getState().trees[1].id;
      useProjectStore.getState().createNode(tree2Id, "constraint", { x: 0, y: 0 });

      const tree1Nodes = getTreeNodes(useProjectStore.getState(), treeId);
      expect(tree1Nodes).toHaveLength(2);

      const tree2Nodes = getTreeNodes(useProjectStore.getState(), tree2Id);
      expect(tree2Nodes).toHaveLength(1);
      expect(tree2Nodes[0].type).toBe("constraint");
    });
  });

  describe("getTreeEdges", () => {
    it("returns only edges for the given tree", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, a, b);

      const edges = getTreeEdges(useProjectStore.getState(), treeId);
      expect(edges).toHaveLength(1);
      expect(edges[0].sourceNodeId).toBe(a);
      expect(edges[0].targetNodeId).toBe(b);

      const emptyEdges = getTreeEdges(useProjectStore.getState(), "nonexistent");
      expect(emptyEdges).toHaveLength(0);
    });
  });

  describe("getTreeNoiseBin", () => {
    it("returns only noise bin items for the given tree", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const nodeId = store.createNode(treeId, "action", { x: 0, y: 0 });
      useProjectStore.getState().moveToNoiseBin(nodeId);

      const items = getTreeNoiseBin(useProjectStore.getState(), treeId);
      expect(items).toHaveLength(1);
      expect(items[0].treeId).toBe(treeId);

      const emptyItems = getTreeNoiseBin(useProjectStore.getState(), "nonexistent");
      expect(emptyItems).toHaveLength(0);
    });
  });

  describe("getTreeStatus", () => {
    it("returns 'valid' for an empty tree", () => {
      const treeId = setupProjectWithTree();
      expect(getTreeStatus(useProjectStore.getState(), treeId)).toBe("valid");
    });

    it("returns 'incomplete' when an action leaf exists", () => {
      const treeId = setupProjectWithTree();
      useProjectStore.getState().createNode(treeId, "action", { x: 0, y: 0 });
      expect(getTreeStatus(useProjectStore.getState(), treeId)).toBe("incomplete");
    });

    it("returns 'valid' for a complete chain ending at constraint", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const c = store.createNode(treeId, "constraint", { x: 0, y: 200 });
      useProjectStore.getState().createEdge(treeId, a, b);
      useProjectStore.getState().createEdge(treeId, b, c);
      expect(getTreeStatus(useProjectStore.getState(), treeId)).toBe("valid");
    });

    it("returns 'has_warnings' when nodes have warnings but tree is complete", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const c = store.createNode(treeId, "constraint", { x: 0, y: 200 });
      useProjectStore.getState().createEdge(treeId, a, b);
      useProjectStore.getState().createEdge(treeId, b, c);
      // Add warning-triggering text
      useProjectStore.getState().updateNodeText(a, "Maybe do it?");
      expect(getTreeStatus(useProjectStore.getState(), treeId)).toBe("has_warnings");
    });
  });

  describe("getInvalidEdges", () => {
    it("returns empty array when all edges are valid", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, a, b);

      const invalid = getInvalidEdges(useProjectStore.getState(), treeId);
      expect(invalid).toHaveLength(0);
    });

    it("detects edges that became invalid after reclassification", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      useProjectStore.getState().createEdge(treeId, a, b);

      // Reclassify action → belief makes the edge belief→belief (invalid)
      useProjectStore.getState().reclassifyNode(a, "belief");

      const invalid = getInvalidEdges(useProjectStore.getState(), treeId);
      expect(invalid).toHaveLength(1);
    });

    it("handles mixed valid and invalid edges", () => {
      const treeId = setupProjectWithTree();
      const store = useProjectStore.getState();
      const a = store.createNode(treeId, "action", { x: 0, y: 0 });
      const b = store.createNode(treeId, "belief", { x: 0, y: 100 });
      const c = store.createNode(treeId, "constraint", { x: 0, y: 200 });
      useProjectStore.getState().createEdge(treeId, a, b);
      useProjectStore.getState().createEdge(treeId, b, c);

      // Reclassify belief → action: a→b becomes action→action (invalid),
      // b→c becomes action→constraint (invalid)
      useProjectStore.getState().reclassifyNode(b, "action");

      const invalid = getInvalidEdges(useProjectStore.getState(), treeId);
      expect(invalid).toHaveLength(2);
    });

    it("returns empty for a tree with no edges", () => {
      const treeId = setupProjectWithTree();
      expect(getInvalidEdges(useProjectStore.getState(), treeId)).toHaveLength(0);
    });
  });
});
