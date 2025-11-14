// Quick script to verify Spotify OAuth configuration
// Run this in browser console on any page of your app

const checkSpotifyConfig = async () => {
  console.log('🔍 Checking Spotify OAuth Configuration...');
  
  // Check environment variables
  const supabaseUrl = 'https://kgikuwpfwzlzvwrtxxyj.supabase.co';
  const supabaseAnon = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnaWt1d3Bmd3psenZ3cnR4eHlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzODM0NDEsImV4cCI6MjA3Njk1OTQ0MX0.lWB_cf0NoaGR5zY8rBJfzOtGlZS2tiop25C3bKgy2tY';
  
  console.log('✅ Supabase URL:', supabaseUrl);
  console.log('✅ Supabase Anon Key configured');
  
  // Test Supabase client creation
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm');
    const supabase = createClient(supabaseUrl, supabaseAnon);
    console.log('✅ Supabase client created successfully');
    
    // Check if Spotify provider is available
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'spotify',
      options: {
        skipBrowserRedirect: true
      }
    });
    
    if (error) {
      if (error.message.includes('provider is not enabled')) {
        console.error('❌ Spotify provider not enabled in Supabase');
        console.log('🔧 Fix: Go to Supabase Dashboard → Authentication → Providers → Spotify → Enable');
      } else if (error.message.includes('Invalid provider')) {
        console.error('❌ Invalid provider configuration');
        console.log('🔧 Fix: Check Spotify Client ID and Secret in Supabase Dashboard');
      } else {
        console.error('❌ OAuth provider error:', error.message);
      }
    } else {
      console.log('✅ Spotify provider is enabled and configured');
      console.log('🔗 OAuth URL generated:', data.url);
    }
    
  } catch (err) {
    console.error('❌ Error checking configuration:', err);
  }
  
  console.log('\n📋 Manual Checklist:');
  console.log('1. Supabase Dashboard → Authentication → Providers → Spotify:');
  console.log('   - Enable checkbox checked');
  console.log('   - Client ID matches Spotify Developer Dashboard');
  console.log('   - Client Secret is correct');
  console.log('2. Spotify Developer Dashboard → Your App → Redirect URIs:');
  console.log('   - Contains exactly: https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback');
  console.log('3. Test in incognito window after making changes');
};

// Auto-run the check
checkSpotifyConfig();
