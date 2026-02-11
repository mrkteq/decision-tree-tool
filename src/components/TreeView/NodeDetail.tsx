import { useCallback, useEffect, useRef, useState } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import type { NodeCategory, StopReason } from "../../types";
import { NODE_COLORS, LANGUAGE_PREFIXES } from "../../constants";

const TYPE_LABELS: Record<NodeCategory, string> = {
  action: "Action",
  belief: "Belief",
  constraint: "Constraint",
};

const STOP_REASON_LABELS: Record<StopReason, string> = {
  emotional: "Next step would be emotional",
  other_persons_psychology: "Requires guessing another person's psychology",
  factual_verifiable: "Factual and verifiable",
};

export default function NodeDetail() {
  const selectedNodeId = useProjectStore((s) => s.selectedNodeId);
  const node = useProjectStore((s) =>
    s.selectedNodeId ? s.nodes.find((n) => n.id === s.selectedNodeId) ?? null : null
  );
  const edges = useProjectStore((s) => s.edges);
  const chainLinks = useProjectStore((s) => s.chainLinks);
  const trees = useProjectStore((s) => s.trees);
  const store = useProjectStore;

  // --- Escape key to close ---
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        store.getState().setSelectedNode(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [store]);

  if (!selectedNodeId || !node) return null;

  const colors = NODE_COLORS[node.type];

  return (
    <div
      style={{
        width: 320,
        minWidth: 320,
        height: "100%",
        borderLeft: "1px solid #E5E7EB",
        background: "#fff",
        overflowY: "auto",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* 1. Type indicator + reclassify */}
      <TypeSection nodeId={node.id} nodeType={node.type} />

      {/* 2. Text editor */}
      <TextSection
        nodeId={node.id}
        nodeType={node.type}
        text={node.text}
        prefixColor={colors.prefix}
      />

      {/* 3. Warnings */}
      {node.warnings.length > 0 && (
        <WarningsSection warnings={node.warnings} />
      )}

      {/* 4. Stop controls */}
      <StopSection
        nodeId={node.id}
        stopped={node.stopped}
        outgoingEdgeIds={edges
          .filter((e) => e.sourceNodeId === node.id)
          .map((e) => e.id)}
      />

      {/* 5. Deferred beliefs (action only) */}
      {node.type === "action" && (
        <DeferredBeliefsSection
          nodeId={node.id}
          deferredBeliefs={node.deferredBeliefs}
        />
      )}

      {/* 6. Chain link (constraint only) */}
      {node.type === "constraint" && (
        <ChainLinkSection
          nodeId={node.id}
          treeId={node.treeId}
          chainLinks={chainLinks}
          trees={trees}
        />
      )}

      {/* 7. Discard button */}
      <DiscardSection nodeId={node.id} />
    </div>
  );
}

// ---------- 1. Type Section ----------

function TypeSection({ nodeId, nodeType }: { nodeId: string; nodeType: NodeCategory }) {
  const [open, setOpen] = useState(false);
  const store = useProjectStore;
  const colors = NODE_COLORS[nodeType];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            background: colors.bg,
            color: colors.text,
            border: `1px solid ${colors.border}`,
            padding: "2px 10px",
            borderRadius: 4,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {TYPE_LABELS[nodeType]}
        </span>
        <button
          onClick={() => setOpen(!open)}
          style={{
            background: "none",
            border: "1px solid #D1D5DB",
            borderRadius: 4,
            padding: "2px 8px",
            fontSize: 12,
            cursor: "pointer",
            color: "#6B7280",
          }}
        >
          {open ? "Cancel" : "Change"}
        </button>
      </div>
      {open && (
        <div style={{ marginTop: 8 }}>
          <p style={{ fontSize: 11, color: "#D97706", marginBottom: 4 }}>
            Changing type may invalidate connections.
          </p>
          <div style={{ display: "flex", gap: 4 }}>
            {(["action", "belief", "constraint"] as const).map((type) => {
              if (type === nodeType) return null;
              const c = NODE_COLORS[type];
              return (
                <button
                  key={type}
                  onClick={() => {
                    store.getState().reclassifyNode(nodeId, type);
                    setOpen(false);
                  }}
                  style={{
                    background: c.bg,
                    color: c.text,
                    border: `1px solid ${c.border}`,
                    padding: "2px 10px",
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  {TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- 2. Text Section ----------

function TextSection({
  nodeId,
  nodeType,
  text,
  prefixColor,
}: {
  nodeId: string;
  nodeType: NodeCategory;
  text: string;
  prefixColor: string;
}) {
  const store = useProjectStore;
  const [localText, setLocalText] = useState(text);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevNodeIdRef = useRef(nodeId);
  const localTextRef = useRef(localText);
  localTextRef.current = localText;
  const nodeIdRef = useRef(nodeId);
  nodeIdRef.current = nodeId;

  // Sync local text when switching nodes
  if (prevNodeIdRef.current !== nodeId) {
    prevNodeIdRef.current = nodeId;
    setLocalText(text);
  }

  // Also sync if text changes externally (e.g. undo) while same node selected
  useEffect(() => {
    setLocalText(text);
  }, [text]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newText = e.target.value;
      setLocalText(newText);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        store.getState().updateNodeText(nodeId, newText);
      }, 300);
    },
    [nodeId, store]
  );

  // Flush pending text on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        store.getState().updateNodeText(nodeIdRef.current, localTextRef.current);
      }
    };
  }, [store]);

  // Auto-grow textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = ta.scrollHeight + "px";
    }
  }, [localText]);

  return (
    <div>
      <div
        style={{
          color: prefixColor,
          fontSize: 12,
          fontWeight: 500,
          marginBottom: 4,
        }}
      >
        {LANGUAGE_PREFIXES[nodeType]}
      </div>
      <textarea
        ref={textareaRef}
        value={localText}
        onChange={handleChange}
        placeholder="Enter text..."
        style={{
          width: "100%",
          border: "1px solid #D1D5DB",
          borderRadius: 6,
          padding: 8,
          fontSize: 13,
          lineHeight: 1.5,
          resize: "none",
          overflow: "hidden",
          minHeight: 60,
          fontFamily: "inherit",
        }}
      />
    </div>
  );
}

// ---------- 3. Warnings Section ----------

function WarningsSection({ warnings }: { warnings: string[] }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 600, color: "#92400E", marginBottom: 4 }}>
        Warnings
      </div>
      {warnings.map((w, i) => (
        <div
          key={i}
          style={{
            borderLeft: "3px solid #F59E0B",
            paddingLeft: 8,
            fontSize: 12,
            color: "#92400E",
            marginBottom: 4,
            lineHeight: 1.4,
          }}
        >
          {w}
        </div>
      ))}
    </div>
  );
}

// ---------- 4. Stop Section ----------

function StopSection({
  nodeId,
  stopped,
  outgoingEdgeIds,
}: {
  nodeId: string;
  stopped: string | null;
  outgoingEdgeIds: string[];
}) {
  const store = useProjectStore;
  const [confirmingStop, setConfirmingStop] = useState(false);

  const isStopped = stopped !== null;

  const handleToggle = useCallback(() => {
    if (isStopped) {
      store.getState().clearStopped(nodeId);
    } else {
      if (outgoingEdgeIds.length > 0) {
        setConfirmingStop(true);
      } else {
        // Show reason selector — default to first reason
        store.getState().markStopped(nodeId, "emotional");
      }
    }
  }, [isStopped, nodeId, outgoingEdgeIds, store]);

  const handleConfirmRemoveEdges = useCallback(() => {
    for (const edgeId of outgoingEdgeIds) {
      store.getState().deleteEdge(edgeId);
    }
    store.getState().markStopped(nodeId, "emotional");
    setConfirmingStop(false);
  }, [nodeId, outgoingEdgeIds, store]);

  const handleReasonChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      store.getState().markStopped(nodeId, e.target.value as StopReason);
    },
    [nodeId, store]
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 500, color: "#374151" }}>
          Mark as stopped
        </label>
        <button
          onClick={handleToggle}
          style={{
            width: 36,
            height: 20,
            borderRadius: 10,
            border: "none",
            background: isStopped ? "#3B82F6" : "#D1D5DB",
            cursor: "pointer",
            position: "relative",
            transition: "background 0.2s",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 2,
              left: isStopped ? 18 : 2,
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: "#fff",
              transition: "left 0.2s",
              boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
            }}
          />
        </button>
      </div>

      {confirmingStop && (
        <div
          style={{
            background: "#FEF3C7",
            border: "1px solid #F59E0B",
            borderRadius: 6,
            padding: 10,
            marginBottom: 8,
            fontSize: 12,
          }}
        >
          <p style={{ color: "#92400E", marginBottom: 6 }}>
            This node has {outgoingEdgeIds.length} outgoing connection{outgoingEdgeIds.length > 1 ? "s" : ""}. They must be removed to mark it as stopped. Remove them?
          </p>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={handleConfirmRemoveEdges}
              style={{
                background: "#DC2626",
                color: "#fff",
                border: "none",
                borderRadius: 4,
                padding: "4px 10px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Remove &amp; stop
            </button>
            <button
              onClick={() => setConfirmingStop(false)}
              style={{
                background: "#fff",
                color: "#374151",
                border: "1px solid #D1D5DB",
                borderRadius: 4,
                padding: "4px 10px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {isStopped && (
        <select
          value={stopped}
          onChange={handleReasonChange}
          style={{
            width: "100%",
            border: "1px solid #D1D5DB",
            borderRadius: 4,
            padding: "4px 8px",
            fontSize: 12,
            color: "#374151",
          }}
        >
          {(Object.entries(STOP_REASON_LABELS) as [StopReason, string][]).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            )
          )}
        </select>
      )}
    </div>
  );
}

// ---------- 5. Deferred Beliefs Section ----------

function DeferredBeliefsSection({
  nodeId,
  deferredBeliefs,
}: {
  nodeId: string;
  deferredBeliefs: string[];
}) {
  const store = useProjectStore;
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (adding && inputRef.current) {
      inputRef.current.focus();
    }
  }, [adding]);

  const handleAdd = useCallback(() => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    store.getState().addDeferredBelief(nodeId, trimmed);
    setNewText("");
    setAdding(false);
  }, [nodeId, newText, store]);

  return (
    <div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "#374151",
          marginBottom: 4,
        }}
      >
        Deferred Beliefs
      </div>
      {deferredBeliefs.map((belief, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 4,
            marginBottom: 4,
            fontSize: 12,
            color: "#4B5563",
          }}
        >
          <span style={{ flex: 1, lineHeight: 1.4 }}>{belief}</span>
          <button
            onClick={() => store.getState().removeDeferredBelief(nodeId, i)}
            style={{
              background: "none",
              border: "none",
              color: "#9CA3AF",
              cursor: "pointer",
              fontSize: 14,
              lineHeight: 1,
              padding: 0,
              flexShrink: 0,
            }}
            title="Remove"
          >
            x
          </button>
        </div>
      ))}
      {adding ? (
        <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
          <input
            ref={inputRef}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); handleAdd(); }
              if (e.key === "Escape") { setAdding(false); setNewText(""); }
            }}
            placeholder="Deferred belief text..."
            style={{
              flex: 1,
              border: "1px solid #D1D5DB",
              borderRadius: 4,
              padding: "3px 6px",
              fontSize: 12,
            }}
          />
          <button
            onClick={handleAdd}
            style={{
              background: "#3B82F6",
              color: "#fff",
              border: "none",
              borderRadius: 4,
              padding: "3px 8px",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Add
          </button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          style={{
            background: "none",
            border: "1px dashed #D1D5DB",
            borderRadius: 4,
            padding: "4px 8px",
            fontSize: 12,
            color: "#6B7280",
            cursor: "pointer",
            width: "100%",
            marginTop: 4,
          }}
        >
          + Add deferred belief
        </button>
      )}
    </div>
  );
}

// ---------- 6. Chain Link Section ----------

function ChainLinkSection({
  nodeId,
  treeId,
  chainLinks,
  trees,
}: {
  nodeId: string;
  treeId: string;
  chainLinks: { id: string; sourceNodeId: string; sourceTreeId: string; targetTreeId: string }[];
  trees: { id: string; name: string }[];
}) {
  const store = useProjectStore;

  const existingLink = chainLinks.find((cl) => cl.sourceNodeId === nodeId);
  const linkedTree = existingLink
    ? trees.find((t) => t.id === existingLink.targetTreeId)
    : null;
  const otherTrees = trees.filter((t) => t.id !== treeId);

  const handleSelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const targetTreeId = e.target.value;
      if (!targetTreeId) return;
      store.getState().createChainLink(treeId, nodeId, targetTreeId);
    },
    [nodeId, treeId, store]
  );

  return (
    <div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "#374151",
          marginBottom: 4,
        }}
      >
        Chain Link
      </div>
      {existingLink && linkedTree ? (
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
          <button
            onClick={() => store.getState().setActiveTree(linkedTree.id)}
            style={{
              background: NODE_COLORS.constraint.bg,
              color: NODE_COLORS.constraint.text,
              border: `1px solid ${NODE_COLORS.constraint.border}`,
              borderRadius: 4,
              padding: "2px 8px",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            {linkedTree.name}
          </button>
          <button
            onClick={() => store.getState().deleteChainLink(existingLink.id)}
            style={{
              background: "none",
              border: "1px solid #D1D5DB",
              borderRadius: 4,
              padding: "2px 8px",
              fontSize: 12,
              cursor: "pointer",
              color: "#6B7280",
            }}
          >
            Remove link
          </button>
        </div>
      ) : otherTrees.length > 0 ? (
        <select
          value=""
          onChange={handleSelect}
          style={{
            width: "100%",
            border: "1px solid #D1D5DB",
            borderRadius: 4,
            padding: "4px 8px",
            fontSize: 12,
            color: "#374151",
          }}
        >
          <option value="">Link to tree...</option>
          {otherTrees.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      ) : (
        <p style={{ fontSize: 12, color: "#9CA3AF" }}>No other trees to link to.</p>
      )}
    </div>
  );
}

// ---------- 7. Discard Section ----------

function DiscardSection({ nodeId }: { nodeId: string }) {
  const store = useProjectStore;
  const [confirming, setConfirming] = useState(false);

  return (
    <div style={{ marginTop: "auto", paddingTop: 8 }}>
      {confirming ? (
        <div
          style={{
            background: "#FEF2F2",
            border: "1px solid #EF4444",
            borderRadius: 6,
            padding: 10,
            fontSize: 12,
          }}
        >
          <p style={{ color: "#991B1B", marginBottom: 6 }}>
            Move this node to the noise bin? Connected edges will be removed.
          </p>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={() => {
                store.getState().moveToNoiseBin(nodeId);
                store.getState().setSelectedNode(null);
              }}
              style={{
                background: "#DC2626",
                color: "#fff",
                border: "none",
                borderRadius: 4,
                padding: "4px 10px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Discard
            </button>
            <button
              onClick={() => setConfirming(false)}
              style={{
                background: "#fff",
                color: "#374151",
                border: "1px solid #D1D5DB",
                borderRadius: 4,
                padding: "4px 10px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          style={{
            width: "100%",
            background: "none",
            border: "1px solid #EF4444",
            borderRadius: 6,
            padding: "6px 12px",
            fontSize: 13,
            color: "#DC2626",
            cursor: "pointer",
          }}
        >
          Discard
        </button>
      )}
    </div>
  );
}
