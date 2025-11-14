// Custom Cypress commands for VibeMan auth testing

// Mock Supabase auth session
Cypress.Commands.add('mockSupabaseSession', (sessionData = null) => {
  cy.window().then((win) => {
    if (sessionData) {
      // Mock the Supabase auth session
      win.localStorage.setItem('supabase.auth.token', JSON.stringify({
        currentSession: sessionData,
        expiresAt: new Date(Date.now() + 3600000).getTime()
      }));
    } else {
      // Clear any existing session
      win.localStorage.removeItem('supabase.auth.token');
    }
  });
});

// Mock Spotify tokens
Cypress.Commands.add('mockSpotifyTokens', (tokens = null) => {
  cy.window().then((win) => {
    if (tokens) {
      win.localStorage.setItem('spotify_access_token', tokens.access_token);
      if (tokens.refresh_token) {
        win.localStorage.setItem('spotify_refresh_token', tokens.refresh_token);
      }
      if (tokens.expires_at) {
        win.localStorage.setItem('spotify_expires_at', tokens.expires_at);
      }
    } else {
      win.localStorage.removeItem('spotify_access_token');
      win.localStorage.removeItem('spotify_refresh_token');
      win.localStorage.removeItem('spotify_expires_at');
    }
  });
});

// Check if URL contains OAuth endpoints
Cypress.Commands.add('shouldContainOAuthRedirect', () => {
  cy.url().should('match', /(accounts\.spotify\.com|supabase\.co\/auth\/v1\/authorize)/);
});
