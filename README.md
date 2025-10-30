# AuraNest Discord Code Share

A modern, feature-rich Discord code sharing website and bot built with Node.js, Express, and Discord.js. Share, discover, and learn from code snippets in your Discord community.

## ✨ Features

### Website Features
- 🔐 **Discord OAuth2 Authentication** - Secure login with Discord accounts
- 📝 **Code Sharing** - Share code snippets with syntax highlighting
- 🔍 **Advanced Search** - Search by title, description, language, or category
- 👥 **User Profiles** - View user statistics and shared codes
- 🎨 **Modern UI** - Beautiful, responsive design with glassmorphism effects
- 📱 **Mobile Friendly** - Optimized for all devices
- 🌐 **Real-time Updates** - Live Discord integration

### Discord Bot Features
- 📋 **Slash Commands** - Easy-to-use bot commands
- 🔗 **Discord Integration** - Share codes directly from Discord
- 📊 **Statistics** - View community stats and bot information
- 🎉 **Welcome Messages** - Automatic welcome for new members
- 📝 **Code Logging** - Log all shared codes to designated channels
- 🛡️ **Permission System** - Role-based access control

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MongoDB 4.4+
- Discord Bot Token
- Discord Application (Client ID & Secret)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd auranest-discord-code-share
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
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
   
   # Role IDs
   OWNER_ROLE_ID=owner_role_id_here
   ADMIN_ROLE_ID=admin_role_id_here
   CODE_SHARER_ROLE_ID=code_sharer_role_id_here
   BOOSTER_ROLE_ID=booster_role_id_here
   DIAMOND_ROLE_ID=diamond_role_id_here
   GOLD_ROLE_ID=gold_role_id_here
   NORMAL_ROLE_ID=normal_role_id_here
   
   # Channel IDs
   CODE_LOG_CHANNEL_ID=code_log_channel_id_here
   BUG_LOG_CHANNEL_ID=bug_log_channel_id_here
   ```

4. **Set up Discord Bot**
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Create a new application
   - Go to "Bot" section and create a bot
   - Copy the bot token to your `.env` file
   - Go to "OAuth2" section and copy Client ID and Secret
   - Add bot to your Discord server with required permissions

5. **Set up MongoDB**
   - Install MongoDB locally or use MongoDB Atlas
   - Create a database named `auranest_code_share`
   - Update the `MONGO_URL` in your `.env` file

6. **Start the application**
   ```bash
   # Start both website and bot
   npm start
   
   # Start only the website
   npm run dev
   
   # Start only the bot
   npm run bot
   ```

## 🎯 Discord Bot Commands

| Command | Description | Usage |
|---------|-------------|-------|
| `!help` | Show available commands | `!help` |
| `!codes` | Show recent shared codes | `!codes [limit]` |
| `!share` | Share a code snippet | `!share <title> <code> [language] [category]` |
| `!search` | Search for codes | `!search <query>` |
| `!stats` | Show bot statistics | `!stats` |
| `!info` | Show bot information | `!info` |

## 🏗️ Project Structure

```
auranest-discord-code-share/
├── src/
│   ├── configs/          # Configuration files
│   ├── public/           # Static assets
│   │   ├── css/         # Stylesheets
│   │   └── js/          # JavaScript files
│   ├── schemas/         # MongoDB schemas
│   └── views/           # EJS templates
├── app.js               # Main Express application
├── bot.js               # Discord bot
├── package.json         # Dependencies and scripts
└── README.md           # This file
```

## 🔧 Configuration

### Discord Bot Permissions
Your bot needs the following permissions:
- Send Messages
- Embed Links
- Read Message History
- Manage Messages (optional)
- View Channels
- Read Messages

### Required Discord Roles
Set up these roles in your Discord server:
- **Owner Role** - Full access to everything
- **Admin Role** - Administrative access
- **Code Sharer Role** - Can share codes
- **Booster Role** - Server boosters
- **Diamond/Gold/Normal Roles** - User tiers

### Environment Variables
All configuration is done through environment variables. See `env.example` for the complete list.

## 🎨 Customization

### Styling
- Edit `src/public/css/style.css` to customize the appearance
- Modify color variables in the `:root` selector
- Add custom animations and effects

### Templates
- Edit EJS templates in `src/views/` to modify page layouts
- Add new routes in `app.js`
- Create new bot commands in `bot.js`

### Database Schema
- Modify schemas in `src/schemas/` to add new fields
- Add new models for additional features

## 🚀 Deployment

### Local Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Docker (Optional)
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 📱 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Home page |
| GET | `/codes` | Browse all codes |
| GET | `/code/:id` | View specific code |
| GET | `/share` | Code sharing form |
| POST | `/share` | Submit new code |
| GET | `/profile` | User profile |
| GET | `/admin` | Admin panel |
| GET | `/login` | Discord OAuth |
| GET | `/logout` | Logout user |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you need help:
1. Check the [Issues](https://github.com/your-repo/issues) page
2. Create a new issue with detailed information
3. Join our Discord server for community support

## 🙏 Acknowledgments

- Built with [Express.js](https://expressjs.com/)
- Discord integration with [Discord.js](https://discord.js.org/)
- Database with [MongoDB](https://www.mongodb.com/)
- UI framework [Bootstrap](https://getbootstrap.com/)
- Code highlighting with [Prism.js](https://prismjs.com/)

---

**Made with ❤️ by the AuraNest Team** 