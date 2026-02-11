import type { NodeCategory } from "../types";

export const NODE_COLORS = {
  action: {
    bg: "#EFF6FF",       // blue-50
    border: "#3B82F6",   // blue-500
    text: "#1E40AF",     // blue-800
    prefix: "#93C5FD",   // blue-300
  },
  belief: {
    bg: "#FFFBEB",       // amber-50
    border: "#F59E0B",   // amber-500
    text: "#92400E",     // amber-800
    prefix: "#FCD34D",   // amber-300
  },
  constraint: {
    bg: "#FEF2F2",       // red-50
    border: "#EF4444",   // red-500
    text: "#991B1B",     // red-800
    prefix: "#FCA5A5",   // red-300
  },
} as const;

export const STATUS_COLORS = {
  valid: "#22C55E",       // green-500
  incomplete: "#EF4444",  // red-500
  has_warnings: "#F59E0B", // amber-500
} as const;

export const STOPPED_STYLE = {
  borderStyle: "dashed",
  opacity: 0.6,
} as const;

export const ERROR_EDGE_COLOR = "#EC4899"; // pink-500

export const VALID_TRANSITIONS: Record<NodeCategory, NodeCategory[]> = {
  action: ["belief"],
  belief: ["constraint"],
  constraint: ["action"],
};

export const LANGUAGE_PREFIXES: Record<NodeCategory, string> = {
  action: "I will ...",
  belief: "If I do that, then ...",
  constraint: "This cannot proceed unless ...",
};

export const INVALID_SIGNALS: Record<NodeCategory, RegExp[]> = {
  action: [
    /\?/,
    /\b(think|consider|figure out|decide|need to|feel|maybe|wonder|ponder)\b/i,
  ],
  belief: [
    /\band\b.*\band\b/i,
    /\b(I'll know what to do|it'll be fine|it'll work out)\b/i,
    /\b(I feel|I hope)\b/i,
  ],
  constraint: [
    /\b(I can't|I cannot|impossible|I'm stuck)\b/i,
    /^I need\b/i,
    /\b(big picture|clarity|figure out)\b/i,
  ],
};

export const KEYBOARD_SHORTCUTS: Record<string, string> = {
  a: "createAction",
  b: "createBelief",
  c: "createConstraint",
  Delete: "moveToNoiseBin",
  Backspace: "moveToNoiseBin",
  s: "markStopped",
  Tab: "cycleTree",
  "1": "treeView",
  "2": "columnView",
  "3": "chainView",
  Escape: "deselect",
};
