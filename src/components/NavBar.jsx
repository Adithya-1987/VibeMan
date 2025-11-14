import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function NavBar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useContext(AuthContext);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
    setOpen(false);
  };

  return (
    <nav className="nav">
      <div className="logo" style={{cursor:'pointer'}} onClick={() => navigate('/')}>VibeMan</div>
      <ul className="menu" role="menubar">
        <li role="none"><Link role="menuitem" to="/">Home</Link></li>
        <li role="none"><Link role="menuitem" to="/liked">Liked</Link></li>
        <li role="none"><Link role="menuitem" to="/downloads">Downloads</Link></li>
        <li role="none"><Link role="menuitem" to="/history">History</Link></li>
      </ul>
      <div className="profile">
        <button aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)} className="profile-btn">
          <img src={user?.user_metadata?.avatar_url || '/default-avatar.png'} alt="avatar" className="avatar" style={{width:36,height:36,borderRadius:'50%'}}/>
        </button>
        {open && (
          <div className="dropdown" role="menu">
            <button role="menuitem" onClick={() => { navigate('/profile'); setOpen(false); }}>Profile</button>
            <button role="menuitem" onClick={() => { navigate('/settings'); setOpen(false); }}>Settings</button>
            <button role="menuitem" onClick={handleSignOut}>Sign out</button>
          </div>
        )}
      </div>
    </nav>
  );
}
