import { Handle, Position } from "reactflow";
import type { NodeProps } from "reactflow";
import type { NodeData } from "../../types";
import { NODE_COLORS, LANGUAGE_PREFIXES, STOPPED_STYLE } from "../../constants";

export interface ConstraintNodeData {
  nodeData: NodeData;
  chainLinkTargetName?: string;
}

const colors = NODE_COLORS.constraint;
const prefix = LANGUAGE_PREFIXES.constraint;

export default function ConstraintNode({ data }: NodeProps<ConstraintNodeData>) {
  const { nodeData, chainLinkTargetName } = data;
  const isStopped = nodeData.stopped !== null;
  const hasWarnings = nodeData.warnings.length > 0;

  return (
    <div
      style={{
        position: "relative",
        minWidth: 240,
      }}
    >
      {/* Handles positioned at diamond vertices */}
      <Handle type="target" position={Position.Top} style={{ top: 0 }} />

      {/* Diamond shape via clip-path */}
      <div
        style={{
          clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
          background: colors.bg,
          minWidth: 240,
          padding: "28% 20% 28% 20%",
          position: "relative",
          ...(isStopped ? { opacity: STOPPED_STYLE.opacity } : {}),
        }}
      >
        {/* Border simulation via inset box-shadow won't work with clip-path,
            so we use a background trick: an outer clipped div as border
            with an inner clipped div as fill */}
        <div
          style={{
            color: colors.prefix,
            fontSize: 11,
            fontWeight: 500,
            marginBottom: 4,
            lineHeight: 1.3,
            textAlign: "center",
          }}
        >
          {prefix}
        </div>

        <div
          style={{
            color: colors.text,
            fontSize: 13,
            lineHeight: 1.4,
            wordWrap: "break-word",
            minHeight: 18,
            textAlign: "center",
          }}
        >
          {nodeData.text || (
            <span style={{ color: colors.prefix, fontStyle: "italic" }}>{prefix}</span>
          )}
        </div>
      </div>

      {/* Border layer behind the fill — rendered as a slightly larger diamond */}
      <div
        style={{
          position: "absolute",
          inset: -2,
          clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
          background: colors.border,
          zIndex: -1,
          ...(isStopped
            ? {
                background: `repeating-linear-gradient(
                  90deg,
                  ${colors.border} 0px,
                  ${colors.border} 6px,
                  transparent 6px,
                  transparent 12px
                )`,
              }
            : {}),
        }}
      />

      {hasWarnings && (
        <div
          style={{
            position: "absolute",
            top: "10%",
            right: "20%",
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#F59E0B",
            zIndex: 1,
          }}
        />
      )}

      {chainLinkTargetName && (
        <div
          style={{
            position: "absolute",
            bottom: "12%",
            left: "50%",
            transform: "translateX(-50%)",
            background: colors.border,
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            padding: "1px 6px",
            borderRadius: 4,
            whiteSpace: "nowrap",
            zIndex: 1,
          }}
        >
          {chainLinkTargetName}
        </div>
      )}

      {!isStopped && <Handle type="source" position={Position.Bottom} style={{ bottom: 0 }} />}
    </div>
  );
}
