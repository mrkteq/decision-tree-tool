import { useState, useCallback, useRef, useEffect } from "react";
import { useProjectStore } from "../../store/useProjectStore";
import { getTreeNodes, getTreeStatus } from "../../store/selectors";
import { NODE_COLORS, STATUS_COLORS } from "../../constants";
import type { NodeCategory, TreeData, TreeStatus } from "../../types";

const TYPE_LABELS: Record<NodeCategory, string> = {
  action: "Action",
  belief: "Belief",
  constraint: "Constraint",
};

// ---------- Tree Item ----------

function TreeItem({
  tree,
  isActive,
  onSelect,
}: {
  tree: TreeData;
  isActive: boolean;
  onSelect: () => void;
}) {
  const store = useProjectStore;
  const nodeCount = useProjectStore((s) => getTreeNodes(s, tree.id).length);
  const status: TreeStatus = useProjectStore((s) => getTreeStatus(s, tree.id));

  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Click outside to close menu
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  // Focus rename input
  useEffect(() => {
    if (renaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renaming]);

  const startRename = useCallback(() => {
    setNameDraft(tree.name);
    setRenaming(true);
    setMenuOpen(false);
  }, [tree.name]);

  const saveRename = useCallback(() => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      store.getState().renameTree(tree.id, trimmed);
    }
    setRenaming(false);
  }, [nameDraft, tree.id, store]);

  const startDelete = useCallback(() => {
    setConfirmDelete(true);
    setMenuOpen(false);
  }, []);

  const confirmDeleteTree = useCallback(() => {
    store.getState().deleteTree(tree.id);
    setConfirmDelete(false);
  }, [tree.id, store]);

  if (confirmDelete) {
    return (
      <div
        style={{
          padding: "8px 12px",
          background: "#FEF2F2",
          borderRadius: 4,
          margin: "2px 0",
        }}
      >
        <p style={{ fontSize: 12, color: "#991B1B", margin: "0 0 8px" }}>
          Delete tree &ldquo;{tree.name}&rdquo;? This cannot be undone.
        </p>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={confirmDeleteTree}
            style={{
              fontSize: 11,
              padding: "3px 8px",
              background: "#EF4444",
              color: "white",
              border: "none",
              borderRadius: 3,
              cursor: "pointer",
            }}
          >
            Delete
          </button>
          <button
            onClick={() => setConfirmDelete(false)}
            style={{
              fontSize: 11,
              padding: "3px 8px",
              background: "white",
              border: "1px solid #D1D5DB",
              borderRadius: 3,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={renaming ? undefined : onSelect}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "6px 12px",
        cursor: renaming ? "default" : "pointer",
        background: isActive ? "#EFF6FF" : "transparent",
        borderRadius: 4,
        margin: "1px 0",
        position: "relative",
      }}
    >
      {/* Status dot */}
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: STATUS_COLORS[status],
          flexShrink: 0,
          marginRight: 8,
        }}
      />

      {/* Tree name */}
      {renaming ? (
        <input
          ref={renameInputRef}
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") saveRename();
            if (e.key === "Escape") setRenaming(false);
          }}
          onBlur={saveRename}
          onClick={(e) => e.stopPropagation()}
          style={{
            flex: 1,
            fontSize: 13,
            padding: "1px 4px",
            border: "1px solid #3B82F6",
            borderRadius: 2,
            outline: "none",
            minWidth: 0,
          }}
        />
      ) : (
        <span
          style={{
            flex: 1,
            fontSize: 13,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {tree.name}
        </span>
      )}

      {/* Node count */}
      {!renaming && (
        <span
          style={{
            fontSize: 11,
            color: "#9CA3AF",
            marginLeft: 4,
            flexShrink: 0,
          }}
        >
          {nodeCount}
        </span>
      )}

      {/* Kebab menu */}
      {!renaming && (
        <div
          ref={menuRef}
          style={{ position: "relative", marginLeft: 4, flexShrink: 0 }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "2px 4px",
              fontSize: 14,
              color: "#6B7280",
              lineHeight: 1,
            }}
          >
            &#8942;
          </button>
          {menuOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "100%",
                background: "white",
                border: "1px solid #E5E7EB",
                borderRadius: 4,
                boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                zIndex: 10,
                minWidth: 100,
              }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startRename();
                }}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "6px 12px",
                  fontSize: 12,
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Rename
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startDelete();
                }}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "6px 12px",
                  fontSize: 12,
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#EF4444",
                }}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Sidebar ----------

export default function Sidebar() {
  const store = useProjectStore;
  const project = useProjectStore((s) => s.project);
  const trees = useProjectStore((s) => s.trees);
  const activeTreeId = useProjectStore((s) => s.project?.activeTreeId);

  // Project name editing
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [editingName]);

  const startEditName = useCallback(() => {
    if (!project) return;
    setNameDraft(project.name);
    setEditingName(true);
  }, [project]);

  const saveName = useCallback(() => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      store.getState().renameProject(trimmed);
    }
    setEditingName(false);
  }, [nameDraft, store]);

  // New tree form
  const [showNewTree, setShowNewTree] = useState(false);
  const [newTreeName, setNewTreeName] = useState("");
  const [newTreeEntry, setNewTreeEntry] = useState<NodeCategory>("action");
  const newTreeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showNewTree && newTreeInputRef.current) {
      newTreeInputRef.current.focus();
    }
  }, [showNewTree]);

  const createTree = useCallback(() => {
    const trimmed = newTreeName.trim();
    if (!trimmed) return;
    store.getState().createTree(trimmed, newTreeEntry);
    setNewTreeName("");
    setNewTreeEntry("action");
    setShowNewTree(false);
  }, [newTreeName, newTreeEntry, store]);

  if (!project) return null;

  return (
    <div
      style={{
        width: 240,
        height: "100%",
        borderRight: "1px solid #E5E7EB",
        display: "flex",
        flexDirection: "column",
        background: "#FAFAFA",
        flexShrink: 0,
      }}
    >
      {/* Project name */}
      <div style={{ padding: "12px 12px 8px", borderBottom: "1px solid #E5E7EB" }}>
        {editingName ? (
          <input
            ref={nameInputRef}
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveName();
              if (e.key === "Escape") setEditingName(false);
            }}
            onBlur={saveName}
            style={{
              width: "100%",
              fontSize: 14,
              fontWeight: 600,
              padding: "2px 4px",
              border: "1px solid #3B82F6",
              borderRadius: 3,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        ) : (
          <h2
            onClick={startEditName}
            style={{
              fontSize: 14,
              fontWeight: 600,
              margin: 0,
              cursor: "pointer",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title="Click to rename"
          >
            {project.name}
          </h2>
        )}
      </div>

      {/* Tree list */}
      <div style={{ flex: 1, overflow: "auto", padding: "4px 6px" }}>
        {trees.length === 0 ? (
          <p
            style={{
              fontSize: 12,
              color: "#9CA3AF",
              textAlign: "center",
              padding: "16px 0",
              margin: 0,
            }}
          >
            No trees yet
          </p>
        ) : (
          trees.map((tree) => (
            <TreeItem
              key={tree.id}
              tree={tree}
              isActive={tree.id === activeTreeId}
              onSelect={() => store.getState().setActiveTree(tree.id)}
            />
          ))
        )}
      </div>

      {/* New tree section */}
      <div style={{ borderTop: "1px solid #E5E7EB", padding: 8 }}>
        {showNewTree ? (
          <div>
            <input
              ref={newTreeInputRef}
              value={newTreeName}
              onChange={(e) => setNewTreeName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createTree();
                if (e.key === "Escape") {
                  setShowNewTree(false);
                  setNewTreeName("");
                  setNewTreeEntry("action");
                }
              }}
              placeholder="Tree name"
              style={{
                width: "100%",
                fontSize: 12,
                padding: "4px 6px",
                border: "1px solid #D1D5DB",
                borderRadius: 3,
                outline: "none",
                marginBottom: 6,
                boxSizing: "border-box",
              }}
            />
            <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
              {(["action", "belief", "constraint"] as NodeCategory[]).map(
                (type) => (
                  <button
                    key={type}
                    onClick={() => setNewTreeEntry(type)}
                    style={{
                      flex: 1,
                      fontSize: 10,
                      padding: "3px 0",
                      border:
                        newTreeEntry === type
                          ? `2px solid ${NODE_COLORS[type].border}`
                          : "1px solid #D1D5DB",
                      borderRadius: 3,
                      background:
                        newTreeEntry === type ? NODE_COLORS[type].bg : "white",
                      color: NODE_COLORS[type].text,
                      cursor: "pointer",
                      fontWeight: newTreeEntry === type ? 600 : 400,
                    }}
                  >
                    {TYPE_LABELS[type]}
                  </button>
                )
              )}
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <button
                onClick={createTree}
                disabled={!newTreeName.trim()}
                style={{
                  flex: 1,
                  fontSize: 11,
                  padding: "4px 0",
                  background: newTreeName.trim() ? "#3B82F6" : "#D1D5DB",
                  color: "white",
                  border: "none",
                  borderRadius: 3,
                  cursor: newTreeName.trim() ? "pointer" : "default",
                }}
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowNewTree(false);
                  setNewTreeName("");
                  setNewTreeEntry("action");
                }}
                style={{
                  flex: 1,
                  fontSize: 11,
                  padding: "4px 0",
                  background: "white",
                  border: "1px solid #D1D5DB",
                  borderRadius: 3,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowNewTree(true)}
            style={{
              width: "100%",
              fontSize: 12,
              padding: "6px 0",
              background: "none",
              border: "1px dashed #D1D5DB",
              borderRadius: 4,
              cursor: "pointer",
              color: "#6B7280",
            }}
          >
            + New Tree
          </button>
        )}
      </div>
    </div>
  );
}
