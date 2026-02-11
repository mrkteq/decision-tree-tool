import Dexie, { type Table } from "dexie";
import type {
  ProjectData,
  TreeData,
  NodeData,
  EdgeData,
  ChainLink,
  NoiseBinItem,
} from "../types";

class DecisionTreeDB extends Dexie {
  projects!: Table<ProjectData>;
  trees!: Table<TreeData>;
  nodes!: Table<NodeData>;
  edges!: Table<EdgeData>;
  chainLinks!: Table<ChainLink>;
  noiseBin!: Table<NoiseBinItem>;

  constructor() {
    super("DecisionTreeThinking");
    this.version(1).stores({
      projects: "id",
      trees: "id, projectId",
      nodes: "id, treeId",
      edges: "id, treeId, sourceNodeId, targetNodeId",
      chainLinks: "id, projectId, sourceTreeId, targetTreeId",
      noiseBin: "id, treeId",
    });
  }
}

export const db = new DecisionTreeDB();
