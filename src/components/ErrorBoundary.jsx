import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ color: 'white', textAlign: 'center', marginTop: '20vh', background: '#000', minHeight: '100vh' }}>
          <h2>Something went wrong.</h2>
          <pre style={{ color: '#ff6b6b', maxWidth: '600px', margin: '20px auto', textAlign: 'left' }}>{this.state.error?.message}</pre>
          <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', background: '#1DB954', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
