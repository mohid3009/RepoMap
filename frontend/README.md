# 🌌 repomap — Frontend

**The high-performance visualization layer for codebase architecture.**

This directory contains the React-based frontend for `repomap`. It is built with **Vite** for speed and leverages **React Flow** for interactive graph rendering.

## 🚀 Key Technologies

- **React 18** + **Vite**
- **React Flow**: Core graph visualization engine.
- **Dagre**: Directed graph layout computation.
- **Lucide React**: Modern iconography.
- **Axios**: API communication with the FastAPI backend.

## 🛠️ Development

### Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

### Architecture Details
- **`src/pages/DashboardPage.jsx`**: The primary workspace. Handles analytics state and layout orchestration.
- **`src/components/FileNode.jsx`**: Custom React Flow node component with language-specific styling and metrics.
- **`src/components/AstralBackground.jsx`**: The immersive canvas background featuring twinkling star fields.

## 🎨 Styling System
The project uses a custom Vanilla CSS design system (found in `src/index.css`) based on the "Precision Engineering" aesthetic:
- **Primary Color**: `#a200ff` (Vibrant Purple)
- **Background**: Deep space gradients (`#04060c` to `#070c14`)
- **Typography**: Space Grotesk (UI) and JetBrains Mono (Technical data)
