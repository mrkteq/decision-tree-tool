import ActionNode from "./ActionNode";
import BeliefNode from "./BeliefNode";
import ConstraintNode from "./ConstraintNode";

export const nodeTypes = {
  action: ActionNode,
  belief: BeliefNode,
  constraint: ConstraintNode,
} as const;
