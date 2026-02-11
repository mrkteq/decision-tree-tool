import { db } from "../lib/db";
import type {
  ProjectData,
  TreeData,
  NodeData,
  EdgeData,
  ChainLink,
  NoiseBinItem,
  ViewMode,
} from "../types";

export interface PersistedState {
  project: ProjectData;
  trees: TreeData[];
  nodes: NodeData[];
  edges: EdgeData[];
  chainLinks: ChainLink[];
  noiseBin: NoiseBinItem[];
  activeView: ViewMode;
}

export async function saveToDb(state: {
  project: ProjectData | null;
  trees: TreeData[];
  nodes: NodeData[];
  edges: EdgeData[];
  chainLinks: ChainLink[];
  noiseBin: NoiseBinItem[];
}): Promise<void> {
  if (!state.project) return;

  await db.transaction(
    "rw",
    [db.projects, db.trees, db.nodes, db.edges, db.chainLinks, db.noiseBin],
    async () => {
      // Clear existing data for this project, then write current state.
      // This ensures deletions are reflected.
      const projectId = state.project!.id;

      // Clear tables scoped to this project
      await db.trees.where("projectId").equals(projectId).delete();
      const treeIds = state.trees.map((t) => t.id);
      if (treeIds.length > 0) {
        await db.nodes.where("treeId").anyOf(treeIds).delete();
        await db.edges.where("treeId").anyOf(treeIds).delete();
        await db.noiseBin.where("treeId").anyOf(treeIds).delete();
      }
      await db.chainLinks.where("projectId").equals(projectId).delete();

      // Write current state
      await db.projects.bulkPut([state.project!]);
      if (state.trees.length > 0) await db.trees.bulkPut(state.trees);
      if (state.nodes.length > 0) await db.nodes.bulkPut(state.nodes);
      if (state.edges.length > 0) await db.edges.bulkPut(state.edges);
      if (state.chainLinks.length > 0) await db.chainLinks.bulkPut(state.chainLinks);
      if (state.noiseBin.length > 0) await db.noiseBin.bulkPut(state.noiseBin);
    }
  );
}

export async function loadFromDb(): Promise<PersistedState | null> {
  const projects = await db.projects.toArray();
  if (projects.length === 0) return null;

  // Get the most recently updated project
  const project = projects.sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const trees = await db.trees.where("projectId").equals(project.id).toArray();
  const treeIds = trees.map((t) => t.id);

  let nodes: NodeData[] = [];
  let edges: EdgeData[] = [];
  let noiseBin: NoiseBinItem[] = [];

  if (treeIds.length > 0) {
    nodes = await db.nodes.where("treeId").anyOf(treeIds).toArray();
    edges = await db.edges.where("treeId").anyOf(treeIds).toArray();
    noiseBin = await db.noiseBin.where("treeId").anyOf(treeIds).toArray();
  }

  const chainLinks = await db.chainLinks
    .where("projectId")
    .equals(project.id)
    .toArray();

  return {
    project,
    trees,
    nodes,
    edges,
    chainLinks,
    noiseBin,
    activeView: project.activeView,
  };
}

export async function clearDb(): Promise<void> {
  await db.transaction(
    "rw",
    [db.projects, db.trees, db.nodes, db.edges, db.chainLinks, db.noiseBin],
    async () => {
      await db.projects.clear();
      await db.trees.clear();
      await db.nodes.clear();
      await db.edges.clear();
      await db.chainLinks.clear();
      await db.noiseBin.clear();
    }
  );
}
