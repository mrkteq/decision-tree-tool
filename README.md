# Decision-Tree Thinking Tool

A browser-based tool for structuring decisions using the Action-Belief-Constraint framework.

Every piece of cognitive content is classified as exactly one of three node types:

- **Action** -- "I will ..."
- **Belief** -- "If I do that, then ..."
- **Constraint** -- "This cannot proceed unless ..."

Nodes follow a strict transition cycle: **Action -> Belief -> Constraint -> Action**.

A branch stops when the next step would be emotional, require guessing psychology, or when the constraint is factual and verifiable.

## Views

- **Tree View** -- Interactive node graph (ReactFlow). Drag from a handle to create connected nodes automatically.
- **Column View** -- Three-column layout grouped by type. Drag cards between columns to reclassify.
- **Chain View** -- Read-only overview of all trees and their chain links.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `A` / `B` / `C` | Create Action / Belief / Constraint node |
| `Delete` | Discard selected node to noise bin |
| `S` | Toggle stopped state |
| `1` / `2` / `3` | Switch to Tree / Column / Chain view |
| `Tab` | Cycle through trees |
| `Esc` | Deselect node |

## Tech Stack

React 18, TypeScript, Vite, Zustand, ReactFlow, Dexie (IndexedDB), dagre.

## Development

```
npm install
npm run dev
```

## Build

```
npm run build
```

## Deploy

Deploys automatically to GitHub Pages on push to `main`. To set up:

1. Push to GitHub as `decision-tree-tool`
2. Go to Settings -> Pages -> Source -> GitHub Actions
