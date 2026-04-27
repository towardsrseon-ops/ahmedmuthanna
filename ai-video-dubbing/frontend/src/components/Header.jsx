import { Link } from 'react-router-dom';
import './Header.css';

const Header = ({ user, onLogout }) => {
  return (
    <header className="header">
      <div className="logo">
        <span className="logo-icon">🎬</span>
        <span>AI Dubbing</span>
      </div>
      
      <nav className="nav-links">
        {user ? (
          <>
            <span style={{ color: '#888' }}>Hi, {user.username}</span>
            <Link to="/dashboard" className="nav-link">Dashboard</Link>
            <button onClick={onLogout} className="btn btn-secondary">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="btn btn-primary">Get Started</Link>
          </>
        )}
      </nav>
    </header>
  );
};

export default Header;
