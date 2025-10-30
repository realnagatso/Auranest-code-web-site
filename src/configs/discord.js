const { Client, GatewayIntentBits } = require('discord.js');
const config = require('./config');

// Discord Bot Client Configuration
const botConfig = {
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessageReactions
  ],
  partials: [
    'MESSAGE',
    'CHANNEL',
    'REACTION',
    'USER',
    'GUILD_MEMBER'
  ],
  allowedMentions: {
    parse: ['users', 'roles'],
    repliedUser: true
  },
  presence: {
    status: 'online',
    activities: [
      {
        name: 'AuraNest Code Share',
        type: 'WATCHING'
      }
    ]
  }
};

// Create Discord client
function createDiscordClient() {
  const client = new Client(botConfig);
  
  // Bot ready event
  client.once('ready', () => {
    console.log(`🤖 AuraNest Bot logged in as ${client.user.tag}`);
    console.log(`📊 Bot is in ${client.guilds.cache.size} servers`);
    
    // Set bot activity
    client.user.setActivity('AuraNest Code Share', { type: 'WATCHING' });
    
    // Log guild information
    client.guilds.cache.forEach(guild => {
      console.log(`🏠 Server: ${guild.name} (${guild.id}) - ${guild.memberCount} members`);
    });
  });
  
  // Bot error handling
  client.on('error', (error) => {
    console.error('❌ Discord client error:', error);
  });
  
  // Bot disconnect handling
  client.on('disconnect', () => {
    console.log('⚠️ Discord bot disconnected');
  });
  
  // Bot reconnect handling
  client.on('reconnecting', () => {
    console.log('🔄 Discord bot reconnecting...');
  });
  
  return client;
}

// Discord OAuth2 Configuration
const oauthConfig = {
  clientID: config.discordClientID,
  clientSecret: config.discordClientSecret,
  callbackURL: config.discordCallbackURL,
  scope: ['identify', 'guilds', 'email'],
  prompt: 'consent'
};

// Discord API endpoints
const discordAPI = {
  baseURL: 'https://discord.com/api/v10',
  endpoints: {
    user: '/users/@me',
    guilds: '/users/@me/guilds',
    guild: (guildId) => `/guilds/${guildId}`,
    guildMember: (guildId, userId) => `/guilds/${guildId}/members/${userId}`,
    guildRoles: (guildId) => `/guilds/${guildId}/roles`,
    guildChannels: (guildId) => `/guilds/${guildId}/channels`
  }
};

// Permission constants
const permissions = {
  // Bot permissions
  botPermissions: [
    'SendMessages',
    'EmbedLinks',
    'ReadMessageHistory',
    'UseExternalEmojis',
    'AddReactions',
    'ViewChannel',
    'ReadMessages'
  ],
  
  // User permissions for code sharing
  userPermissions: [
    'SendMessages',
    'ReadMessageHistory',
    'ViewChannel'
  ]
};

// Role hierarchy for permission checking
const roleHierarchy = {
  owner: config.ownerRole,
  admin: config.adminRole,
  moderator: config.codeSharer,
  booster: config.booster,
  diamond: config.diamondRole,
  gold: config.goldRole,
  normal: config.normalRole
};

// Check if user has required role
function hasRole(member, roleId) {
  if (!member || !roleId) return false;
  return member.roles.cache.has(roleId);
}

// Check if user has permission level
function hasPermissionLevel(member, level) {
  if (!member) return false;
  
  switch (level) {
    case 'owner':
      return hasRole(member, roleHierarchy.owner);
    case 'admin':
      return hasRole(member, roleHierarchy.owner) || hasRole(member, roleHierarchy.admin);
    case 'moderator':
      return hasRole(member, roleHierarchy.owner) || 
             hasRole(member, roleHierarchy.admin) || 
             hasRole(member, roleHierarchy.moderator);
    case 'booster':
      return hasRole(member, roleHierarchy.booster);
    case 'premium':
      return hasRole(member, roleHierarchy.diamond) || hasRole(member, roleHierarchy.gold);
    default:
      return true; // Normal users can view
  }
}

// Get user's highest role level
function getUserRoleLevel(member) {
  if (!member) return 'guest';
  
  if (hasRole(member, roleHierarchy.owner)) return 'owner';
  if (hasRole(member, roleHierarchy.admin)) return 'admin';
  if (hasRole(member, roleHierarchy.moderator)) return 'moderator';
  if (hasRole(member, roleHierarchy.booster)) return 'booster';
  if (hasRole(member, roleHierarchy.diamond)) return 'diamond';
  if (hasRole(member, roleHierarchy.gold)) return 'gold';
  
  return 'normal';
}

module.exports = {
  botConfig,
  createDiscordClient,
  oauthConfig,
  discordAPI,
  permissions,
  roleHierarchy,
  hasRole,
  hasPermissionLevel,
  getUserRoleLevel
}; 