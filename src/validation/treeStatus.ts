import type { NodeData, EdgeData, TreeStatus } from "../types";

export function computeTreeStatus(
  nodes: NodeData[],
  edges: EdgeData[]
): TreeStatus {
  const hasWarnings = nodes.some((n) => n.warnings.length > 0);

  const leafNodes = nodes.filter(
    (n) => !n.stopped && !edges.some((e) => e.sourceNodeId === n.id)
  );

  const hasMissingEdges = leafNodes.some(
    (n) => n.type === "action" || n.type === "belief"
  );

  if (hasMissingEdges) return "incomplete";
  if (hasWarnings) return "has_warnings";
  return "valid";
}
