import { Link } from 'react-router-dom'
import { ArrowRight, GitBranch, Brain, BarChart3, Layers, Code2, Zap } from 'lucide-react'

const FEATURES = [
    {
        num: '01',
        icon: <GitBranch size={18} strokeWidth={1.5} />,
        title: 'Dependency Graph',
        desc: 'Interactive force-directed graph visualizing file relationships, imports, and module connections.',
    },
    {
        num: '02',
        icon: <Brain size={18} strokeWidth={1.5} />,
        title: 'AI Architecture',
        desc: 'Gemini-powered summaries, code explanations, and actionable improvement suggestions.',
    },
    {
        num: '03',
        icon: <BarChart3 size={18} strokeWidth={1.5} />,
        title: 'Complexity Analysis',
        desc: 'Cyclomatic complexity scores, line counts, and hotspot identification across your codebase.',
    },
    {
        num: '04',
        icon: <Layers size={18} strokeWidth={1.5} />,
        title: 'Multi-Language',
        desc: 'First-class support for Python, JS, TS, Go, Rust, Java, C/C++, Ruby, and 15+ others.',
    },
    {
        num: '05',
        icon: <Code2 size={18} strokeWidth={1.5} />,
        title: 'File Explorer',
        desc: 'Browse codebase structure with language badges, symbol counts, and instant navigation.',
    },
    {
        num: '06',
        icon: <Zap size={18} strokeWidth={1.5} />,
        title: 'Zero Config',
        desc: 'Paste a GitHub URL or drop a ZIP. Full architectural map in seconds, no setup.',
    },
]

const LANG_COLORS = [
    '#00d4ff', '#3776ab', '#f7df1e', '#00add8',
    '#f74c00', '#cc342d', '#239120', '#007396',
]

import { useMemo } from 'react'

function AstralBackground() {
    const stars = useMemo(() => {
        return Array.from({ length: 150 }).map((_, i) => {
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            const size = Math.random() * 2 + 0.5;
            const duration = Math.random() * 4 + 3;
            const delay = Math.random() * 5;
            const isCyan = Math.random() > 0.7;

            return (
                <div
                    key={i}
                    className="astral-star"
                    style={{
                        left: `${x}%`,
                        top: `${y}%`,
                        width: `${size}px`,
                        height: `${size}px`,
                        backgroundColor: isCyan ? 'var(--cyan)' : 'var(--text-1)',
                        animationDuration: `${duration}s`,
                        animationDelay: `${delay}s`,
                        boxShadow: isCyan ? '0 0 8px var(--cyan)' : 'none',
                    }}
                />
            );
        });
    }, []);

    return <div className="astral-bg">{stars}</div>;
}

export default function LandingPage() {
    return (
        <>
            {/* ── Hero ──────────────────────────────────────────────── */}
            <section className="hero">
                <AstralBackground />
                <div className="hero-glow" />

                <div className="hero-content">
                    <div className="hero-status animate-in">
                        <span className="status-dot" />
                        system online — v1.0
                    </div>

                    <h1 className="hero-title animate-in delay-1">
                        Map your code's
                        <span className="line-accent">hidden architecture</span>
                    </h1>

                    <p className="hero-sub animate-in delay-2">
                        Paste a GitHub URL. Get an interactive dependency graph,
                        AI architectural insights, and complexity analysis — instantly.
                    </p>

                    <div className="hero-actions animate-in delay-3">
                        <Link to="/analyze" className="btn btn-primary btn-lg">
                            start mapping
                            <ArrowRight size={14} />
                        </Link>
                        <a
                            href="https://github.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-lg"
                        >
                            view source
                        </a>
                    </div>

                    {/* Metric strip */}
                    <div className="hero-metrics animate-in delay-4">
                        {[
                            { v: '20+', k: 'languages' },
                            { v: '< 5s', k: 'analysis time' },
                            { v: 'AI', k: 'gemini powered' },
                            { v: '∞', k: 'codebase size' },
                        ].map(m => (
                            <div key={m.k} className="hero-metric">
                                <div className="hero-metric-value">{m.v}</div>
                                <div className="hero-metric-label">{m.k}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Features ──────────────────────────────────────────── */}
            <section className="features-section">
                <div className="section-label">capabilities</div>
                <h2 className="section-title">
                    Everything you need to understand your codebase
                </h2>

                <div className="features-grid">
                    {FEATURES.map((f) => (
                        <div key={f.num} className="feature-card">
                            <div className="feature-num">{f.num}</div>
                            <div className="feature-icon-wrap">{f.icon}</div>
                            <div className="feature-title">{f.title}</div>
                            <div className="feature-desc">{f.desc}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Language Ticker ───────────────────────────────────── */}
            <section style={{
                padding: 'var(--s8)',
                borderTop: '1px solid var(--border-1)',
                borderBottom: '1px solid var(--border-1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--s6)',
                flexWrap: 'wrap',
                background: 'var(--bg-1)',
            }}>
                {[
                    { name: 'python', color: '#3776ab' },
                    { name: 'typescript', color: '#3178c6' },
                    { name: 'javascript', color: '#f7df1e' },
                    { name: 'go', color: '#00add8' },
                    { name: 'rust', color: '#f74c00' },
                    { name: 'java', color: '#007396' },
                    { name: 'c++', color: '#9c033a' },
                    { name: 'ruby', color: '#cc342d' },
                ].map(l => (
                    <span key={l.name} style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        color: l.color,
                        letterSpacing: '0.08em',
                        opacity: 0.8,
                    }}>
                        {l.name}
                    </span>
                ))}
            </section>

            {/* ── CTA ───────────────────────────────────────────────── */}
            <section style={{
                padding: 'var(--s20) var(--s8)',
                maxWidth: '640px',
                margin: '0 auto',
                textAlign: 'center',
                width: '100%',
            }}>
                <div className="section-label" style={{ justifyContent: 'center', marginBottom: 'var(--s4)' }}>
                    get started
                </div>
                <h2 style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '1.75rem',
                    fontWeight: 600,
                    color: 'var(--text-0)',
                    letterSpacing: '-0.02em',
                    marginBottom: 'var(--s3)',
                }}>
                    Ready to understand your codebase?
                </h2>
                <p style={{
                    color: 'var(--text-2)',
                    fontSize: '0.88rem',
                    marginBottom: 'var(--s8)',
                    fontFamily: 'var(--font-mono)',
                }}>
                    Paste a GitHub repository URL to begin.
                </p>
                <Link to="/analyze" className="btn btn-primary btn-lg">
                    analyze now
                    <ArrowRight size={14} />
                </Link>
            </section>
        </>
    )
}
