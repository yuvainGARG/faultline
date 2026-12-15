// Faultline settings for the hosted site. Fill these in after you make your Supabase project
// (Supabase dashboard > Project Settings > API). The anon key is meant to be public: the
// database rules in supabase.sql decide what each player may read and write.
window.FAULTLINE_CONFIG={
  supabaseUrl:'https://pvlumloyukkawteynwfr.supabase.co',
  supabaseAnonKey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2bHVtbG95dWtrYXd0ZXlud2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDk4MzUsImV4cCI6MjExMjkyNTgzNX0.OuUdihrzjXq6FaA2uF0fWq0ZlDjhnRJgx_cpd2PcGVU',
  // Usernames become sign-in addresses like name@players.faultline.local. No email is ever sent,
  // as long as "Confirm email" is off in Supabase. Change this only if Supabase rejects it.
  usernameDomain:'players.faultline.local',
  // Messages per second per player when two players can't link directly (school networks, some phones).
  fallbackRate:10,
  // Servers that help players find each other. Add a TURN server here if players on strict networks can't connect.
  iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}],
  // Optional: link to the Claude page version of the game, shown on the sign-in screen.
  claudePageUrl:'https://claude.ai/artifact/EQru7rFKJj2CLLoizoyQsJ'
};
