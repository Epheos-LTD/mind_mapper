# MindMapper

A high-performance, local-first visual canvas for brainstorming, organizing thoughts, and mapping ideas with synaptic connections, squircle nodes, and freehand drawing.

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest-729B1B?logo=vitest)](https://vitest.dev/)

---

## Features

- **Brainstorming via Synaptic Neurons**: Represent ideas as neural concepts connected by curved Bezier synapses that dynamically adjust angles and anchors.
- **Hardware-Accelerated Squircle Geometry**: Premium superellipse geometry calculation for all node shapes.
- **Freehand Pen Tool**: Switch seamlessly between structured nodes and sketch annotations.
- **100% Local-First & Zero Telemetry**: All mind maps are stored directly in your browser's `localStorage` / `IndexedDB`. No account, no cloud lock-in, and zero analytics trackers.
- **Instant High-Resolution Export**: Export your mind maps to crisp 2x Retina PNGs (with Light, Dark, or Transparent backgrounds) or share raw JSON files.
- **Command-Based Undo/Redo**: Full history timeline with `Ctrl+Z` / `Ctrl+Y` support across all actions (create, edit, drag, connect, delete).
- **Dark & Light Mode**: Built-in sleek dark mode, light mode, and system preference detection.
- **Starter Templates**: Pre-loaded with interactive guides and templates for brainstorming and architecture diagrams.

---

## Quick Start

### Prerequisites
- **Node.js**: v18.17.0 or higher
- **Package Manager**: `pnpm` (recommended), `npm`, or `yarn`

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-username/mind_mapper.git
cd mind_mapper
```

2. Install dependencies:
```bash
pnpm install
```

3. Start the development server:
```bash
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Keyboard Shortcuts

| Shortcut | Description |
| :--- | :--- |
| **`N`** | Toggle Pen Tool / Neuron Mode |
| **`C`** | Toggle Connection Mode |
| **`Double Click`** | Inline edit neuron text |
| **`Space + Drag`** | Pan canvas |
| **`Ctrl + Scroll`** | Smooth zoom in / out |
| **`F`** | Fit & center content to viewport |
| **`Ctrl + Z`** | Undo last action |
| **`Ctrl + Y` / `Ctrl + Shift + Z`** | Redo action |
| **`Delete` / `Backspace`** | Delete selected element |
| **`X`** | Clear canvas (press twice to confirm) |
| **`Escape`** | Deselect element / Cancel active mode |

---

## Self-Hosting with Docker

You can self-host MindMapper instantly on any server using Docker:

### Using Docker Compose

```yaml
version: '3.8'

services:
  mindmapper:
    build: .
    ports:
      - "3000:3000"
    restart: unless-stopped
    environment:
      - NODE_ENV=production
```

Run:
```bash
docker compose up -d
```

### Direct Docker Run

```bash
docker build -t mind_mapper .
docker run -p 3000:3000 -d mind_mapper
```

---

## Architecture & Project Structure

```
mind_mapper/
├── app/
│   ├── layout.tsx              # Root HTML & theme provider
│   ├── page.tsx                # Dashboard: Mind map grid & templates
│   ├── map/[id]/page.tsx       # Fullscreen interactive canvas editor
│   └── globals.css             # Tailwind design tokens & variables
├── components/
│   ├── canvas/                 # Custom HTML5 canvas engine & toolbars
│   ├── dashboard/              # Map cards, templates, and dialogs
│   ├── theme/                  # Theme provider & mode switcher
│   └── ui/                     # Accessible UI components (Radix)
├── lib/
│   ├── canvas/                 # Squircle math, Bezier curves, undo/redo
│   ├── storage/                # LocalStorage & template definitions
│   └── utils/                  # High-DPI PNG & JSON exporter/importers
└── __tests__/                  # Vitest test suite
```

---

## Running Tests

Run the Vitest test suite:
```bash
# Run unit tests
pnpm test:run

# Run tests in watch mode
pnpm test

# Type check
pnpm typecheck
```

---

## Contributing

Contributions are welcome! Please check out [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and development process.

---

## License

This project is licensed under the **Apache License 2.0**. See the [LICENSE](LICENSE) file for details.
