export type NodeCategory = "action" | "belief" | "constraint";

export type StopReason =
  | "emotional"
  | "other_persons_psychology"
  | "factual_verifiable";

export type TreeStatus = "valid" | "incomplete" | "has_warnings";

export type ViewMode = "tree" | "column" | "chain";

export interface ProjectData {
  id: string;
  name: string;
  activeTreeId: string | null;
  activeView: ViewMode;
  createdAt: number;
  updatedAt: number;
}

export interface TreeData {
  id: string;
  projectId: string;
  name: string;
  entryPoint: NodeCategory;
}

export interface NodeData {
  id: string;
  treeId: string;
  type: NodeCategory;
  text: string;
  positionX: number;
  positionY: number;
  stopped: StopReason | null;
  deferredBeliefs: string[]; // only meaningful for action nodes
  warnings: string[];
}

export interface EdgeData {
  id: string;
  treeId: string;
  sourceNodeId: string;
  targetNodeId: string;
}

export interface ChainLink {
  id: string;
  projectId: string;
  sourceTreeId: string;
  sourceNodeId: string; // must reference a constraint node
  targetTreeId: string;
}

export interface NoiseBinItem {
  id: string;
  treeId: string;
  originalType: NodeCategory;
  text: string;
  discardedAt: number;
}

export interface SerializedProject {
  version: 1;
  project: ProjectData;
  trees: TreeData[];
  nodes: NodeData[];
  edges: EdgeData[];
  chainLinks: ChainLink[];
  noiseBin: NoiseBinItem[];
}
