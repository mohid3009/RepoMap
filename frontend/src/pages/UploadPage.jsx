import { useState, useCallback, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { Upload, ChevronRight, AlertTriangle } from 'lucide-react'
import axios from 'axios'
import AstralBackground from '../components/AstralBackground'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

export default function UploadPage() {
    const navigate = useNavigate()
    const [githubUrl, setGithubUrl] = useState('')
    const [loading, setLoading] = useState(false)
    const [loadingMsg, setLoadingMsg] = useState('')
    const [error, setError] = useState('')
    const [progress, setProgress] = useState(0)

    useEffect(() => {
        let interval;
        if (loading) {
            setProgress(0)
            interval = setInterval(() => {
                setProgress(p => {
                    const remaining = 95 - p;
                    const increment = Math.max(0.1, remaining * 0.05);
                    return p + increment;
                })
            }, 300)
        }
        return () => clearInterval(interval)
    }, [loading])

    const fileInputRef = useRef(null)

    const handleAnalysis = (data) => {
        sessionStorage.setItem('repomap_analysis', JSON.stringify(data))
        navigate('/dashboard')
    }

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0]
        if (!file) return
        if (!file.name.endsWith('.zip')) {
            setError('Invalid format. Please upload a .zip archive.')
            return
        }
        setError('')
        setLoading(true)
        setLoadingMsg('INITIALIZING UPLOAD...')
        try {
            const formData = new FormData()
            formData.append('file', file)
            setLoadingMsg('PARSING DEPENDENCIES...')
            const res = await axios.post(`${API_BASE}/api/analyze/zip`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            setLoadingMsg('FINALIZING GRAPH...')
            handleAnalysis(res.data)
        } catch (err) {
            setError(err?.response?.data?.detail || 'Analysis rejected. Backend offline.')
        } finally {
            setLoading(false)
        }
    }, [])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/zip': ['.zip'] },
        maxFiles: 1,
        noClick: true, // We will trigger click manually if needed
    })

    const handleGitHub = async (e) => {
        e?.preventDefault();
        if (!githubUrl.includes('github.com')) {
            setError('Invalid target. Valid GitHub URL required.')
            return
        }
        setError('')
        setLoading(true)
        setLoadingMsg('FETCHING REPOSITORY...')
        try {
            const res = await axios.post(`${API_BASE}/api/analyze/github`, { url: githubUrl })
            setLoadingMsg('BUILDING AST MAP...')
            handleAnalysis(res.data)
        } catch (err) {
            setError(err?.response?.data?.detail || 'Fetch failed. Verify URL and connection.')
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="upload-page">
                <AstralBackground />
                <div className="loading-screen animate-in">
                    <div className="loading-logo">SYS.ANALYSIS_INITIATED</div>
                    <div className="loading-track">
                        <div className="loading-fill" style={{ width: `${Math.round(progress)}%` }} />
                    </div>
                    <div className="loading-text">
                        <span>{loadingMsg}</span>
                        <span className="loading-pct">{Math.round(progress)}%</span>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="upload-page" {...getRootProps({ className: `upload-page drop-container ${isDragActive ? 'drag-active' : ''}` })}>
            <AstralBackground />
            <input {...getInputProps()} ref={fileInputRef} />

            <div className="gh-hero-content animate-in">
                <h1 className="gh-hero-title">
                    Map your code's<br />
                    hidden architecture
                </h1>

                <p className="gh-hero-subtitle">
                    Paste a GitHub URL. Get an interactive dependency graph,
                    AI architectural insights, and complexity analysis — instantly.
                </p>

                {error && (
                    <div className="error-strip" style={{ justifyContent: 'center', width: 'fit-content', margin: '0 auto var(--s6)' }}>
                        <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>{error}</div>
                    </div>
                )}

                <form className="gh-hero-form" onSubmit={handleGitHub}>
                    <div className="gh-input-group">
                        <input
                            type="url"
                            className="gh-input"
                            placeholder="https://github.com/user/repo"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                        />
                        <button type="submit" className="btn gh-btn-primary" disabled={!githubUrl}>
                            Analyze codebase
                        </button>
                    </div>

                    <button type="button" className="btn gh-btn-outline" onClick={() => fileInputRef.current?.click()}>
                        Upload .zip archive
                    </button>
                </form>

                <div className="gh-hero-footer">
                    <div className="info-text">
                        Try popular examples:
                        <span className="info-link" onClick={() => setGithubUrl('https://github.com/tiangolo/fastapi')}> fastapi</span>,
                        <span className="info-link" onClick={() => setGithubUrl('https://github.com/facebook/react')}> react</span>,
                        <span className="info-link" onClick={() => setGithubUrl('https://github.com/vuejs/vue')}> vue</span>.
                    </div>
                </div>
            </div>

            {/* Drop Overlay */}
            <div className="gh-drop-overlay">
                <div className="gh-drop-content">
                    <Upload size={48} strokeWidth={1.5} color="var(--cyan)" />
                    <h2>Drop to analyze</h2>
                </div>
            </div>
        </div>
    )
}
