require('dotenv').config();

module.exports = {
  // Website Configuration
  domain: process.env.DOMAIN || 'http://localhost:3001',
  port: process.env.PORT || 3001,
  sessionSecret: process.env.SESSION_SECRET || 'auranest-secret-session',
  
  // Discord Configuration
  guildID: process.env.GUILD_ID || '',
  guildInvite: process.env.GUILD_INVITE || '',
  
  // Role IDs
  ownerRole: process.env.OWNER_ROLE_ID || '',
  adminRole: process.env.ADMIN_ROLE_ID || '',
  codeSharer: process.env.CODE_SHARER_ROLE_ID || '',
  booster: process.env.BOOSTER_ROLE_ID || '',
  diamondRole: process.env.DIAMOND_ROLE_ID || '',
  goldRole: process.env.GOLD_ROLE_ID || '',
  normalRole: process.env.NORMAL_ROLE_ID || '',
  
  // Channel IDs
  codeLog: process.env.CODE_LOG_CHANNEL_ID || '',
  bugLog: process.env.BUG_LOG_CHANNEL_ID || '',
  
  // MongoDB Configuration
  mongoURL: process.env.MONGO_URL || 'mongodb://localhost:27017/auranest_code_share',
  
  // Discord Bot Configuration
  discordToken: process.env.DISCORD_TOKEN || '',
  discordClientID: process.env.DISCORD_CLIENT_ID || '',
  discordClientSecret: process.env.DISCORD_CLIENT_SECRET || '',
  discordCallbackURL: process.env.DISCORD_CALLBACK_URL || 'http://localhost:3000/callback',
  
  // Feature Flags
  features: {
    enableDiscordBot: process.env.ENABLE_DISCORD_BOT !== 'false',
    enableCodeSharing: process.env.ENABLE_CODE_SHARING !== 'false',
    enableUserProfiles: process.env.ENABLE_USER_PROFILES !== 'false',
    enableAdminPanel: process.env.ENABLE_ADMIN_PANEL !== 'false'
  },
  
  // Limits
  limits: {
    maxCodeLength: parseInt(process.env.MAX_CODE_LENGTH) || 10000,
    maxTitleLength: parseInt(process.env.MAX_TITLE_LENGTH) || 100,
    maxDescriptionLength: parseInt(process.env.MAX_DESCRIPTION_LENGTH) || 500,
    maxTagsPerCode: parseInt(process.env.MAX_TAGS_PER_CODE) || 10,
    maxCodesPerUser: parseInt(process.env.MAX_CODES_PER_USER) || 100
  },
  
  // Security
  security: {
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutes
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX) || 100, // requests per window
    sessionMaxAge: parseInt(process.env.SESSION_MAX_AGE) || 24 * 60 * 60 * 1000, // 24 hours
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12
  },
  
  // UI Configuration
  ui: {
    theme: process.env.UI_THEME || 'dark',
    language: process.env.UI_LANGUAGE || 'en',
    timezone: process.env.UI_TIMEZONE || 'UTC',
    dateFormat: process.env.UI_DATE_FORMAT || 'YYYY-MM-DD HH:mm:ss'
  },
  
  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    enableConsole: process.env.LOG_ENABLE_CONSOLE !== 'false',
    enableFile: process.env.LOG_ENABLE_FILE === 'true',
    logFile: process.env.LOG_FILE || 'logs/auranest.log'
  }
}; 