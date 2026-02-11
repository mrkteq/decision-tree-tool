import { describe, it, expect } from "vitest";
import { computeTreeStatus } from "./treeStatus";
import type { NodeData, EdgeData } from "../types";

function makeNode(overrides: Partial<NodeData> = {}): NodeData {
  return {
    id: "n1",
    treeId: "t1",
    type: "constraint",
    text: "",
    positionX: 0,
    positionY: 0,
    stopped: null,
    deferredBeliefs: [],
    warnings: [],
    ...overrides,
  };
}

function makeEdge(sourceNodeId: string, targetNodeId: string): EdgeData {
  return {
    id: `e-${sourceNodeId}-${targetNodeId}`,
    treeId: "t1",
    sourceNodeId,
    targetNodeId,
  };
}

describe("computeTreeStatus", () => {
  it("returns 'valid' for an empty tree", () => {
    expect(computeTreeStatus([], [])).toBe("valid");
  });

  it("returns 'valid' when all leaf nodes are constraints", () => {
    const nodes = [
      makeNode({ id: "n1", type: "action" }),
      makeNode({ id: "n2", type: "belief" }),
      makeNode({ id: "n3", type: "constraint" }),
    ];
    const edges = [makeEdge("n1", "n2"), makeEdge("n2", "n3")];
    expect(computeTreeStatus(nodes, edges)).toBe("valid");
  });

  it("returns 'incomplete' when a belief node is a leaf", () => {
    const nodes = [
      makeNode({ id: "n1", type: "action" }),
      makeNode({ id: "n2", type: "belief" }),
    ];
    const edges = [makeEdge("n1", "n2")];
    expect(computeTreeStatus(nodes, edges)).toBe("incomplete");
  });

  it("returns 'incomplete' when an action node is a leaf", () => {
    const nodes = [makeNode({ id: "n1", type: "action" })];
    expect(computeTreeStatus(nodes, [])).toBe("incomplete");
  });

  it("returns 'has_warnings' when nodes have warnings but tree is structurally complete", () => {
    const nodes = [
      makeNode({
        id: "n1",
        type: "action",
        warnings: [],
      }),
      makeNode({
        id: "n2",
        type: "belief",
        warnings: [],
      }),
      makeNode({
        id: "n3",
        type: "constraint",
        warnings: ["some warning"],
      }),
    ];
    const edges = [makeEdge("n1", "n2"), makeEdge("n2", "n3")];
    expect(computeTreeStatus(nodes, edges)).toBe("has_warnings");
  });

  it("returns 'incomplete' over 'has_warnings' when both conditions exist", () => {
    const nodes = [
      makeNode({
        id: "n1",
        type: "action",
        warnings: ["a warning"],
      }),
    ];
    expect(computeTreeStatus(nodes, [])).toBe("incomplete");
  });

  it("does not count stopped nodes as leaves needing outgoing edges", () => {
    const nodes = [
      makeNode({ id: "n1", type: "action", stopped: "emotional" }),
    ];
    expect(computeTreeStatus(nodes, [])).toBe("valid");
  });

  it("stopped belief node does not cause incomplete status", () => {
    const nodes = [
      makeNode({ id: "n1", type: "belief", stopped: "factual_verifiable" }),
    ];
    expect(computeTreeStatus(nodes, [])).toBe("valid");
  });

  it("returns 'valid' for a complete chain with branching constraint", () => {
    const nodes = [
      makeNode({ id: "n1", type: "action" }),
      makeNode({ id: "n2", type: "belief" }),
      makeNode({ id: "n3", type: "constraint" }),
      makeNode({ id: "n4", type: "action" }),
      makeNode({ id: "n5", type: "belief" }),
      makeNode({ id: "n6", type: "constraint" }),
      makeNode({ id: "n7", type: "action" }),
      makeNode({ id: "n8", type: "belief" }),
      makeNode({ id: "n9", type: "constraint" }),
    ];
    const edges = [
      makeEdge("n1", "n2"),
      makeEdge("n2", "n3"),
      makeEdge("n3", "n4"), // branch 1
      makeEdge("n3", "n7"), // branch 2
      makeEdge("n4", "n5"),
      makeEdge("n5", "n6"),
      makeEdge("n7", "n8"),
      makeEdge("n8", "n9"),
    ];
    expect(computeTreeStatus(nodes, edges)).toBe("valid");
  });

  it("returns 'incomplete' when one branch is incomplete", () => {
    const nodes = [
      makeNode({ id: "n1", type: "constraint" }),
      makeNode({ id: "n2", type: "action" }),  // branch 1 — leaf action
      makeNode({ id: "n3", type: "action" }),
      makeNode({ id: "n4", type: "belief" }),
      makeNode({ id: "n5", type: "constraint" }),
    ];
    const edges = [
      makeEdge("n1", "n2"), // branch 1 — action is leaf
      makeEdge("n1", "n3"), // branch 2
      makeEdge("n3", "n4"),
      makeEdge("n4", "n5"),
    ];
    expect(computeTreeStatus(nodes, edges)).toBe("incomplete");
  });
});
