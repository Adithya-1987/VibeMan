describe('Auth flow', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    cy.clearLocalStorage();
  });

  it('redirects unauthenticated / to /login', () => {
    cy.visit('/');
    cy.url().should('include', '/login');
  });

  it('login button triggers OAuth redirect', () => {
    cy.visit('/login');
    cy.get('#spotify-login-button').should('be.visible');
    cy.get('#spotify-login-button').click();
    cy.shouldContainOAuthRedirect();
  });

  it('Protected route and NavBar work when session mocked', () => {
    // Mock a user session
    const mockSession = {
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        user_metadata: {
          avatar_url: 'https://example.com/avatar.jpg',
          full_name: 'Test User'
        }
      },
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_at: new Date(Date.now() + 3600000).getTime()
    };

    // Mock Spotify tokens
    const mockTokens = {
      access_token: 'mock-spotify-token',
      refresh_token: 'mock-spotify-refresh',
      expires_at: new Date(Date.now() + 3600000).toISOString()
    };

    cy.mockSupabaseSession(mockSession);
    cy.mockSpotifyTokens(mockTokens);
    
    // Visit home page - should not redirect to login
    cy.visit('/');
    cy.url().should('not.include', '/login');
    
    // Check if NavBar elements are present and interactive
    cy.get('.nav').should('be.visible');
    cy.get('.logo').should('be.visible');
    cy.get('.menu').should('be.visible');
    cy.get('.profile-btn').should('be.visible');
    
    // Test profile dropdown
    cy.get('.profile-btn').click();
    cy.get('.dropdown').should('be.visible');
    cy.get('.dropdown button').should('have.length', 3);
    
    // Test navigation links
    cy.get('.menu a').contains('Home').should('have.attr', 'href', '/');
    cy.get('.menu a').contains('Liked').should('have.attr', 'href', '/liked');
    cy.get('.menu a').contains('Downloads').should('have.attr', 'href', '/downloads');
    cy.get('.menu a').contains('History').should('have.attr', 'href', '/history');
    
    // Test dropdown menu items
    cy.get('.dropdown button').contains('Profile').should('be.visible');
    cy.get('.dropdown button').contains('Settings').should('be.visible');
    cy.get('.dropdown button').contains('Sign out').should('be.visible');
  });

  it('sign out clears session and redirects to login', () => {
    // Mock a user session
    const mockSession = {
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        user_metadata: {
          avatar_url: 'https://example.com/avatar.jpg',
          full_name: 'Test User'
        }
      },
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_at: new Date(Date.now() + 3600000).getTime()
    };

    cy.mockSupabaseSession(mockSession);
    
    // Visit home page
    cy.visit('/');
    cy.url().should('not.include', '/login');
    
    // Open profile dropdown and click sign out
    cy.get('.profile-btn').click();
    cy.get('.dropdown button').contains('Sign out').click();
    
    // Should redirect to login
    cy.url().should('include', '/login');
  });

  it('loading state shows while auth initializes', () => {
    // Mock a delayed auth initialization
    cy.visit('/', {
      onBeforeLoad: (win) => {
        // Override the auth context to simulate loading
        cy.stub(win, 'fetch').callsFake((url) => {
          if (url.includes('/auth/v1/user')) {
            return new Promise((resolve) => {
              setTimeout(() => {
                resolve(new Response(JSON.stringify({}), { status: 200 }));
              }, 2000);
            });
          }
        });
      }
    });
    
    // Should show loading state initially
    cy.contains('Loading...').should('be.visible');
  });
});
