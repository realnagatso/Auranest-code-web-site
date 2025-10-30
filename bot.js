require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder, Collection } = require("discord.js");
const mongoose = require("mongoose");

// Discord Bot Client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildPresences
  ]
});

// Command collection
client.commands = new Collection();

// MongoDB Connection
mongoose.connect(process.env.MONGO_URL, {
  useUnifiedTopology: true,
  useNewUrlParser: true,
});

mongoose.connection.on("connected", () => {
  console.log("✅ Bot connected to MongoDB");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ Bot MongoDB Connection Error:", err);
});

// Import Schemas
const Code = require("./src/schemas/code");
const User = require("./src/schemas/user");

// Bot Ready Event
client.once('ready', () => {
  console.log(`🤖 AuraNest Bot logged in as ${client.user.tag}`);
  client.user.setActivity('AuraNest Code Share', { type: 'WATCHING' });
  
  // Set bot status
  client.user.setStatus('online');
  
  console.log(`📊 Bot is in ${client.guilds.cache.size} servers`);
});

// Message Event Handler
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild) return;

  // Check if message is in the configured guild
  if (message.guild.id !== process.env.GUILD_ID) return;

  // Handle commands
  if (message.content.startsWith('!')) {
    const args = message.content.slice(1).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    switch (command) {
      case 'help':
        await handleHelpCommand(message);
        break;
      case 'codes':
        await handleCodesCommand(message, args);
        break;
      case 'share':
        await handleShareCommand(message, args);
        break;
      case 'search':
        await handleSearchCommand(message, args);
        break;
      case 'stats':
        await handleStatsCommand(message);
        break;
      case 'info':
        await handleInfoCommand(message);
        break;
    }
  }
});

// Command Handlers
async function handleHelpCommand(message) {
  const embed = new EmbedBuilder()
    .setTitle("🆘 AuraNest Bot Commands")
    .setDescription("Here are the available commands:")
    .addFields(
      { name: "!help", value: "Show this help message", inline: true },
      { name: "!codes", value: "Show recent shared codes", inline: true },
      { name: "!share", value: "Share a code snippet", inline: true },
      { name: "!search", value: "Search for codes", inline: true },
      { name: "!stats", value: "Show bot statistics", inline: true },
      { name: "!info", value: "Show bot information", inline: true }
    )
    .setColor("#7289DA")
    .setTimestamp();

  message.reply({ embeds: [embed] });
}

async function handleCodesCommand(message, args) {
  try {
    const limit = args[0] ? parseInt(args[0]) : 5;
    const codes = await Code.find({}).sort({ createdAt: -1 }).limit(limit);

    if (codes.length === 0) {
      return message.reply("No codes have been shared yet!");
    }

    const embed = new EmbedBuilder()
      .setTitle("📝 Recent Shared Codes")
      .setColor("#00ff00");

    codes.forEach((code, index) => {
      embed.addFields({
        name: `${index + 1}. ${code.title}`,
        value: `**Language:** ${code.language}\n**Author:** ${code.authorName}\n**Category:** ${code.category}\n**Date:** ${new Date(code.createdAt).toLocaleDateString()}`
      });
    });

    message.reply({ embeds: [embed] });
  } catch (error) {
    console.error("Error in codes command:", error);
    message.reply("An error occurred while fetching codes.");
  }
}

async function handleShareCommand(message, args) {
  try {
    // Check if user has permission to share codes
    const member = message.member;
    if (!member.roles.cache.has(process.env.CODE_SHARER_ROLE_ID)) {
      return message.reply("❌ You don't have permission to share codes!");
    }

    if (args.length < 2) {
      return message.reply("❌ Usage: !share <title> <code> [language] [category]");
    }

    const title = args[0];
    const code = args.slice(1).join(" ");
    const language = args[args.length - 2] || "text";
    const category = args[args.length - 1] || "general";

    const newCode = new Code({
      title,
      description: `Shared via Discord by ${message.author.username}`,
      code,
      language,
      category,
      author: message.author.id,
      authorName: message.author.username,
      authorAvatar: message.author.avatar
    });

    await newCode.save();

    // Log to Discord
    const logChannel = client.channels.cache.get(process.env.CODE_LOG_CHANNEL_ID);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle("🆕 New Code Shared via Discord")
        .setDescription(`**${title}** by ${message.author.username}`)
        .addFields(
          { name: "Language", value: language, inline: true },
          { name: "Category", value: category, inline: true },
          { name: "Channel", value: message.channel.name, inline: true }
        )
        .setColor("#00ff00")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    const successEmbed = new EmbedBuilder()
      .setTitle("✅ Code Shared Successfully!")
      .setDescription(`**${title}** has been added to the code database.`)
      .addFields(
        { name: "Language", value: language, inline: true },
        { name: "Category", value: category, inline: true }
      )
      .setColor("#00ff00")
      .setTimestamp();

    message.reply({ embeds: [successEmbed] });
  } catch (error) {
    console.error("Error in share command:", error);
    message.reply("❌ An error occurred while sharing the code.");
  }
}

async function handleSearchCommand(message, args) {
  try {
    if (args.length === 0) {
      return message.reply("❌ Usage: !search <query>");
    }

    const query = args.join(" ");
    const codes = await Code.find({
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { language: { $regex: query, $options: 'i' } },
        { category: { $regex: query, $options: 'i' } }
      ]
    }).limit(5);

    if (codes.length === 0) {
      return message.reply(`❌ No codes found matching "${query}"`);
    }

    const embed = new EmbedBuilder()
      .setTitle(`🔍 Search Results for "${query}"`)
      .setColor("#0099ff");

    codes.forEach((code, index) => {
      embed.addFields({
        name: `${index + 1}. ${code.title}`,
        value: `**Language:** ${code.language}\n**Author:** ${code.authorName}\n**Category:** ${code.category}`
      });
    });

    message.reply({ embeds: [embed] });
  } catch (error) {
    console.error("Error in search command:", error);
    message.reply("❌ An error occurred while searching.");
  }
}

async function handleStatsCommand(message) {
  try {
    const totalCodes = await Code.countDocuments();
    const totalUsers = await User.countDocuments();
    const guild = message.guild;
    const memberCount = guild.memberCount;

    const embed = new EmbedBuilder()
      .setTitle("📊 AuraNest Bot Statistics")
      .addFields(
        { name: "Total Codes", value: totalCodes.toString(), inline: true },
        { name: "Total Users", value: totalUsers.toString(), inline: true },
        { name: "Server Members", value: memberCount.toString(), inline: true },
        { name: "Bot Uptime", value: formatUptime(client.uptime), inline: true },
        { name: "Server", value: guild.name, inline: true },
        { name: "Bot Version", value: "1.0.0", inline: true }
      )
      .setColor("#ff9900")
      .setTimestamp();

    message.reply({ embeds: [embed] });
  } catch (error) {
    console.error("Error in stats command:", error);
    message.reply("❌ An error occurred while fetching statistics.");
  }
}

async function handleInfoCommand(message) {
  const embed = new EmbedBuilder()
    .setTitle("ℹ️ AuraNest Bot Information")
    .setDescription("A Discord bot for the AuraNest Code Sharing community.")
    .addFields(
      { name: "Bot Name", value: client.user.username, inline: true },
      { name: "Bot ID", value: client.user.id, inline: true },
      { name: "Created At", value: client.user.createdAt.toDateString(), inline: true },
      { name: "Server Count", value: client.guilds.cache.size.toString(), inline: true },
      { name: "Ping", value: `${client.ws.ping}ms`, inline: true },
      { name: "Node.js Version", value: process.version, inline: true }
    )
    .setColor("#7289DA")
    .setTimestamp();

  message.reply({ embeds: [embed] });
}

// Utility Functions
function formatUptime(ms) {
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

// Guild Member Add Event
client.on('guildMemberAdd', async (member) => {
  if (member.guild.id !== process.env.GUILD_ID) return;

  const welcomeEmbed = new EmbedBuilder()
    .setTitle("🎉 Welcome to AuraNest!")
    .setDescription(`Welcome ${member.user.username} to the AuraNest Code Sharing community!`)
    .addFields(
      { name: "Member Count", value: member.guild.memberCount.toString(), inline: true },
      { name: "Server", value: member.guild.name, inline: true }
    )
    .setColor("#00ff00")
    .setTimestamp();

  // Send welcome message to a general channel (you can customize this)
  const generalChannel = member.guild.channels.cache.find(ch => 
    ch.type === 0 && ch.name.includes('general')
  );
  
  if (generalChannel) {
    generalChannel.send({ embeds: [welcomeEmbed] });
  }
});

// Error Handling
client.on('error', (error) => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

// Bot Login
client.login(process.env.DISCORD_TOKEN); 