import { describe, it, expect } from "vitest";
import {
  isValidTransition,
  getExpectedTarget,
  getTransitionError,
  canAddOutgoingEdge,
} from "./transitions";
import type { NodeData, EdgeData } from "../types";

function makeNode(overrides: Partial<NodeData> = {}): NodeData {
  return {
    id: "n1",
    treeId: "t1",
    type: "action",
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

describe("isValidTransition", () => {
  // 3 valid transitions
  it("action → belief is valid", () => {
    expect(isValidTransition("action", "belief")).toBe(true);
  });

  it("belief → constraint is valid", () => {
    expect(isValidTransition("belief", "constraint")).toBe(true);
  });

  it("constraint → action is valid", () => {
    expect(isValidTransition("constraint", "action")).toBe(true);
  });

  // 6 invalid transitions
  it("action → action is invalid", () => {
    expect(isValidTransition("action", "action")).toBe(false);
  });

  it("action → constraint is invalid", () => {
    expect(isValidTransition("action", "constraint")).toBe(false);
  });

  it("belief → action is invalid", () => {
    expect(isValidTransition("belief", "action")).toBe(false);
  });

  it("belief → belief is invalid", () => {
    expect(isValidTransition("belief", "belief")).toBe(false);
  });

  it("constraint → belief is invalid", () => {
    expect(isValidTransition("constraint", "belief")).toBe(false);
  });

  it("constraint → constraint is invalid", () => {
    expect(isValidTransition("constraint", "constraint")).toBe(false);
  });
});

describe("getExpectedTarget", () => {
  it("action expects belief", () => {
    expect(getExpectedTarget("action")).toBe("belief");
  });

  it("belief expects constraint", () => {
    expect(getExpectedTarget("belief")).toBe("constraint");
  });

  it("constraint expects action", () => {
    expect(getExpectedTarget("constraint")).toBe("action");
  });
});

describe("getTransitionError", () => {
  it("returns null for valid transitions", () => {
    expect(getTransitionError("action", "belief")).toBeNull();
    expect(getTransitionError("belief", "constraint")).toBeNull();
    expect(getTransitionError("constraint", "action")).toBeNull();
  });

  it("returns error message for action → action", () => {
    expect(getTransitionError("action", "action")).toBe(
      "Action nodes connect to belief nodes only."
    );
  });

  it("returns error message for action → constraint", () => {
    expect(getTransitionError("action", "constraint")).toBe(
      "Action nodes connect to belief nodes only."
    );
  });

  it("returns error message for belief → action", () => {
    expect(getTransitionError("belief", "action")).toBe(
      "Belief nodes connect to constraint nodes only."
    );
  });

  it("returns error message for belief → belief", () => {
    expect(getTransitionError("belief", "belief")).toBe(
      "Belief nodes connect to constraint nodes only."
    );
  });

  it("returns error message for constraint → belief", () => {
    expect(getTransitionError("constraint", "belief")).toBe(
      "Constraint nodes connect to action nodes only."
    );
  });

  it("returns error message for constraint → constraint", () => {
    expect(getTransitionError("constraint", "constraint")).toBe(
      "Constraint nodes connect to action nodes only."
    );
  });
});

describe("canAddOutgoingEdge", () => {
  it("returns true for action node with no outgoing edges", () => {
    const node = makeNode({ type: "action" });
    expect(canAddOutgoingEdge(node, [])).toBe(true);
  });

  it("returns false for action node with one outgoing edge", () => {
    const node = makeNode({ id: "n1", type: "action" });
    const edges = [makeEdge("n1", "n2")];
    expect(canAddOutgoingEdge(node, edges)).toBe(false);
  });

  it("returns true for belief node with no outgoing edges", () => {
    const node = makeNode({ type: "belief" });
    expect(canAddOutgoingEdge(node, [])).toBe(true);
  });

  it("returns false for belief node with one outgoing edge", () => {
    const node = makeNode({ id: "n1", type: "belief" });
    const edges = [makeEdge("n1", "n2")];
    expect(canAddOutgoingEdge(node, edges)).toBe(false);
  });

  it("returns true for constraint node with no outgoing edges", () => {
    const node = makeNode({ type: "constraint" });
    expect(canAddOutgoingEdge(node, [])).toBe(true);
  });

  it("returns true for constraint node with multiple outgoing edges", () => {
    const node = makeNode({ id: "n1", type: "constraint" });
    const edges = [makeEdge("n1", "n2"), makeEdge("n1", "n3"), makeEdge("n1", "n4")];
    expect(canAddOutgoingEdge(node, edges)).toBe(true);
  });

  it("returns false for stopped action node", () => {
    const node = makeNode({ type: "action", stopped: "emotional" });
    expect(canAddOutgoingEdge(node, [])).toBe(false);
  });

  it("returns false for stopped belief node", () => {
    const node = makeNode({ type: "belief", stopped: "factual_verifiable" });
    expect(canAddOutgoingEdge(node, [])).toBe(false);
  });

  it("returns false for stopped constraint node", () => {
    const node = makeNode({ type: "constraint", stopped: "other_persons_psychology" });
    expect(canAddOutgoingEdge(node, [])).toBe(false);
  });

  it("ignores incoming edges when counting outgoing", () => {
    const node = makeNode({ id: "n1", type: "action" });
    const edges = [makeEdge("n0", "n1")]; // incoming only
    expect(canAddOutgoingEdge(node, edges)).toBe(true);
  });
});
