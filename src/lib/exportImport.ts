import type {
  SerializedProject,
  ProjectData,
  TreeData,
  NodeData,
  EdgeData,
  ChainLink,
  NoiseBinItem,
} from "../types";
import { generateId } from "./idgen";
import type { ProjectStore } from "../store/useProjectStore";

export function serializeProject(state: Pick<
  ProjectStore,
  "project" | "trees" | "nodes" | "edges" | "chainLinks" | "noiseBin"
>): SerializedProject {
  if (!state.project) {
    throw new Error("No project to serialize");
  }
  return {
    version: 1,
    project: state.project,
    trees: state.trees,
    nodes: state.nodes,
    edges: state.edges,
    chainLinks: state.chainLinks,
    noiseBin: state.noiseBin,
  };
}

export function exportProject(state: Pick<
  ProjectStore,
  "project" | "trees" | "nodes" | "edges" | "chainLinks" | "noiseBin"
>): void {
  const data = serializeProject(state);
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${data.project.name}-export.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importProject(file: File): Promise<SerializedProject> {
  const text = await file.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON file");
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("version" in data) ||
    (data as { version: unknown }).version !== 1
  ) {
    throw new Error("Invalid or missing version field. Expected version: 1");
  }

  const raw = data as SerializedProject;

  // Validate required top-level fields exist
  if (!raw.project || !Array.isArray(raw.trees) || !Array.isArray(raw.nodes) ||
      !Array.isArray(raw.edges) || !Array.isArray(raw.chainLinks) || !Array.isArray(raw.noiseBin)) {
    throw new Error("Missing required fields in import data");
  }

  // Build a set of node IDs for reference validation
  const nodeIds = new Set(raw.nodes.map((n) => n.id));

  // Validate edge references
  for (const edge of raw.edges) {
    if (!nodeIds.has(edge.sourceNodeId)) {
      throw new Error(
        `Edge "${edge.id}" references nonexistent source node "${edge.sourceNodeId}"`
      );
    }
    if (!nodeIds.has(edge.targetNodeId)) {
      throw new Error(
        `Edge "${edge.id}" references nonexistent target node "${edge.targetNodeId}"`
      );
    }
  }

  // Build a map of node ID → type for chain link validation
  const nodeTypeMap = new Map(raw.nodes.map((n) => [n.id, n.type]));

  // Validate chain link source nodes are constraints
  for (const link of raw.chainLinks) {
    const nodeType = nodeTypeMap.get(link.sourceNodeId);
    if (!nodeType) {
      throw new Error(
        `Chain link "${link.id}" references nonexistent node "${link.sourceNodeId}"`
      );
    }
    if (nodeType !== "constraint") {
      throw new Error(
        `Chain link "${link.id}" source node "${link.sourceNodeId}" is type "${nodeType}", expected "constraint"`
      );
    }
  }

  // Regenerate all IDs while maintaining internal reference consistency
  const idMap = new Map<string, string>();

  function remap(oldId: string): string {
    let newId = idMap.get(oldId);
    if (!newId) {
      newId = generateId();
      idMap.set(oldId, newId);
    }
    return newId;
  }

  const newProjectId = remap(raw.project.id);

  const project: ProjectData = {
    ...raw.project,
    id: newProjectId,
    activeTreeId: raw.project.activeTreeId
      ? remap(raw.project.activeTreeId)
      : null,
  };

  const trees: TreeData[] = raw.trees.map((t) => ({
    ...t,
    id: remap(t.id),
    projectId: newProjectId,
  }));

  const nodes: NodeData[] = raw.nodes.map((n) => ({
    ...n,
    id: remap(n.id),
    treeId: remap(n.treeId),
  }));

  const edges: EdgeData[] = raw.edges.map((e) => ({
    ...e,
    id: remap(e.id),
    treeId: remap(e.treeId),
    sourceNodeId: remap(e.sourceNodeId),
    targetNodeId: remap(e.targetNodeId),
  }));

  const chainLinks: ChainLink[] = raw.chainLinks.map((cl) => ({
    ...cl,
    id: remap(cl.id),
    projectId: newProjectId,
    sourceTreeId: remap(cl.sourceTreeId),
    sourceNodeId: remap(cl.sourceNodeId),
    targetTreeId: remap(cl.targetTreeId),
  }));

  const noiseBin: NoiseBinItem[] = raw.noiseBin.map((item) => ({
    ...item,
    id: remap(item.id),
    treeId: remap(item.treeId),
  }));

  return {
    version: 1,
    project,
    trees,
    nodes,
    edges,
    chainLinks,
    noiseBin,
  };
}
