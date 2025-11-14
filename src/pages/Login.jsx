import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function Login() {
  const { signInWithSpotify } = useContext(AuthContext);
  
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white', background: '#000' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ marginBottom: '2rem', fontSize: '2.5rem' }}>VibeMan</h1>
        <p style={{ marginBottom: '2rem', color: '#b5b5b5' }}>Connect your Spotify account</p>
        <button 
          id="spotify-login-button" 
          onClick={signInWithSpotify} 
          style={{ 
            padding: '12px 24px', 
            fontSize: '18px', 
            borderRadius: '8px', 
            cursor: 'pointer',
            backgroundColor: '#1DB954',
            color: 'white',
            border: 'none',
            fontWeight: '600',
            transition: 'all 0.2s ease'
          }}
        >
          Login with Spotify
        </button>
        <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#888' }}>
          You'll be redirected to Spotify to authorize VibeMan.
        </p>
      </div>
    </div>
  );
}
