import ReactFlow, { Background, BackgroundVariant, Controls } from "reactflow";
import "reactflow/dist/style.css";
import { nodeTypes } from "./nodeTypes";
import type { Node, Edge } from "reactflow";

const testNodes: Node[] = [
  // Normal action node with text
  {
    id: "a1",
    type: "action",
    position: { x: 50, y: 50 },
    data: {
      nodeData: {
        id: "a1",
        treeId: "t1",
        type: "action",
        text: "Send the job application via email",
        positionX: 50,
        positionY: 50,
        stopped: null,
        deferredBeliefs: ["they might not respond", "it could go to spam"],
        warnings: [],
      },
    },
  },
  // Action node with warnings
  {
    id: "a2",
    type: "action",
    position: { x: 350, y: 50 },
    data: {
      nodeData: {
        id: "a2",
        treeId: "t1",
        type: "action",
        text: "maybe think about it?",
        positionX: 350,
        positionY: 50,
        stopped: null,
        deferredBeliefs: [],
        warnings: ["Contains question mark", "Contains thinking verb"],
      },
    },
  },
  // Stopped action node
  {
    id: "a3",
    type: "action",
    position: { x: 650, y: 50 },
    data: {
      nodeData: {
        id: "a3",
        treeId: "t1",
        type: "action",
        text: "Call the landlord",
        positionX: 650,
        positionY: 50,
        stopped: "emotional",
        deferredBeliefs: [],
        warnings: [],
      },
    },
  },
  // Empty action node (placeholder)
  {
    id: "a4",
    type: "action",
    position: { x: 950, y: 50 },
    data: {
      nodeData: {
        id: "a4",
        treeId: "t1",
        type: "action",
        text: "",
        positionX: 950,
        positionY: 50,
        stopped: null,
        deferredBeliefs: [],
        warnings: [],
      },
    },
  },

  // Normal belief node
  {
    id: "b1",
    type: "belief",
    position: { x: 50, y: 250 },
    data: {
      nodeData: {
        id: "b1",
        treeId: "t1",
        type: "belief",
        text: "they will schedule an interview within a week",
        positionX: 50,
        positionY: 250,
        stopped: null,
        deferredBeliefs: [],
        warnings: [],
      },
    },
  },
  // Belief with warnings
  {
    id: "b2",
    type: "belief",
    position: { x: 350, y: 250 },
    data: {
      nodeData: {
        id: "b2",
        treeId: "t1",
        type: "belief",
        text: "I feel it'll be fine and it'll work out",
        positionX: 350,
        positionY: 250,
        stopped: null,
        deferredBeliefs: [],
        warnings: ["Contains emotional language", "Contains reassurance"],
      },
    },
  },
  // Stopped belief
  {
    id: "b3",
    type: "belief",
    position: { x: 650, y: 250 },
    data: {
      nodeData: {
        id: "b3",
        treeId: "t1",
        type: "belief",
        text: "they will reject the application",
        positionX: 650,
        positionY: 250,
        stopped: "other_persons_psychology",
        deferredBeliefs: [],
        warnings: [],
      },
    },
  },

  // Normal constraint node
  {
    id: "c1",
    type: "constraint",
    position: { x: 50, y: 480 },
    data: {
      nodeData: {
        id: "c1",
        treeId: "t1",
        type: "constraint",
        text: "a valid email address is known",
        positionX: 50,
        positionY: 480,
        stopped: null,
        deferredBeliefs: [],
        warnings: [],
      },
    },
  },
  // Constraint with chain link
  {
    id: "c2",
    type: "constraint",
    position: { x: 400, y: 480 },
    data: {
      nodeData: {
        id: "c2",
        treeId: "t1",
        type: "constraint",
        text: "the resume is up to date",
        positionX: 400,
        positionY: 480,
        stopped: null,
        deferredBeliefs: [],
        warnings: [],
      },
      chainLinkTargetName: "Update Resume",
    },
  },
  // Constraint with warnings and stopped
  {
    id: "c3",
    type: "constraint",
    position: { x: 750, y: 480 },
    data: {
      nodeData: {
        id: "c3",
        treeId: "t1",
        type: "constraint",
        text: "I can't figure out the big picture",
        positionX: 750,
        positionY: 480,
        stopped: "factual_verifiable",
        deferredBeliefs: [],
        warnings: ["Contains shutdown language", "Contains abstract placeholder"],
      },
    },
  },
];

const testEdges: Edge[] = [
  { id: "e1", source: "a1", target: "b1", type: "smoothstep" },
  { id: "e2", source: "b1", target: "c1", type: "smoothstep" },
];

export default function NodeTestPage() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <ReactFlow
        nodes={testNodes}
        edges={testEdges}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{
          type: "smoothstep",
          animated: false,
        }}
        fitView
        snapToGrid
        snapGrid={[16, 16]}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
