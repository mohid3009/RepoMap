# 🌌 repomap — Backend

**The high-performance analysis engine for codebase architecture.**

This directory contains the FastAPI-powered backend for `repomap`. It handles repository fetching, local extraction, and Abstract Syntax Tree (AST) analysis to build the dependency map.

## 🚀 Key Technologies

- **FastAPI**: Modern, high-performance web framework.
- **Google Generative AI**: Gemini 2.0 integration for architectural insights.
- **Pydantic**: Data validation and settings management.
- **Uvicorn**: Lightning-fast ASGI server.

## 🛠️ Analysis Logic

1.  **Fetching**: Supports GitHub repository zip downloads (with tarpit protection) and direct ZIP file uploads.
2.  **Walking**: Recursively traverses the codebase while aggressively skipping irrelevant directories (`node_modules`, `.git`, `tests`, etc.) to ensure instant performance.
3.  **AST Parsing**: Uses Python's native `ast` module to detect module-level imports and identify function/class symbols.
4.  **Graph Generation**: Constructs a JSON representation of files (nodes) and their import relationships (edges).

## 📊 Development

### Setup
1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the development server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### API Documentation
Once the server is running, visit **`http://localhost:8000/docs`** to explore the interactive Swagger UI.
