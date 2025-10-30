#!/usr/bin/env node

require('dotenv').config();
const { connectDB } = require('./src/configs/database');
const { createDiscordClient } = require('./src/configs/discord');
const config = require('./src/configs/config');

console.log('🚀 Starting AuraNest Discord Code Share...\n');

// Check required environment variables
const requiredEnvVars = [
  'DISCORD_TOKEN',
  'DISCORD_CLIENT_ID', 
  'DISCORD_CLIENT_SECRET',
  'MONGO_URL',
  'GUILD_ID'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingVars.forEach(varName => {
    console.error(`   - ${varName}`);
  });
  console.error('\nPlease check your .env file and ensure all required variables are set.');
  process.exit(1);
}

// Initialize database connection
async function initializeApp() {
  try {
    console.log('📊 Connecting to MongoDB...');
    await connectDB();
    
    console.log('🤖 Initializing Discord bot...');
    const discordClient = createDiscordClient();
    
    // Login to Discord
    await discordClient.login(config.discordToken);
    
    console.log('🌐 Starting Express server...');
    
    // Import the Express app (but don't start it - it starts itself)
    require('./app');
    
    // Wait a moment for the app to start, then show status
    setTimeout(() => {
      console.log(`\n✅ AuraNest is now running!`);
      console.log(`🌐 Website: ${config.domain}`);
      console.log(`🤖 Bot: ${discordClient.user?.tag || 'Connecting...'}`);
      console.log(`📊 MongoDB: Connected`);
      console.log(`\n🎉 Setup complete! Visit ${config.domain} to get started.\n`);
    }, 1000);
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\n🛑 Shutting down gracefully...');
      discordClient.destroy();
      console.log('✅ Discord bot disconnected');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Failed to initialize application:', error);
    process.exit(1);
  }
}

// Start the application
initializeApp(); 