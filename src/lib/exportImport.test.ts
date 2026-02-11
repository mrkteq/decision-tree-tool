import { describe, it, expect } from "vitest";
import { importProject, serializeProject } from "./exportImport";
import type { SerializedProject } from "../types";

function makeValidExport(): SerializedProject {
  return {
    version: 1,
    project: {
      id: "proj-1",
      name: "Test Project",
      activeTreeId: "tree-1",
      activeView: "tree",
      createdAt: 1000,
      updatedAt: 2000,
    },
    trees: [
      { id: "tree-1", projectId: "proj-1", name: "Tree 1", entryPoint: "action" },
      { id: "tree-2", projectId: "proj-1", name: "Tree 2", entryPoint: "constraint" },
    ],
    nodes: [
      {
        id: "n1", treeId: "tree-1", type: "action", text: "Send email",
        positionX: 0, positionY: 0, stopped: null, deferredBeliefs: [], warnings: [],
      },
      {
        id: "n2", treeId: "tree-1", type: "belief", text: "gets reply",
        positionX: 0, positionY: 100, stopped: null, deferredBeliefs: [], warnings: [],
      },
      {
        id: "n3", treeId: "tree-1", type: "constraint", text: "email address known",
        positionX: 0, positionY: 200, stopped: null, deferredBeliefs: [], warnings: [],
      },
    ],
    edges: [
      { id: "e1", treeId: "tree-1", sourceNodeId: "n1", targetNodeId: "n2" },
      { id: "e2", treeId: "tree-1", sourceNodeId: "n2", targetNodeId: "n3" },
    ],
    chainLinks: [
      {
        id: "cl1", projectId: "proj-1",
        sourceTreeId: "tree-1", sourceNodeId: "n3", targetTreeId: "tree-2",
      },
    ],
    noiseBin: [
      {
        id: "nb1", treeId: "tree-1", originalType: "action",
        text: "discarded action", discardedAt: 3000,
      },
    ],
  };
}

function makeFile(data: unknown): File {
  const json = JSON.stringify(data);
  return new File([json], "test.json", { type: "application/json" });
}

describe("importProject", () => {
  it("successfully imports a valid project", async () => {
    const input = makeValidExport();
    const file = makeFile(input);
    const result = await importProject(file);

    expect(result.version).toBe(1);
    expect(result.project.name).toBe("Test Project");
    expect(result.trees).toHaveLength(2);
    expect(result.nodes).toHaveLength(3);
    expect(result.edges).toHaveLength(2);
    expect(result.chainLinks).toHaveLength(1);
    expect(result.noiseBin).toHaveLength(1);
  });

  it("rejects data with missing version field", async () => {
    const input = makeValidExport();
    const noVersion = { ...input } as Record<string, unknown>;
    delete noVersion.version;
    const file = makeFile(noVersion);

    await expect(importProject(file)).rejects.toThrow(/version/i);
  });

  it("rejects data with wrong version number", async () => {
    const input = makeValidExport();
    const wrongVersion = { ...input, version: 2 };
    const file = makeFile(wrongVersion);

    await expect(importProject(file)).rejects.toThrow(/version/i);
  });

  it("rejects edge referencing nonexistent source node", async () => {
    const input = makeValidExport();
    input.edges.push({
      id: "e-bad", treeId: "tree-1",
      sourceNodeId: "nonexistent", targetNodeId: "n2",
    });
    const file = makeFile(input);

    await expect(importProject(file)).rejects.toThrow(/nonexistent source node/i);
  });

  it("rejects edge referencing nonexistent target node", async () => {
    const input = makeValidExport();
    input.edges.push({
      id: "e-bad", treeId: "tree-1",
      sourceNodeId: "n1", targetNodeId: "ghost",
    });
    const file = makeFile(input);

    await expect(importProject(file)).rejects.toThrow(/nonexistent target node/i);
  });

  it("rejects chainLink on non-constraint node", async () => {
    const input = makeValidExport();
    // n1 is an action node, not a constraint
    input.chainLinks.push({
      id: "cl-bad", projectId: "proj-1",
      sourceTreeId: "tree-1", sourceNodeId: "n1", targetTreeId: "tree-2",
    });
    const file = makeFile(input);

    await expect(importProject(file)).rejects.toThrow(/expected "constraint"/i);
  });

  it("rejects chainLink referencing nonexistent node", async () => {
    const input = makeValidExport();
    input.chainLinks.push({
      id: "cl-bad", projectId: "proj-1",
      sourceTreeId: "tree-1", sourceNodeId: "missing-node", targetTreeId: "tree-2",
    });
    const file = makeFile(input);

    await expect(importProject(file)).rejects.toThrow(/nonexistent node/i);
  });

  it("regenerates all IDs — no original IDs survive", async () => {
    const input = makeValidExport();
    const originalIds = new Set([
      input.project.id,
      ...input.trees.map((t) => t.id),
      ...input.nodes.map((n) => n.id),
      ...input.edges.map((e) => e.id),
      ...input.chainLinks.map((cl) => cl.id),
      ...input.noiseBin.map((nb) => nb.id),
    ]);

    const file = makeFile(input);
    const result = await importProject(file);

    const newIds = [
      result.project.id,
      ...result.trees.map((t) => t.id),
      ...result.nodes.map((n) => n.id),
      ...result.edges.map((e) => e.id),
      ...result.chainLinks.map((cl) => cl.id),
      ...result.noiseBin.map((nb) => nb.id),
    ];

    for (const newId of newIds) {
      expect(originalIds.has(newId)).toBe(false);
    }
  });

  it("maintains internal reference consistency after ID regeneration", async () => {
    const input = makeValidExport();
    const file = makeFile(input);
    const result = await importProject(file);

    // All tree projectIds match the new project id
    for (const tree of result.trees) {
      expect(tree.projectId).toBe(result.project.id);
    }

    // All node treeIds reference an existing tree
    const treeIds = new Set(result.trees.map((t) => t.id));
    for (const node of result.nodes) {
      expect(treeIds.has(node.treeId)).toBe(true);
    }

    // All edge references point to existing nodes
    const nodeIds = new Set(result.nodes.map((n) => n.id));
    for (const edge of result.edges) {
      expect(nodeIds.has(edge.sourceNodeId)).toBe(true);
      expect(nodeIds.has(edge.targetNodeId)).toBe(true);
      expect(treeIds.has(edge.treeId)).toBe(true);
    }

    // Chain link references are consistent
    for (const cl of result.chainLinks) {
      expect(cl.projectId).toBe(result.project.id);
      expect(treeIds.has(cl.sourceTreeId)).toBe(true);
      expect(treeIds.has(cl.targetTreeId)).toBe(true);
      expect(nodeIds.has(cl.sourceNodeId)).toBe(true);
    }

    // Noise bin treeIds reference existing trees
    for (const nb of result.noiseBin) {
      expect(treeIds.has(nb.treeId)).toBe(true);
    }

    // activeTreeId is remapped correctly
    expect(treeIds.has(result.project.activeTreeId!)).toBe(true);
  });

  it("handles project with null activeTreeId", async () => {
    const input = makeValidExport();
    input.project.activeTreeId = null;
    const file = makeFile(input);
    const result = await importProject(file);
    expect(result.project.activeTreeId).toBeNull();
  });

  it("rejects invalid JSON", async () => {
    const file = new File(["not json{"], "bad.json", { type: "application/json" });
    await expect(importProject(file)).rejects.toThrow(/Invalid JSON/i);
  });
});

describe("serializeProject", () => {
  it("serializes a project state into SerializedProject format", () => {
    const state = {
      project: {
        id: "p1", name: "Test", activeTreeId: null,
        activeView: "tree" as const, createdAt: 1000, updatedAt: 2000,
      },
      trees: [],
      nodes: [],
      edges: [],
      chainLinks: [],
      noiseBin: [],
    };
    const result = serializeProject(state);
    expect(result.version).toBe(1);
    expect(result.project.name).toBe("Test");
  });

  it("throws when no project exists", () => {
    expect(() =>
      serializeProject({
        project: null,
        trees: [],
        nodes: [],
        edges: [],
        chainLinks: [],
        noiseBin: [],
      })
    ).toThrow(/No project/i);
  });
});
