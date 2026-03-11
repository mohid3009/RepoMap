"""
repomap - FastAPI Backend
"""
import os
import ast
import re
import json
import zipfile
import tempfile
import shutil
from pathlib import Path
from typing import Optional
from collections import defaultdict

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import google.generativeai as genai

app = FastAPI(title="repomap API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# ─── Models ──────────────────────────────────────────────────────────────────

class AnalysisRequest(BaseModel):
    file_path: str
    content: str

class AIInsightRequest(BaseModel):
    file_contents: dict  # {filename: content}
    graph_summary: dict  # nodes/edges summary

# ─── Language Detection ───────────────────────────────────────────────────────

LANG_MAP = {
    ".py": "python", ".js": "javascript", ".jsx": "javascript",
    ".ts": "typescript", ".tsx": "typescript", ".java": "java",
    ".cpp": "cpp", ".c": "c", ".cs": "csharp", ".go": "go",
    ".rs": "rust", ".rb": "ruby", ".php": "php", ".swift": "swift",
    ".kt": "kotlin", ".scala": "scala", ".html": "html", ".css": "css",
    ".json": "json", ".yaml": "yaml", ".yml": "yaml", ".md": "markdown",
    ".sh": "shell", ".bash": "shell", ".zsh": "shell",
}

SKIP_DIRS = {
    "node_modules", ".git", "__pycache__", ".venv", "venv", "env",
    "dist", "build", ".next", ".nuxt", ".cache", "coverage",
    ".pytest_cache", ".mypy_cache", "target", "out", "bin", "obj",
    "docs", "tests", "test", "examples", "vendor", "__tests__",
    "fixtures", ".github", ".idea", ".vscode"
}

SKIP_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp",
    ".mp4", ".mp3", ".wav", ".pdf", ".zip", ".tar", ".gz",
    ".lock", ".log", ".min.js", ".min.css",
}

# ─── Parsers ─────────────────────────────────────────────────────────────────

def extract_python_imports(content: str, file_path: str) -> list[dict]:
    """Extract imports from Python files."""
    imports = []
    try:
        tree = ast.parse(content)
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    imports.append({"module": alias.name, "type": "import"})
            elif isinstance(node, ast.ImportFrom):
                module = node.module or ""
                imports.append({"module": module, "type": "from_import", "level": node.level})
    except SyntaxError:
        # Fallback regex
        for match in re.finditer(r'^(?:from\s+([\w.]+)\s+import|import\s+([\w.,\s]+))', content, re.MULTILINE):
            mod = match.group(1) or match.group(2)
            if mod:
                imports.append({"module": mod.strip(), "type": "import"})
    return imports


def extract_js_imports(content: str) -> list[dict]:
    """Extract imports from JS/TS files."""
    imports = []
    patterns = [
        r'import\s+.*?\s+from\s+[\'"]([^\'"]+)[\'"]',
        r'require\s*\(\s*[\'"]([^\'"]+)[\'"]\s*\)',
        r'import\s*\(\s*[\'"]([^\'"]+)[\'"]\s*\)',
    ]
    for pattern in patterns:
        for match in re.finditer(pattern, content, re.MULTILINE):
            imports.append({"module": match.group(1), "type": "import"})
    return imports


def extract_functions_classes(content: str, lang: str) -> dict:
    """Extract top-level symbols from source files."""
    result = {"functions": [], "classes": [], "exports": []}

    if lang == "python":
        try:
            tree = ast.parse(content)
            for node in ast.walk(tree):
                if isinstance(node, ast.FunctionDef):
                    result["functions"].append(node.name)
                elif isinstance(node, ast.AsyncFunctionDef):
                    result["functions"].append(node.name)
                elif isinstance(node, ast.ClassDef):
                    result["classes"].append(node.name)
        except Exception:
            pass
    elif lang in ("javascript", "typescript"):
        # Functions
        for m in re.finditer(r'(?:export\s+)?(?:async\s+)?function\s+(\w+)', content):
            result["functions"].append(m.group(1))
        # Arrow functions assigned to const
        for m in re.finditer(r'(?:export\s+)?const\s+(\w+)\s*=\s*(?:async\s+)?\(', content):
            result["functions"].append(m.group(1))
        # Classes
        for m in re.finditer(r'class\s+(\w+)', content):
            result["classes"].append(m.group(1))
        # Exports
        for m in re.finditer(r'export\s+(?:default\s+)?(\w+)', content):
            result["exports"].append(m.group(1))

    return result


def count_lines_complexity(content: str) -> dict:
    """Count lines and estimate complexity."""
    lines = content.split('\n')
    total = len(lines)
    blank = sum(1 for l in lines if not l.strip())
    comments = sum(1 for l in lines if l.strip().startswith(('#', '//', '/*', '*', '"""', "'''")))

    # Simple cyclomatic complexity estimate
    complexity_keywords = ['if ', 'elif ', 'else:', 'for ', 'while ', 'try:', 'except',
                          'switch', 'case', '&&', '||', '?', 'catch', 'finally']
    complexity = 1
    for kw in complexity_keywords:
        complexity += content.count(kw)

    return {
        "total": total,
        "blank": blank,
        "comments": comments,
        "code": total - blank - comments,
        "complexity": min(complexity, 100),
    }


# ─── Graph Builder ────────────────────────────────────────────────────────────

def build_graph(file_map: dict) -> dict:
    """Build a dependency graph from parsed files."""
    nodes = []
    edges = []
    node_ids = {}

    # Create nodes
    for i, (filepath, data) in enumerate(file_map.items()):
        node_id = f"node_{i}"
        node_ids[filepath] = node_id
        nodes.append({
            "id": node_id,
            "label": Path(filepath).name,
            "path": filepath,
            "lang": data.get("lang", "unknown"),
            "lines": data.get("lines", {}),
            "symbols": data.get("symbols", {}),
            "size": data.get("size", 0),
        })

    # Create edges based on imports
    for filepath, data in file_map.items():
        src_id = node_ids[filepath]
        imports = data.get("imports", [])
        for imp in imports:
            module = imp["module"]
            # Try to resolve relative imports
            for target_path, target_id in node_ids.items():
                target_name = Path(target_path).stem
                target_parts = Path(target_path).parts
                if (module == target_name or
                    module.endswith(f".{target_name}") or
                    any(part == module for part in target_parts)):
                    if src_id != target_id:
                        edge = {"source": src_id, "target": target_id, "type": "import"}
                        if edge not in edges:
                            edges.append(edge)
                        break

    return {"nodes": nodes, "edges": edges}


# ─── Core Analysis ────────────────────────────────────────────────────────────

def analyze_directory(root_path: str) -> dict:
    """Walk a directory and analyze all source files."""
    file_map = {}
    stats = {
        "total_files": 0,
        "total_lines": 0,
        "languages": defaultdict(int),
        "largest_files": [],
    }

    MAX_FILES = 400

    for dirpath, dirnames, filenames in os.walk(root_path):
        if stats["total_files"] >= MAX_FILES:
            break

        # Skip unwanted directories in-place
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]

        for filename in filenames:
            if stats["total_files"] >= MAX_FILES:
                break
                
            ext = Path(filename).suffix.lower()
            if ext in SKIP_EXTENSIONS:
                continue

            full_path = os.path.join(dirpath, filename)
            rel_path = os.path.relpath(full_path, root_path).replace("\\", "/")
            lang = LANG_MAP.get(ext, "text")

            try:
                with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
            except Exception:
                continue

            file_size = len(content)
            lines_data = count_lines_complexity(content)

            # Extract imports based on language
            imports = []
            lang_key = lang
            if lang in ("python",):
                imports = extract_python_imports(content, rel_path)
            elif lang in ("javascript", "typescript"):
                imports = extract_js_imports(content)

            symbols = extract_functions_classes(content, lang)

            file_map[rel_path] = {
                "path": rel_path,
                "lang": lang,
                "size": file_size,
                "lines": lines_data,
                "imports": imports,
                "symbols": symbols,
                "content_preview": content[:500],
            }

            stats["total_files"] += 1
            stats["total_lines"] += lines_data["total"]
            stats["languages"][lang] += 1
            stats["largest_files"].append({"path": rel_path, "lines": lines_data["total"]})

    # Sort largest files
    stats["largest_files"].sort(key=lambda x: x["lines"], reverse=True)
    stats["largest_files"] = stats["largest_files"][:10]
    stats["languages"] = dict(stats["languages"])

    graph = build_graph(file_map)

    return {
        "files": file_map,
        "graph": graph,
        "stats": stats,
    }


# ─── Routes ──────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "repomap API", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "ok", "gemini_configured": bool(GEMINI_API_KEY)}


@app.post("/api/analyze/zip")
async def analyze_zip(file: UploadFile = File(...)):
    """Analyze a ZIP archive of a codebase."""
    if not file.filename.endswith(".zip"):
        raise HTTPException(400, "Only .zip files are supported")

    tmp_dir = tempfile.mkdtemp()
    try:
        # Save uploaded zip
        zip_path = os.path.join(tmp_dir, "upload.zip")
        content = await file.read()
        with open(zip_path, "wb") as f:
            f.write(content)

        # Extract
        extract_dir = os.path.join(tmp_dir, "extracted")
        os.makedirs(extract_dir)
        with zipfile.ZipFile(zip_path, 'r') as z:
            z.extractall(extract_dir)

        # Find the actual root (skip single wrapper folder if present)
        entries = os.listdir(extract_dir)
        if len(entries) == 1 and os.path.isdir(os.path.join(extract_dir, entries[0])):
            actual_root = os.path.join(extract_dir, entries[0])
        else:
            actual_root = extract_dir

        result = analyze_directory(actual_root)
        result["project_name"] = file.filename.replace(".zip", "")
        return JSONResponse(content=result)

    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.post("/api/analyze/github")
async def analyze_github(payload: dict):
    """Analyze a GitHub repository by URL (downloads zip)."""
    import urllib.request

    repo_url = payload.get("url", "").strip().rstrip("/")
    if not repo_url:
        raise HTTPException(400, "No URL provided")

    # Convert GitHub URL to zip URL
    if "github.com" in repo_url:
        # Use HEAD.zip to automatically download the default branch (main/master)
        zip_url = repo_url.rstrip("/") + "/archive/HEAD.zip"
        project_name = repo_url.split("/")[-1]
    else:
        raise HTTPException(400, "Only GitHub URLs are supported")

    tmp_dir = tempfile.mkdtemp()
    try:
        zip_path = os.path.join(tmp_dir, "repo.zip")
        try:
            req = urllib.request.Request(zip_url, headers={'User-Agent': 'repomap/1.0 Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=15) as res, open(zip_path, 'wb') as out_file:
                out_file.write(res.read())
        except Exception as e:
            raise HTTPException(500, f"Failed to download repository: {str(e)}")

        extract_dir = os.path.join(tmp_dir, "extracted")
        os.makedirs(extract_dir)
        with zipfile.ZipFile(zip_path, 'r') as z:
            z.extractall(extract_dir)

        entries = os.listdir(extract_dir)
        if len(entries) == 1 and os.path.isdir(os.path.join(extract_dir, entries[0])):
            actual_root = os.path.join(extract_dir, entries[0])
        else:
            actual_root = extract_dir

        result = analyze_directory(actual_root)
        result["project_name"] = project_name
        return JSONResponse(content=result)

    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.post("/api/ai/insights")
async def get_ai_insights(request: AIInsightRequest):
    """Get AI-powered insights about the codebase."""
    if not GEMINI_API_KEY:
        return {
            "summary": "Configure GEMINI_API_KEY in the backend .env file to enable AI insights.",
            "insights": [],
            "suggestions": [],
        }

    try:
        model = genai.GenerativeModel('gemini-2.0-flash')

        # Build context
        graph = request.graph_summary
        files_info = []
        for fname, content in list(request.file_contents.items())[:10]:
            files_info.append(f"### {fname}\n```\n{content[:300]}\n```")

        prompt = f"""You are an expert software architect analyzing a codebase.

**Graph Summary:**
- Total nodes (files): {len(graph.get('nodes', []))}
- Total edges (dependencies): {len(graph.get('edges', []))}
- Languages detected: {request.graph_summary.get('languages', 'various')}

**File Previews:**
{chr(10).join(files_info[:5])}

Please provide:
1. A concise **architecture summary** (2-3 sentences)
2. **3-5 key insights** about the codebase structure
3. **3 actionable suggestions** for improvement

Format as JSON:
{{
  "summary": "...",
  "insights": ["insight1", "insight2", ...],
  "suggestions": ["suggestion1", "suggestion2", ...]
}}
"""
        response = model.generate_content(prompt)
        text = response.text.strip()

        # Extract JSON
        json_match = re.search(r'\{.*\}', text, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
        else:
            data = {"summary": text, "insights": [], "suggestions": []}

        return data

    except Exception as e:
        return {
            "summary": f"AI analysis error: {str(e)}",
            "insights": [],
            "suggestions": [],
        }


@app.post("/api/ai/explain-file")
async def explain_file(payload: dict):
    """Get AI explanation for a specific file."""
    if not GEMINI_API_KEY:
        return {"explanation": "Configure GEMINI_API_KEY to enable AI file explanations."}

    filepath = payload.get("path", "")
    content = payload.get("content", "")[:3000]
    lang = payload.get("lang", "code")

    try:
        model = genai.GenerativeModel('gemini-2.0-flash')
        prompt = f"""Explain this {lang} file in a concise, developer-friendly way.
File: {filepath}

```{lang}
{content}
```

Provide:
1. What this file does (1-2 sentences)
2. Key functions/classes and their purpose
3. Any notable patterns or concerns

Keep it brief and technical."""

        response = model.generate_content(prompt)
        return {"explanation": response.text}
    except Exception as e:
        return {"explanation": f"Error: {str(e)}"}
