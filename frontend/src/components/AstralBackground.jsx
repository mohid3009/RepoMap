import { useMemo } from 'react'

export default function AstralBackground() {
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
