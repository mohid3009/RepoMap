import { Handle, Position } from '@xyflow/react'

const LANG_ABBREV = {
    python: 'PY', javascript: 'JS', typescript: 'TS', jsx: 'JSX', tsx: 'TSX',
    java: 'JV', go: 'GO', rust: 'RS', cpp: 'C++', c: 'C', csharp: 'CS',
    ruby: 'RB', php: 'PHP', swift: 'SW', kotlin: 'KT', scala: 'SC',
    css: 'CSS', html: 'HTM', json: 'JSON', yaml: 'YML', markdown: 'MD',
    shell: 'SH',
}

export default function FileNode({ data, selected }) {
    const abbrev = LANG_ABBREV[data.lang] || '??'
    const lines = data.lines?.total || 0
    const color = data.color || '#3d5070'
    const isSelected = selected

    return (
        <div
            style={{
                background: `linear-gradient(145deg, rgba(${hexToRgb(color)}, 0.12), var(--bg-1))`,
                border: `1px solid ${isSelected ? 'var(--cyan)' : `rgba(${hexToRgb(color)}, 0.4)`}`,
                boxShadow: isSelected ? '0 0 16px var(--cyan)' : `0 0 10px rgba(${hexToRgb(color)}, 0.1)`,
                borderRadius: 'var(--r1)',
                padding: '10px 12px',
                minWidth: '140px',
                maxWidth: '180px',
                cursor: 'pointer',
                transition: 'all var(--t2)',
                position: 'relative',
            }}
        >
            {/* Mini top scanline */}
            <div style={{
                position: 'absolute',
                top: 0, left: 0, right: 0,
                height: '2px',
                background: isSelected ? 'var(--cyan)' : color,
                opacity: isSelected ? 1 : 0.6,
            }} />

            {/* Header: Lang + Lines */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
            }}>
                <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.55rem',
                    fontWeight: 700,
                    color: isSelected ? 'var(--bg-0)' : color,
                    background: isSelected ? 'var(--cyan)' : `rgba(${hexToRgb(color)}, 0.15)`,
                    padding: '2px 6px',
                    borderRadius: 'var(--r0)',
                    letterSpacing: '0.1em',
                }}>
                    {abbrev}
                </span>
                <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.6rem',
                    color: 'var(--text-3)',
                }}>
                    {lines}L
                </span>
            </div>

            {/* Filename */}
            <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                color: isSelected ? 'var(--text-0)' : 'var(--text-1)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
            }}>
                {data.label}
            </div>

            {/* Symbol Indicators */}
            {(data.symbols?.functions?.length > 0 || data.symbols?.classes?.length > 0) && (
                <div style={{
                    display: 'flex',
                    gap: 'var(--s2)',
                    marginTop: '6px',
                    paddingTop: '6px',
                    borderTop: '1px dashed var(--border-1)',
                }}>
                    {data.symbols.functions?.length > 0 && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--cyan)' }}>
                            f({data.symbols.functions.length})
                        </span>
                    )}
                    {data.symbols.classes?.length > 0 && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--violet)' }}>
                            [c]{data.symbols.classes.length}
                        </span>
                    )}
                </div>
            )}

            {/* Handles */}
            <Handle
                type="target"
                position={Position.Left}
                style={{
                    background: 'var(--bg-0)',
                    width: 7, height: 7,
                    border: `1px solid ${isSelected ? 'var(--cyan)' : color}`,
                    borderRadius: 0,
                }}
            />
            <Handle
                type="source"
                position={Position.Right}
                style={{
                    background: 'var(--bg-0)',
                    width: 7, height: 7,
                    border: `1px solid ${isSelected ? 'var(--cyan)' : color}`,
                    borderRadius: 0,
                }}
            />
        </div>
    )
}

function hexToRgb(hex) {
    if (!hex || !hex.startsWith('#')) return '128,128,128'
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '128,128,128'
    return `${r},${g},${b}`
}
