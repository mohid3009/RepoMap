import { Link, useLocation } from 'react-router-dom'
import { Waypoints, Github, Upload } from 'lucide-react'

export default function Navbar() {
    const location = useLocation()

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-brand">
                <div className="brand-icon">
                    <Waypoints size={16} color="var(--cyan)" strokeWidth={1.5} />
                </div>
                <span className="brand-name">
                    repo<span className="accent">map</span>
                </span>
            </Link>

            <div className="navbar-actions">
                {location.pathname !== '/dashboard' && (
                    <Link to="/analyze" className="nav-link">
                        <Upload size={12} />
                        analyze
                    </Link>
                )}
                <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-link"
                >
                    <Github size={12} />
                    github
                </a>
            </div>
        </nav>
    )
}
