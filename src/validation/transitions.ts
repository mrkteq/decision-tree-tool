import type { NodeCategory, NodeData, EdgeData } from "../types";
import { VALID_TRANSITIONS } from "../constants";

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function isValidTransition(
  sourceType: NodeCategory,
  targetType: NodeCategory
): boolean {
  return VALID_TRANSITIONS[sourceType].includes(targetType);
}

export function getExpectedTarget(sourceType: NodeCategory): NodeCategory {
  return VALID_TRANSITIONS[sourceType][0];
}

export function getTransitionError(
  sourceType: NodeCategory,
  targetType: NodeCategory
): string | null {
  if (isValidTransition(sourceType, targetType)) return null;
  const expected = getExpectedTarget(sourceType);
  return `${capitalize(sourceType)} nodes connect to ${expected} nodes only.`;
}

export function canAddOutgoingEdge(
  node: NodeData,
  existingEdges: EdgeData[]
): boolean {
  const outgoing = existingEdges.filter((e) => e.sourceNodeId === node.id);

  if (node.stopped) return false;

  switch (node.type) {
    case "action":
      return outgoing.length === 0;
    case "belief":
      return outgoing.length === 0;
    case "constraint":
      return true;
  }
}
