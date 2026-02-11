import type { NodeCategory } from "../types";
import { INVALID_SIGNALS } from "../constants";

const WARNING_DESCRIPTIONS: Record<NodeCategory, Map<RegExp, string>> = {
  action: new Map([
    [INVALID_SIGNALS.action[0], "Actions should not contain questions"],
    [INVALID_SIGNALS.action[1], "Actions should not use thinking verbs (think, consider, figure out, decide, need to, feel, maybe, wonder, ponder)"],
  ]),
  belief: new Map([
    [INVALID_SIGNALS.belief[0], "Beliefs should contain only one consequence, not multiple clauses joined by \"and\""],
    [INVALID_SIGNALS.belief[1], "Beliefs should not be tautologies or reassurances (I'll know what to do, it'll be fine, it'll work out)"],
    [INVALID_SIGNALS.belief[2], "Beliefs should not contain emotional judgments (I feel, I hope)"],
  ]),
  constraint: new Map([
    [INVALID_SIGNALS.constraint[0], "Constraints should not use shutdown language (I can't, I cannot, impossible, I'm stuck)"],
    [INVALID_SIGNALS.constraint[1], "Constraints should not start with \"I need\" — convert to a missing requirement"],
    [INVALID_SIGNALS.constraint[2], "Constraints should not use abstract placeholders (big picture, clarity, figure out)"],
  ]),
};

export function getNodeWarnings(type: NodeCategory, text: string): string[] {
  const warnings: string[] = [];
  const patterns = INVALID_SIGNALS[type];
  const descriptions = WARNING_DESCRIPTIONS[type];

  for (const pattern of patterns) {
    if (pattern.test(text)) {
      warnings.push(descriptions.get(pattern)!);
    }
  }

  return warnings;
}
