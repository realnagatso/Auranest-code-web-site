# 🚀 AuraNest Setup Guide

This guide will help you set up the AuraNest Discord Code Share project step by step.

## 📋 Prerequisites

- Node.js 16+ installed
- MongoDB installed and running (or MongoDB Atlas account)
- Discord account and server
- Git installed

## 🔧 Step 1: Environment Configuration

1. **Copy the environment template:**
   ```bash
   cp env.example .env
   ```

2. **Edit the `.env` file** with your configuration:
   ```env
   # Discord Bot Configuration
   DISCORD_TOKEN=your_discord_bot_token_here
   DISCORD_CLIENT_ID=your_discord_client_id_here
   DISCORD_CLIENT_SECRET=your_discord_client_secret_here
   DISCORD_CALLBACK_URL=http://localhost:3000/callback
   
   # MongoDB Configuration
   MONGO_URL=mongodb://localhost:27017/auranest_code_share
   
   # Website Configuration
   PORT=3000
   SESSION_SECRET=your_session_secret_here
   DOMAIN=http://localhost:3000
   
   # Discord Guild Configuration
   GUILD_ID=your_discord_server_id_here
   GUILD_INVITE=your_discord_invite_link_here
   
   # Role IDs (get these from your Discord server)
   OWNER_ROLE_ID=owner_role_id_here
   ADMIN_ROLE_ID=admin_role_id_here
   CODE_SHARER_ROLE_ID=code_sharer_role_id_here
   BOOSTER_ROLE_ID=booster_role_id_here
   DIAMOND_ROLE_ID=diamond_role_id_here
   GOLD_ROLE_ID=gold_role_id_here
   NORMAL_ROLE_ID=normal_role_id_here
   
   # Channel IDs (get these from your Discord server)
   CODE_LOG_CHANNEL_ID=code_log_channel_id_here
   BUG_LOG_CHANNEL_ID=bug_log_channel_id_here
   ```

## 🤖 Step 2: Discord Bot Setup

1. **Go to [Discord Developer Portal](https://discord.com/developers/applications)**

2. **Create a new application:**
   - Click "New Application"
   - Give it a name (e.g., "AuraNest Bot")
   - Click "Create"

3. **Set up the bot:**
   - Go to "Bot" section
   - Click "Add Bot"
   - Copy the bot token to your `.env` file
   - Enable required intents:
     - Presence Intent
     - Server Members Intent
     - Message Content Intent

4. **Configure OAuth2:**
   - Go to "OAuth2" section
   - Copy Client ID and Client Secret to your `.env` file
   - Add redirect: `http://localhost:3000/callback`
   - Set scopes: `identify`, `guilds`

5. **Invite bot to your server:**
   - Go to "OAuth2" → "URL Generator"
   - Select scopes: `bot`, `applications.commands`
   - Select bot permissions:
     - Send Messages
     - Embed Links
     - Read Message History
     - Use External Emojis
     - Add Reactions
     - View Channels
     - Read Messages
   - Copy the generated URL and open it in browser
   - Select your server and authorize

## 🗄️ Step 3: MongoDB Setup

### Option A: Local MongoDB
1. **Install MongoDB** on your system
2. **Start MongoDB service**
3. **Create database:**
   ```bash
   mongosh
   use auranest_code_share
   exit
   ```

### Option B: MongoDB Atlas (Recommended)
1. **Go to [MongoDB Atlas](https://www.mongodb.com/atlas)**
2. **Create free cluster**
3. **Create database user**
4. **Get connection string**
5. **Update `MONGO_URL` in `.env`**

## 🎭 Step 4: Discord Server Setup

1. **Create required roles** in your Discord server:
   - **Owner** (highest priority)
   - **Admin** (administrative access)
   - **Code Sharer** (can share codes)
   - **Booster** (server boosters)
   - **Diamond** (premium users)
   - **Gold** (premium users)
   - **Normal** (regular users)

2. **Get role IDs:**
   - Enable Developer Mode in Discord
   - Right-click on each role → "Copy ID"
   - Paste into your `.env` file

3. **Create logging channels:**
   - `#code-logs` - for code sharing notifications
   - `#bug-reports` - for bug reports
   - Copy channel IDs to your `.env` file

## 📦 Step 5: Install Dependencies

```bash
npm install
```

## 🚀 Step 6: Start the Application

```bash
# Start everything (website + bot)
npm start

# Start in development mode (with auto-reload)
npm run dev

# Start only the website
npm run website

# Start only the bot
npm run bot
```

## ✅ Step 7: Verify Setup

1. **Check console output** for:
   - ✅ Connected to MongoDB
   - 🤖 AuraNest Bot logged in
   - 🌐 Website running on port 3000

2. **Visit the website:**
   - Open `http://localhost:3000`
   - Click "Login with Discord"
   - Authorize the application

3. **Test Discord bot:**
   - Go to your Discord server
   - Type `!help` to see available commands

## 🐛 Troubleshooting

### Common Issues:

1. **"Missing environment variables"**
   - Check your `.env` file
   - Ensure all required variables are set

2. **"MongoDB connection failed"**
   - Verify MongoDB is running
   - Check connection string in `.env`
   - Ensure network access (for Atlas)

3. **"Discord bot failed to login"**
   - Verify bot token is correct
   - Check bot permissions
   - Ensure bot is invited to server

4. **"OAuth callback failed"**
   - Verify callback URL in Discord Developer Portal
   - Check client ID and secret
   - Ensure redirect URI matches exactly

### Getting Help:

- Check the console output for error messages
- Verify all environment variables are set correctly
- Ensure Discord bot has required permissions
- Check MongoDB connection and permissions

## 🎉 Success!

Once everything is working:
- Your website will be available at `http://localhost:3000`
- The Discord bot will respond to commands in your server
- Users can login with Discord and start sharing code
- Admins can manage the platform through the admin panel

## 🔄 Next Steps

- Customize the website design in `src/public/css/style.css`
- Add new bot commands in `bot.js`
- Modify database schemas in `src/schemas/`
- Add new website routes in `app.js`

Happy coding! 🚀 