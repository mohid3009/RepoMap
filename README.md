# 🌌 repomap

**Interactive Codebase Cartography & AI Architecture Intelligence**

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React Flow](https://img.shields.io/badge/ReactFlow-FF4081?style=for-the-badge)](https://reactflow.dev/)
[![Google Gemini](https://img.shields.io/badge/Gemini_2.0-8E75C2?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)

`repomap` is a high-performance codebase analysis engine that transforms complex directory structures into interactive, visual dependency maps. It uses a hybrid DAG layout system and Google Gemini AI to provide profound architectural insights, complexity analysis, and structural visibility.

---

## ✨ Key Features

- **🚀 Instant Repository Mapping**: Paste a GitHub URL or drop a `.zip` archive to visualize your entire architecture in seconds.
- **🗺️ Hybrid DAG Layout Engine**: Uses `dagre` to separate connected dependency flows from isolated standalone files, ensuring clarity even in massive codebases.
- **🧠 AI Architecture Intelligence**: Deep-integrated with Google Gemini 2.0 to generate structural summaries, identify pattern anti-patterns, and suggest refactors.
- **📊 Precision Engineering Metrics**: Real-time analysis of Lines of Code (LoC), cyclomatic complexity estimation, and language distribution.
- **✨ Astral Aesthetic UI**: A high-end "Precision Engineering" interface featuring a starry background, fluid animations, and a vibrant color-coded system traces.
- **🔍 Granular Exploration**: Drill down into specific files to view metadata, symbol lists, and AI-generated explanations.

---

## 🛠️ Architecture

`repomap` is built with a decoupled modern architecture:

*   **Frontend**: A high-speed React application built with Vite. It leverages `React Flow` for the graph canvas and `dagre` for complex layout computation.
*   **Backend**: A robust FastAPI (Python) server that handles repository fetching (with tarpit protection), ZIP parsing, and AST (Abstract Syntax Tree) analysis.
*   **Intelligence Layer**: Integrates with Google Generative AI (Gemini) for high-level semantic understanding of code patterns.

---

## 🚀 Getting Started

For detailed instructions on local setup and production deployment, please refer to the **[Deployment Guide](./DEPLOYMENT.md)**.


### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
# If you don't have one, get one at https://aistudio.google.com

# Start the server
uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install

# Start development server
npm run dev
```

Visit **`http://localhost:5173`** to begin mapping.

---

## 🎨 Layout Philosophy

`repomap` solves the "jumbled grid" problem in dependency visualization:
1.  **Directed Flow**: Files that import/export each other are arranged in a logical Top-to-Bottom branching tree.
2.  **Isolated Grid**: Standalone files (config, markdown, isolated scripts) are grouped into a neat, high-density grid on the right to preserve the focus on the core architecture.

---

## 🛡️ License
MIT License - Copyright (c) 2026 repomap Team
