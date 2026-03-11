import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    ReactFlow, Background, Controls, MiniMap,
    useNodesState, useEdgesState, MarkerType, BackgroundVariant
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import axios from 'axios'
import {
    ArrowLeft, RefreshCw, Terminal, GitMerge, FileCode2, Command
} from 'lucide-react'
import dagre from 'dagre'
import FileNode from '../components/FileNode'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

// Colors optimized for dark minimal theme
const LANG_COLORS = {
    python: '#a200ff', javascript: '#f7df1e', typescript: '#3178c6',
    java: '#007396', go: '#00add8', rust: '#f74c00', cpp: '#9c033a',
    ruby: '#cc342d', text: '#7a92b0'
}

const getLangColor = (lang) => LANG_COLORS[lang] || LANG_COLORS.text

function computeLayout(nodes, edges) {
    if (nodes.length === 0) return []

    // 1. Identify connected vs isolated nodes
    const connectedIDs = new Set()
    edges.forEach(e => {
        connectedIDs.add(e.source)
        connectedIDs.add(e.target)
    })

    const connectedNodes = []
    const isolatedNodes = []
    nodes.forEach(n => {
        if (connectedIDs.has(n.id)) connectedNodes.push(n)
        else isolatedNodes.push(n)
    })

    const NODE_W = 180, NODE_H = 80
    const finalNodes = []

    // 2. Layout connected nodes using Dagre (Directed Acyclic Graph)
    let maxDagreRight = 0
    if (connectedNodes.length > 0) {
        const dagreGraph = new dagre.graphlib.Graph()
        dagreGraph.setDefaultEdgeLabel(() => ({}))
        dagreGraph.setGraph({ rankdir: 'LR', align: 'UL', nodesep: 60, edgesep: 20, ranksep: 200 })

        connectedNodes.forEach(n => dagreGraph.setNode(n.id, { width: NODE_W, height: NODE_H }))
        edges.forEach(e => dagreGraph.setEdge(e.source, e.target))
        dagre.layout(dagreGraph)

        connectedNodes.forEach(n => {
            const nodeWithPos = dagreGraph.node(n.id)
            const nx = nodeWithPos.x - NODE_W / 2
            const ny = nodeWithPos.y - NODE_H / 2

            if (nx + NODE_W > maxDagreRight) maxDagreRight = nx + NODE_W

            finalNodes.push({
                id: n.id,
                type: 'fileNode',
                position: { x: nx, y: ny },
                data: {
                    label: n.label, path: n.path, lang: n.lang,
                    lines: n.lines, symbols: n.symbols, size: n.size,
                    color: getLangColor(n.lang),
                },
                style: { width: NODE_W },
            })
        })
    }

    // 3. Layout isolated nodes as a compact grid to the right of the Dagre graph
    const ISOLATED_COLUMNS = Math.max(3, Math.ceil(Math.sqrt(isolatedNodes.length)))
    const ISOLATED_GAP_X = 220
    const ISOLATED_GAP_Y = 120
    const startX = maxDagreRight + 300 // Add padding between connected and isolated graphs

    isolatedNodes.forEach((n, i) => {
        const col = i % ISOLATED_COLUMNS
        const row = Math.floor(i / ISOLATED_COLUMNS)
        finalNodes.push({
            id: n.id,
            type: 'fileNode',
            position: { x: startX + col * ISOLATED_GAP_X, y: row * ISOLATED_GAP_Y },
            data: {
                label: n.label, path: n.path, lang: n.lang,
                lines: n.lines, symbols: n.symbols, size: n.size,
                color: getLangColor(n.lang),
            },
            style: { width: NODE_W, opacity: 0.85 }, // slightly faded
        })
    })

    return finalNodes
}

const nodeTypes = { fileNode: FileNode }

// ── Stats Panel ────────────────────────────────────────────────
function StatsPanel({ stats }) {
    if (!stats) return null
    const langs = Object.entries(stats.languages || {}).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const maxCount = langs[0]?.[1] || 1

    return (
        <div>
            <div className="inner-label">system_metrics</div>
            <div className="stats-grid">
                <div className="stat-cell">
                    <div className="stat-val">{stats.total_files}</div>
                    <div className="stat-key">Nodes</div>
                </div>
                <div className="stat-cell">
                    <div className="stat-val">{(stats.total_lines / 1000).toFixed(1)}k</div>
                    <div className="stat-key">Lines</div>
                </div>
            </div>

            {langs.length > 0 && (
                <>
                    <div className="inner-label">language_distribution</div>
                    <div className="lang-chart">
                        {langs.map(([lang, count]) => (
                            <div key={lang} className="lang-row">
                                <div className="lang-name">{lang}</div>
                                <div className="lang-track">
                                    <div className="lang-fill" style={{
                                        width: `${(count / maxCount) * 100}%`,
                                        background: getLangColor(lang)
                                    }} />
                                </div>
                                <div className="lang-count">{count}</div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {stats.largest_files?.length > 0 && (
                <>
                    <div className="inner-label">largest_modules</div>
                    <div className="large-files-list">
                        {stats.largest_files.slice(0, 8).map(f => (
                            <div key={f.path} className="large-file-row">
                                <div className="large-file-name">{f.path.split('/').pop()}</div>
                                <div className="large-file-lines">{f.lines}L</div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}

// ── AI Panel ───────────────────────────────────────────────────
function AIPanel({ analysis, selectedFile }) {
    const [insights, setInsights] = useState(null)
    const [fileData, setFileData] = useState(null)
    const [loading, setLoading] = useState(false)

    const fetchInsights = useCallback(async () => {
        if (!analysis) return
        setLoading(true)
        try {
            const fileContents = {}
            Object.entries(analysis.files || {}).slice(0, 10).forEach(([p, d]) => fileContents[p] = d.content_preview || '')
            const res = await axios.post(`${API_BASE}/api/ai/insights`, {
                file_contents: fileContents,
                graph_summary: {
                    nodes: analysis.graph?.nodes || [],
                    edges: analysis.graph?.edges || [],
                    languages: analysis.stats?.languages || {},
                }
            })
            setInsights(res.data)
        } finally {
            setLoading(false)
        }
    }, [analysis])

    useEffect(() => {
        if (!selectedFile) return
        const fNode = analysis?.files?.[selectedFile]
        if (!fNode) return
        let isMounted = true
        setFileData({ loading: true, text: null })
        axios.post(`${API_BASE}/api/ai/explain-file`, {
            path: selectedFile,
            content: fNode.content_preview || '',
            lang: fNode.lang || 'code'
        }).then(res => {
            if (isMounted) setFileData({ loading: false, text: res.data.explanation })
        }).catch(() => {
            if (isMounted) setFileData({ loading: false, text: 'SYS_ERR: Unable to fetch explanation.' })
        })
        return () => { isMounted = false }
    }, [selectedFile, analysis])

    return (
        <div>
            {/* File Detail Overlay */}
            {selectedFile && (
                <div style={{ marginBottom: 'var(--s6)' }}>
                    <div className="inner-label">file_analysis</div>
                    <div className="ai-block" style={{ borderColor: 'var(--cyan-border)' }}>
                        <div className="ai-block-head" style={{ color: 'var(--cyan)' }}>
                            <FileCode2 size={12} /> {selectedFile.split('/').pop()}
                        </div>
                        <div className="ai-block-body">
                            {fileData?.loading ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-3)' }}>
                                    <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Processing AST...
                                </div>
                            ) : (
                                <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)' }}>{fileData?.text}</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Global AI */}
            <div className="inner-label">global_architectural_insights</div>

            {!insights ? (
                <div style={{ textAlign: 'center', padding: 'var(--s6) 0' }}>
                    <button className="btn btn-secondary" onClick={fetchInsights} disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                        {loading ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> processing...</> : <><Command size={14} /> run_analysis</>}
                    </button>
                </div>
            ) : (
                <>
                    <div className="ai-block">
                        <div className="ai-block-head"><Terminal size={12} /> arch_summary</div>
                        <div className="ai-block-body">{insights.summary}</div>
                        <div className="ai-block-head" style={{ borderTop: '1px solid var(--border-1)' }}>
                            <GitMerge size={12} /> structural_insights
                        </div>
                        <div className="ai-block-body" style={{ padding: '0 var(--s2)' }}>
                            {insights.insights?.map((ins, i) => (
                                <div key={i} className="insight-row">
                                    <div className="insight-idx">0{i + 1}</div>
                                    <div>{ins}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={fetchInsights} style={{ width: '100%', justifyContent: 'center' }}>
                        regenerate_report
                    </button>
                </>
            )}
        </div>
    )
}

// ── File Sidebar ───────────────────────────────────────────────
function FileSidebar({ files, selectedFile, onSelect }) {
    const fileEntries = Object.entries(files || {})
    return (
        <div className="file-sidebar">
            <div className="sidebar-head">
                <span className="sidebar-head-label">index ({fileEntries.length})</span>
            </div>
            <div className="file-list">
                {fileEntries.map(([path, data]) => {
                    const isSel = selectedFile === path
                    return (
                        <div key={path} className={`file-entry ${isSel ? 'selected' : ''}`} onClick={() => onSelect(path)} title={path}>
                            <div className="lang-dot" style={{ background: getLangColor(data.lang) }} />
                            <span className="truncate">{path.split('/').pop()}</span>
                            <span className="file-entry-lines">{data.lines?.total}L</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default function DashboardPage() {
    const navigate = useNavigate()
    const [analysis, setAnalysis] = useState(null)
    const [nodes, setNodes, onNodesChange] = useNodesState([])
    const [edges, setEdges, onEdgesChange] = useEdgesState([])
    const [selectedFile, setSelectedFile] = useState(null)
    const [panelTab, setPanelTab] = useState('sys') // 'sys' | 'ai'

    useEffect(() => {
        const raw = sessionStorage.getItem('repomap_analysis')
        if (!raw) return navigate('/analyze')
        try {
            const data = JSON.parse(raw)
            setAnalysis(data)

            const nodeColors = {}
                ; (data.graph?.nodes || []).forEach(n => {
                    nodeColors[n.id] = getLangColor(n.lang || 'text')
                })

            const positionedNodes = computeLayout(data.graph?.nodes || [], data.graph?.edges || [])
            setNodes(positionedNodes)
            setEdges((data.graph?.edges || []).map((e, i) => {
                const sourceColor = nodeColors[e.source] || 'var(--cyan-border)'
                return {
                    id: `e-${i}`, source: e.source, target: e.target,
                    animated: true,
                    markerEnd: { type: MarkerType.ArrowClosed, width: 6, height: 6, color: sourceColor },
                    style: { stroke: sourceColor, strokeWidth: 1.5, opacity: 0.8 },
                }
            }))
        } catch { navigate('/analyze') }
    }, [])

    if (!analysis) {
        return (
            <div className="loading-screen">
                <div className="loading-logo">LOADING ARCHITECTURE...</div>
                <div className="loading-track"><div className="loading-fill" /></div>
            </div>
        )
    }

    const fData = selectedFile ? analysis.files?.[selectedFile] : null

    return (
        <div className="dashboard animate-in">
            <div className="dashboard-bar">
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/analyze')} style={{ paddingLeft: 0, border: 'none' }}>
                    <ArrowLeft size={14} /> back
                </button>
                <div className="project-name">{analysis.project_name || 'project_root'}</div>
                <div className="badge-row">
                    <div className="badge">N<span className="badge-val">{analysis.stats?.total_files}</span></div>
                    <div className="badge">E<span className="badge-val">{analysis.graph?.edges?.length || 0}</span></div>
                </div>
            </div>

            <div className="dashboard-body">
                <FileSidebar files={analysis.files} selectedFile={selectedFile} onSelect={(p) => { setSelectedFile(p); setPanelTab('ai'); }} />

                <div className="graph-area">
                    <div className="graph-overlay-info">
                        <div className="graph-overlay-title">Dependency View</div>
                        <div className="graph-overlay-sub">Select node for structural details</div>
                    </div>
                    <ReactFlow
                        nodes={nodes} edges={edges}
                        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
                        onNodeClick={(_, n) => { setSelectedFile(n.data?.path); setPanelTab('ai'); }}
                        nodeTypes={nodeTypes}
                        fitView fitViewOptions={{ padding: 0.2 }}
                        minZoom={0.1} maxZoom={2}
                        proOptions={{ hideAttribution: true }}
                    >
                        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="rgba(255,255,255,0.06)" />
                        <Controls />
                        <MiniMap nodeColor={n => n.data?.color || '#555'} maskColor="rgba(4,6,12,0.8)" />
                    </ReactFlow>
                </div>

                <div className="right-panel">
                    <div className="panel-tab-bar">
                        <button className={`panel-tab ${panelTab === 'sys' ? 'active' : ''}`} onClick={() => setPanelTab('sys')}>sys</button>
                        <button className={`panel-tab ${panelTab === 'ai' ? 'active' : ''}`} onClick={() => setPanelTab('ai')}>ai_core</button>
                    </div>

                    {selectedFile && fData && (
                        <div className="file-detail-strip">
                            <div className="file-detail-path">{selectedFile}</div>
                            <div className="tag-row">
                                <span className="tag lang">{fData.lang}</span>
                                <span className="tag">{fData.lines?.total}L</span>
                                <span className="tag">{(fData.size / 1024).toFixed(1)}k</span>
                            </div>
                        </div>
                    )}

                    <div className="panel-body">
                        {panelTab === 'sys' && <StatsPanel stats={analysis.stats} />}
                        {panelTab === 'ai' && <AIPanel analysis={analysis} selectedFile={selectedFile} />}
                    </div>
                </div>
            </div>
        </div>
    )
}
