require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const ejs = require("ejs");
const path = require("path");
const passport = require("passport");
const { Strategy } = require("passport-discord");
const session = require("express-session");
const mongoose = require("mongoose");
const moment = require("moment");
const MongoStore = require('connect-mongo');

// Discord Bot Client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Middlewares
app.engine(".ejs", ejs.__express);
app.set("view engine", "ejs");
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ limit: "50mb", extended: false }));
app.use(cookieParser());
app.set("views", path.join(__dirname, "src/views"));
app.use(express.static(path.join(__dirname, "src/public")));
app.use(session({ 
  secret: process.env.SESSION_SECRET || "auranest-secret-session", 
  resave: false, 
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URL,
    collectionName: 'sessions',
    ttl: 24 * 60 * 60
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));
app.use(passport.initialize());
app.use(passport.session());

// Session debug middleware - Commented out for production
// app.use((req, res, next) => {
//   console.log('🔍 Session Debug:', {
//     sessionID: req.sessionID,
//     hasUser: !!req.user,
//     username: req.user?.username,
//     path: req.path
//   });
//   next();
// });

// Passport Configuration
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

const scopes = ["identify", "guilds"];
passport.use(new Strategy({
  clientID: process.env.DISCORD_CLIENT_ID,
  clientSecret: process.env.DISCORD_CLIENT_SECRET,
  callbackURL: process.env.DISCORD_CALLBACK_URL,
  scope: scopes,
}, (accessToken, refreshToken, profile, done) => {
  process.nextTick(() => done(null, profile));
}));

// Authentication Routes
app.get("/login", (req, res, next) => {
  // Store the redirect URL in session
  if (req.query.redirect) {
    req.session.redirectUrl = req.query.redirect;
  }
  passport.authenticate("discord", { scope: scopes })(req, res, next);
});

app.get("/callback", passport.authenticate("discord", { failureRedirect: "/error" }), (req, res) => {
  // Redirect to stored URL or home page
  const redirectUrl = req.session.redirectUrl || "/";
  delete req.session.redirectUrl; // Clean up
  
  res.redirect(redirectUrl);
});

app.get("/logout", (req, res) => {
  req.logOut((err) => {
    if (err) {
      console.error('❌ Logout error:', err);
    }
    req.session.destroy((err) => {
      if (err) {
        console.error('❌ Session destroy error:', err);
      }
      res.redirect("/");
    });
  });
});

// MongoDB Connection (with detailed logging)
function sanitizeMongoUrl(url) {
  if (!url) return 'undefined';
  try {
    // Hide username:password
    return url.replace(/:\/\/([^:@]+):([^@]+)@/i, '://$1:***@');
  } catch {
    return 'invalid-url';
  }
}

// Optional: enable mongoose debug logs via env
if (process.env.MONGOOSE_DEBUG === 'true') {
  mongoose.set('debug', true);
}

const mongoUrl = process.env.MONGO_URL;
console.log('🗄️  Connecting to MongoDB...', {
  url: sanitizeMongoUrl(mongoUrl)
});

// Warn if URL appears to be missing a database name (e.g., ends with .net/?)
try {
  const missingDbName = /mongodb(?:\+srv)?:\/\/[^/]+\/(?:\?|$)/i.test(mongoUrl || '');
  if (missingDbName) {
    console.warn('⚠️  MONGO_URL has no database name. Example: mongodb+srv://user:pass@cluster.mongodb.net/auranest');
  }
} catch {}

mongoose.connect(mongoUrl, {
  serverSelectionTimeoutMS: 15000, // fail fast in 15s if cluster not reachable/allowed
  heartbeatFrequencyMS: 5000
}).catch(err => {
  console.error('❌ Immediate Mongo connect error:', err);
});

mongoose.connection.on('connected', () => {
  const dbName = mongoose.connection.name;
  const host = mongoose.connection.host;
  console.log(`✅ MongoDB connected (db: ${dbName}, host: ${host})`);
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB Connection Error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});

// Import Schemas
const Code = require("./src/schemas/code");
const User = require("./src/schemas/user");
const Contributor = require("./src/schemas/contributor");

// Helper function to get user's package level
function getUserPackageLevel(member) {
  if (member.roles.cache.has(process.env.DIAMOND_ROLE_ID)) {
    return 'diamond';
  } else if (member.roles.cache.has(process.env.GOLD_ROLE_ID)) {
    return 'gold';
  } else if (member.roles.cache.has(process.env.BOOSTER_ROLE_ID)) {
    return 'premium';
  } else {
    return 'normal';
  }
}

// Main Routes
app.get("/", async (req, res) => {
  try {
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      console.error('❌ Bot is not in the specified Discord server');
      return res.render("error", { 
        message: "Bot is not in the Discord server. Please add the bot to your server.",
        icon: null 
      });
    }

    // Check if bot has necessary permissions
    const botMember = guild.members.cache.get(client.user.id);
    if (!botMember) {
      console.error('❌ Bot member not found in guild');
      return res.render("error", { 
        message: "Bot permissions error. Please check bot permissions.",
        icon: null 
      });
    }

    // Check for required permissions
    const requiredPermissions = ['ViewChannel', 'ReadMessageHistory'];
    const missingPermissions = requiredPermissions.filter(perm => !botMember.permissions.has(perm));
    
    if (missingPermissions.length > 0) {
      console.error('❌ Bot missing permissions:', missingPermissions);
      return res.render("error", { 
        message: `Bot is missing required permissions: ${missingPermissions.join(', ')}`,
        icon: null 
      });
    }

    // Fetch all members if cache is empty
    if (guild.members.cache.size === 0) {
      try {
        // console.log('📥 Fetching guild members...');
        await guild.members.fetch();
        // console.log(`✅ Fetched ${guild.members.cache.size} members`);
      } catch (error) {
        console.error('❌ Error fetching members:', error);
        return res.render("error", { 
          message: "Error loading server members. Please check bot permissions.",
          icon: guild.iconURL({ dynamic: true })
        });
      }
    }

    // Fetch fresh member data for team display
    try {
      await guild.members.fetch();
    } catch (error) {
      console.error('Error refreshing guild members:', error);
    }

    // Get all members with their roles
    const allMembers = guild.members.cache;
    
    // Helper function to get user's highest role
    function getUserHighestRole(member) {
      if (process.env.OWNER_ROLE_ID && member.roles.cache.has(process.env.OWNER_ROLE_ID)) {
        return 'owner';
      }
      if (process.env.ADMIN_ROLE_ID && member.roles.cache.has(process.env.ADMIN_ROLE_ID)) {
        return 'admin';
      }
      if (process.env.CODE_SHARER_ROLE_ID && member.roles.cache.has(process.env.CODE_SHARER_ROLE_ID)) {
        return 'codeSharer';
      }
      if (member.permissions.has('Administrator')) {
        return 'admin';
      }
      return 'normal';
    }
    
    // Categorize members by their highest role
    const owners = new Map();
    const admins = new Map();
    const codeSharers = new Map();
    
    allMembers.forEach(member => {
      const highestRole = getUserHighestRole(member);
      
      switch (highestRole) {
        case 'owner':
          owners.set(member.id, member);
          break;
        case 'admin':
          admins.set(member.id, member);
          break;
        case 'codeSharer':
          codeSharers.set(member.id, member);
          break;
      }
    });
    
    // Fallback: If no owners found, add server owner
    if (owners.size === 0 && guild.ownerId) {
      const serverOwner = guild.members.cache.get(guild.ownerId);
      if (serverOwner) {
        owners.set(serverOwner.id, serverOwner);
        // console.log(`   🆘 Fallback: Added server owner ${serverOwner.user.username} as owner`);
      }
    }

    // Debug logging - Commented out for production
    // console.log('🔍 Role Debug Info:');
    // console.log(`   Owner Role ID: ${process.env.OWNER_ROLE_ID}`);
    // console.log(`   Admin Role ID: ${process.env.ADMIN_ROLE_ID}`);
    // console.log(`   Code Sharer Role ID: ${process.env.CODE_SHARER_ROLE_ID}`);
    // console.log(`   Found Owners: ${owners.size}`);
    // console.log(`   Found Admins: ${admins.size}`);
    // console.log(`   Found Code Sharers: ${codeSharers.size}`);
    
    // Log each owner for debugging
    // owners.forEach(owner => {
    //   console.log(`   👑 Owner: ${owner.user.username} (${owner.user.id})`);
    // });
    
    // Get current user's member info and admin status - Fetch fresh data from Discord
    let currentUser = req.user;
    if (req.user) {
      try {
        // Fetch fresh member data from Discord
        const member = await guild.members.fetch(req.user.id);
        if (member) {
          currentUser = {
            ...req.user,
            isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
            isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
          };
        }
      } catch (error) {
        console.error('Error fetching fresh member data:', error);
        // Fallback to cached data
        const member = guild.members.cache.get(req.user.id);
        if (member) {
          currentUser = {
            ...req.user,
            isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
            isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
          };
        }
      }
    }

    res.render("index", {
      user: currentUser,
      icon: guild.iconURL({ dynamic: true }),
      owners,
      admins,
      codeSharers,
      reqMember: req.user ? await guild.members.fetch(req.user.id).catch(() => guild.members.cache.get(req.user.id)) : null
    });
  } catch (error) {
    console.error("Error in main route:", error);
    res.render("error", { 
      message: "An error occurred",
      icon: null 
    });
  }
});

app.get("/discord", async (req, res) => {
  const guild = await getGuildSafe();
  res.render("discord", {
    icon: guild ? guild.iconURL({ dynamic: true }) : null,
    guildInvite: process.env.GUILD_INVITE
  });
});

app.get("/information", async (req, res) => {
  const guild = await getGuildSafe();
  
  // Get current user's member info and admin status
  let currentUser = req.user;
  if (req.user && guild) {
    try { await guild.members.fetch(); } catch {}
    const member = guild.members.cache.get(req.user.id);
    if (member) {
      currentUser = {
        ...req.user,
        isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
        isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
      };
    }
  }
  
  res.render("info", {
    user: currentUser,
    icon: guild ? guild.iconURL({ dynamic: true }) : null
  });
});

app.get("/codes", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/codes");
  }
  
  // Check if user is in the Discord server
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (!guild) {
    console.error('❌ Bot is not in the specified Discord server');
    return res.render("error", { 
      message: "Bot is not in the Discord server. Please add the bot to your server.",
      icon: null 
    });
  }

  // Fetch members if cache is empty
  if (guild.members.cache.size === 0) {
    try {
      await guild.members.fetch();
    } catch (error) {
      console.error('❌ Error fetching members:', error);
      return res.render("error", { 
        message: "Error loading server members. Please check bot permissions.",
        icon: guild.iconURL({ dynamic: true })
      });
    }
  }
  
  const member = guild.members.cache.get(req.user.id);
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }
  
  try {
    // Get user's package level
    const userPackage = getUserPackageLevel(member);
    
    // Filter codes based on package level
    let codesQuery = {};
    if (userPackage === 'normal') {
      codesQuery = { package: { $in: ['normal'] } };
    } else if (userPackage === 'gold') {
      codesQuery = { package: { $in: ['normal', 'gold'] } };
    } else if (userPackage === 'diamond') {
      codesQuery = { package: { $in: ['normal', 'gold', 'diamond'] } };
    } else if (userPackage === 'premium') {
      codesQuery = {}; // Premium can see all codes
    }
    
    const codes = await Code.find(codesQuery).sort({ createdAt: -1 });
    
    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    res.render("codes", {
      user: currentUser,
      codes,
      userPackage,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error fetching codes:", error);
    res.render("error", { 
      message: "Error fetching codes",
      icon: null 
    });
  }
});

app.get("/share", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/share");
  }
  
  // Check if user is in the Discord server
  const guild = await getGuildSafe();
  if (!guild) {
    return res.render("error", { 
      message: "Discord server not found",
      icon: null 
    });
  }
  
  try { await guild.members.fetch(); } catch {}
  const member = guild.members.cache.get(req.user.id);
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }
  
  // Check if user has permission to share codes (Owner, Admin, or Code Sharer)
  const isOwner = member.roles.cache.has(process.env.OWNER_ROLE_ID);
  const isAdmin = member.roles.cache.has(process.env.ADMIN_ROLE_ID);
  const isCodeSharer = member.roles.cache.has(process.env.CODE_SHARER_ROLE_ID);
  const hasAdminPerm = member.permissions.has('Administrator');
  const isServerOwner = guild.ownerId === req.user.id;
  
  const hasPermission = isOwner || isAdmin || isCodeSharer || hasAdminPerm || isServerOwner;
  

  
  if (!hasPermission) {
    return res.render("error", { 
      message: "You don't have permission to share codes. Please contact an administrator.",
      icon: guild.iconURL({ dynamic: true })
    });
  }
  
  // Get current user's member info and admin status
  let currentUser = req.user;
  if (req.user) {
    const member = guild.members.cache.get(req.user.id);
    if (member) {
      currentUser = {
        ...req.user,
        isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
        isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
      };
    }
  }

  res.render("shareCode", {
    user: currentUser,
    icon: guild.iconURL({ dynamic: true })
  });
});

app.post("/share", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { title, description, code, language, category } = req.body;
    
    if (!title || !code) {
      return res.status(400).json({ error: "Title and code are required" });
    }

    const newCode = new Code({
      title,
      description,
      code,
      language: language || "text",
      category: category || "discord-bot",
      author: req.user.id,
      authorName: req.user.username,
      authorAvatar: req.user.avatar
    });

    await newCode.save();

    // Log to Discord with link
    const logChannel = client.channels.cache.get(process.env.CODE_LOG_CHANNEL_ID);
    if (logChannel) {
      const codeUrl = `${process.env.DOMAIN || 'http://localhost:3000'}/code/${newCode._id}`;
      
      const embed = new EmbedBuilder()
        .setTitle("🆕 New Code Shared")
        .setDescription(`**${title}** by ${req.user.username}`)
        .addFields(
          { name: "Language", value: language || "text", inline: true },
          { name: "Category", value: category || "discord-bot", inline: true },
          { name: "Link", value: `[View Code](${codeUrl})`, inline: false }
        )
        .setColor("#00ff00")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    res.json({ success: true, codeId: newCode._id });
  } catch (error) {
    console.error("Error sharing code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/code/:id", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/code/" + req.params.id);
  }
  
  // Check if user is in the Discord server
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (!guild) {
    return res.render("error", { 
      message: "Discord server not found",
      icon: null 
    });
  }
  
  const member = guild.members.cache.get(req.user.id);
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }
  
  try {
    const code = await Code.findById(req.params.id);
    if (!code) {
      return res.render("error", { 
        message: "Code not found",
        icon: null 
      });
    }

    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    // Check if code author is a contributor
    const authorContributor = await Contributor.findOne({ discordId: code.author, isActive: true });

    // Increment view count (only if not the author viewing their own code)
    if (req.user.id !== code.author) {
      // Check if user has already viewed this code in this session
      const viewedKey = `viewed_${code._id}`;
      if (!req.session[viewedKey]) {
        const oldViews = code.views || 0;
        code.views = oldViews + 1;
        await code.save();
        req.session[viewedKey] = true;
        // console.log(`View count updated for code ${code._id}: ${oldViews} -> ${code.views}`);
      } else {
        // console.log(`User ${req.user.id} already viewed code ${code._id} in this session`);
      }
    } else {
      // console.log(`Author ${req.user.id} viewing their own code ${code._id}, view count not incremented`);
    }

    res.render("code", {
      user: currentUser,
      code,
      authorContributor,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error fetching code:", error);
    res.render("error", { 
      message: "Error fetching code",
      icon: null 
    });
  }
});

app.get("/profile", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/profile");
  }
  
  // Check if user is in the Discord server
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (!guild) {
    return res.render("error", { 
      message: "Discord server not found",
      icon: null 
    });
  }
  
  let member;
  try {
    // Fetch fresh member data from Discord
    member = await guild.members.fetch(req.user.id);
  } catch (error) {
    console.error('Error fetching fresh member data:', error);
    // Fallback to cached data
    member = guild.members.cache.get(req.user.id);
  }
  
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }

  try {
    // Get user's codes
    const userCodes = await Code.find({ author: req.user.id }).sort({ createdAt: -1 }).limit(5);
    
    // Get user stats
    const totalCodes = await Code.countDocuments({ author: req.user.id });
    const totalLikes = await Code.aggregate([
      { $match: { author: req.user.id } },
      { $group: { _id: null, total: { $sum: "$likes" } } }
    ]);
    const totalViews = await Code.aggregate([
      { $match: { author: req.user.id } },
      { $group: { _id: null, total: { $sum: "$views" } } }
    ]);

    // Check if user is admin or owner
    const isAdmin = member.roles.cache.has(process.env.ADMIN_ROLE_ID);
    const isOwner = member.roles.cache.has(process.env.OWNER_ROLE_ID);

    // Check if user is a contributor
    const contributor = await Contributor.findOne({ discordId: req.user.id, isActive: true });

    res.render("profile", {
      user: {
        ...req.user,
        roles: Array.from(member.roles.cache.values()).map(role => ({
          id: role.id,
          name: role.name,
          color: role.hexColor
        })),
        isAdmin,
        isOwner,
        joinedAt: member.joinedAt
      },
      userCodes,
      stats: {
        totalCodes,
        totalLikes: totalLikes[0]?.total || 0,
        totalViews: totalViews[0]?.total || 0
      },
      isOwnProfile: true,
      contributor,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error loading own profile:", error);
    res.render("error", { 
      message: "Error loading profile",
      icon: guild.iconURL({ dynamic: true })
    });
  }
});

// View other user's profile
app.get("/profile/:userId", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/profile/" + req.params.userId);
  }
  
  // Check if user is in the Discord server
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (!guild) {
    return res.render("error", { 
      message: "Discord server not found",
      icon: null 
    });
  }
  
  const member = guild.members.cache.get(req.user.id);
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }

  try {
    const targetUserId = req.params.userId;
    try { await guild.members.fetch(); } catch {}
    const targetMember = guild.members.cache.get(targetUserId);
    
    if (!targetMember) {
      return res.render("error", { 
        message: "User not found in the server",
        icon: guild.iconURL({ dynamic: true })
      });
    }

    // Get user's codes
    const userCodes = await Code.find({ author: targetUserId }).sort({ createdAt: -1 }).limit(5);
    
    // Get user stats
    const totalCodes = await Code.countDocuments({ author: targetUserId });
    const totalLikes = await Code.aggregate([
      { $match: { author: targetUserId } },
      { $group: { _id: null, total: { $sum: "$likes" } } }
    ]);
    const totalViews = await Code.aggregate([
      { $match: { author: targetUserId } },
      { $group: { _id: null, total: { $sum: "$views" } } }
    ]);

    // Check if target user is admin or owner
    const isTargetAdmin = targetMember.roles.cache.has(process.env.ADMIN_ROLE_ID);
    const isTargetOwner = targetMember.roles.cache.has(process.env.OWNER_ROLE_ID);

    // Check if target user is a contributor
    const targetContributor = await Contributor.findOne({ discordId: targetUserId, isActive: true });

    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    res.render("profile", {
      user: currentUser,
      targetUser: {
        id: targetMember.user.id,
        username: targetMember.user.username,
        avatar: targetMember.user.avatar,
        discriminator: targetMember.user.discriminator,
        joinedAt: targetMember.joinedAt,
        roles: Array.from(targetMember.roles.cache.values()).map(role => ({
          id: role.id,
          name: role.name,
          color: role.hexColor
        })),
        isAdmin: isTargetAdmin,
        isOwner: isTargetOwner
      },
      userCodes,
      stats: {
        totalCodes,
        totalLikes: totalLikes[0]?.total || 0,
        totalViews: totalViews[0]?.total || 0
      },
      isOwnProfile: false,
      contributor: targetContributor,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error loading user profile:", error);
    res.render("error", { 
      message: "Error loading user profile",
      icon: guild.iconURL({ dynamic: true })
    });
  }
});

app.get("/admin", async (req, res) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/login?redirect=/admin");
  }
  
  // Check if user is in the Discord server
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (!guild) {
    return res.render("error", { 
      message: "Discord server not found",
      icon: null 
    });
  }
  
  const member = guild.members.cache.get(req.user.id);
  if (!member) {
    return res.render("joinServer", {
      user: req.user,
      guildInvite: process.env.GUILD_INVITE,
      icon: guild.iconURL({ dynamic: true })
    });
  }
  
  // Check if user has admin permissions
  if (!member.roles.cache.has(process.env.OWNER_ROLE_ID) && 
      !member.roles.cache.has(process.env.ADMIN_ROLE_ID)) {
    return res.render("error", { 
      message: "Access denied. You need admin permissions to access this page.",
      icon: guild.iconURL({ dynamic: true })
    });
  }

  try {
    const codes = await Code.find({}).sort({ createdAt: -1 });
    const users = await User.find({}).sort({ createdAt: -1 });

    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    res.render("admin", {
      user: currentUser,
      codes,
      users,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error in admin route:", error);
    res.render("error", { 
      message: "Error loading admin panel",
      icon: guild.iconURL({ dynamic: true })
    });
  }
});

// Like code route
app.post("/code/:id/like", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const code = await Code.findById(req.params.id);
    if (!code) {
      return res.status(404).json({ error: "Code not found" });
    }

    // Check if user already liked
    if (!code.likedBy) {
      code.likedBy = [];
    }

    const userLikedIndex = code.likedBy.indexOf(req.user.id);
    
    if (userLikedIndex === -1) {
      // Add like
      code.likedBy.push(req.user.id);
      code.likes = (code.likes || 0) + 1;
    } else {
      // Remove like
      code.likedBy.splice(userLikedIndex, 1);
      code.likes = Math.max(0, (code.likes || 0) - 1);
    }

    await code.save();

    res.json({ 
      success: true, 
      likes: code.likes,
      isLiked: userLikedIndex === -1
    });
  } catch (error) {
    console.error("Error liking code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Report code route
app.post("/code/:id/report", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ error: "Report reason is required" });
    }

    const code = await Code.findById(req.params.id);
    if (!code) {
      return res.status(404).json({ error: "Code not found" });
    }

    // Create report
    const report = {
      reporter: req.user.id,
      reporterName: req.user.username,
      reason: reason,
      reportedAt: new Date()
    };

    if (!code.reports) {
      code.reports = [];
    }
    code.reports.push(report);

    await code.save();

    // Log to Discord
    const logChannel = client.channels.cache.get(process.env.BUG_LOG_CHANNEL_ID);
    if (logChannel) {
      const codeUrl = `${process.env.DOMAIN || 'http://localhost:3000'}/code/${code._id}`;
      
      const embed = new EmbedBuilder()
        .setTitle("🚨 Code Reported")
        .setDescription(`**${code.title}** reported by ${req.user.username}`)
        .addFields(
          { name: "Reason", value: reason, inline: false },
          { name: "Code Link", value: `[View Code](${codeUrl})`, inline: false },
          { name: "Author", value: code.authorName, inline: true },
          { name: "Total Reports", value: code.reports.length.toString(), inline: true }
        )
        .setColor("#ff0000")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error reporting code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin delete code route
app.delete("/admin/code/:id", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Check if user is in the Discord server
    const guild = await getGuildSafe();
    if (!guild) {
      return res.status(500).json({ error: "Discord server not found" });
    }

    try { await guild.members.fetch(); } catch {}
    const member = guild.members.cache.get(req.user.id);
    if (!member) {
      return res.status(403).json({ error: "Not in Discord server" });
    }

    // Check if user has admin permissions
    const isOwner = member.roles.cache.has(process.env.OWNER_ROLE_ID);
    const isAdmin = member.roles.cache.has(process.env.ADMIN_ROLE_ID);
    

    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: "Access denied. Admin permissions required." });
    }

    const code = await Code.findById(req.params.id);
    if (!code) {
      return res.status(404).json({ error: "Code not found" });
    }

    await Code.findByIdAndDelete(req.params.id);

    // Log to Discord
    const logChannel = client.channels.cache.get(process.env.CODE_LOG_CHANNEL_ID);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle("🗑️ Code Deleted by Admin")
        .setDescription(`**${code.title}** deleted by ${req.user.username}`)
        .addFields(
          { name: "Author", value: code.authorName, inline: true },
          { name: "Language", value: code.language, inline: true },
          { name: "Views", value: (code.views || 0).toString(), inline: true },
          { name: "Likes", value: (code.likes || 0).toString(), inline: true }
        )
        .setColor("#ff0000")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin clear cache route
app.post("/admin/clear-cache", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Check if user is in the Discord server
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      return res.status(500).json({ error: "Discord server not found" });
    }

    // Fetch fresh member data first
    let member;
    try {
      member = await guild.members.fetch(req.user.id);
    } catch (error) {
      member = guild.members.cache.get(req.user.id);
    }

    if (!member) {
      return res.status(403).json({ error: "Not in Discord server" });
    }

    // Check if user has admin permissions
    if (!member.roles.cache.has(process.env.OWNER_ROLE_ID) && 
        !member.roles.cache.has(process.env.ADMIN_ROLE_ID)) {
      return res.status(403).json({ error: "Access denied. Admin permissions required." });
    }

    // Clear guild member cache
    guild.members.cache.clear();
    await guild.members.fetch();

    res.json({ success: true });
  } catch (error) {
    console.error("Error clearing cache:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});



// Edit code route (for code owners)
app.get("/code/:id/edit", async (req, res) => {
  try {
    if (!req.user) {
      return res.redirect("/login?redirect=/code/" + req.params.id + "/edit");
    }

    const code = await Code.findById(req.params.id);
    if (!code) {
      return res.render("error", { 
        message: "Code not found",
        icon: null 
      });
    }

    // Check if user is the author or has admin permissions
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      return res.render("error", { 
        message: "Discord server not found",
        icon: null 
      });
    }

    const member = guild.members.cache.get(req.user.id);
    if (!member) {
      return res.render("joinServer", {
        user: req.user,
        guildInvite: process.env.GUILD_INVITE,
        icon: guild.iconURL({ dynamic: true })
      });
    }

    const isOwner = member.roles.cache.has(process.env.OWNER_ROLE_ID);
    const isAdmin = member.roles.cache.has(process.env.ADMIN_ROLE_ID);
    const isAuthor = code.author === req.user.id;



    if (!isOwner && !isAdmin && !isAuthor) {
      return res.render("error", { 
        message: "You don't have permission to edit this code",
        icon: guild.iconURL({ dynamic: true })
      });
    }

    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    res.render("editCode", {
      user: currentUser,
      code,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error loading edit code page:", error);
    res.render("error", { 
      message: "Error loading edit page",
      icon: null 
    });
  }
});

// Update code route
app.post("/code/:id/edit", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { title, description, code: codeContent, language, category } = req.body;
    
    if (!title || !codeContent) {
      return res.status(400).json({ error: "Title and code are required" });
    }

    const existingCode = await Code.findById(req.params.id);
    if (!existingCode) {
      return res.status(404).json({ error: "Code not found" });
    }

    // Check if user is the author or has admin permissions
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      return res.status(500).json({ error: "Discord server not found" });
    }

    const member = guild.members.cache.get(req.user.id);
    if (!member) {
      return res.status(403).json({ error: "Not in Discord server" });
    }

    const isOwner = member.roles.cache.has(process.env.OWNER_ROLE_ID);
    const isAdmin = member.roles.cache.has(process.env.ADMIN_ROLE_ID);
    const isAuthor = existingCode.author === req.user.id;

    if (!isOwner && !isAdmin && !isAuthor) {
      return res.status(403).json({ error: "You don't have permission to edit this code" });
    }

    // Update the code
    existingCode.title = title;
    existingCode.description = description;
    existingCode.code = codeContent;
    existingCode.language = language || "text";
    existingCode.category = category || "discord-bot";
    existingCode.updatedAt = new Date();

    await existingCode.save();

    // Log to Discord
    const logChannel = client.channels.cache.get(process.env.CODE_LOG_CHANNEL_ID);
    if (logChannel) {
      const codeUrl = `${process.env.DOMAIN || 'http://localhost:3000'}/code/${existingCode._id}`;
      
      const embed = new EmbedBuilder()
        .setTitle("✏️ Code Updated")
        .setDescription(`**${title}** updated by ${req.user.username}`)
        .addFields(
          { name: "Language", value: language || "text", inline: true },
          { name: "Category", value: category || "discord-bot", inline: true },
          { name: "Code Link", value: `[View Code](${codeUrl})`, inline: false }
        )
        .setColor("#00ff00")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    res.json({ success: true, redirect: `/code/${existingCode._id}` });
  } catch (error) {
    console.error("Error updating code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Contributors routes
app.get("/contributors", async (req, res) => {
  try {
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      return res.render("error", { 
        message: "Discord server not found",
        icon: null 
      });
    }

    // Get all contributors
    const contributors = await Contributor.find({ isActive: true }).sort({ joinedAt: -1 });

    // Get current user's member info and admin status
    let currentUser = req.user;
    if (req.user) {
      const member = guild.members.cache.get(req.user.id);
      if (member) {
        currentUser = {
          ...req.user,
          isAdmin: member.roles.cache.has(process.env.ADMIN_ROLE_ID),
          isOwner: member.roles.cache.has(process.env.OWNER_ROLE_ID)
        };
      }
    }

    res.render("contributors", {
      user: currentUser,
      contributors,
      icon: guild.iconURL({ dynamic: true })
    });
  } catch (error) {
    console.error("Error loading contributors:", error);
    res.render("error", { 
      message: "Error loading contributors",
      icon: null 
    });
  }
});

// Add contributor route (Admin only)
app.post("/contributors/add", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Check if user is in the Discord server
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    if (!guild) {
      return res.status(500).json({ error: "Discord server not found" });
    }

    const member = guild.members.cache.get(req.user.id);
    if (!member) {
      return res.status(403).json({ error: "Not in Discord server" });
    }

    // Check if user has admin permissions
    if (!member.roles.cache.has(process.env.OWNER_ROLE_ID) && 
        !member.roles.cache.has(process.env.ADMIN_ROLE_ID)) {
      return res.status(403).json({ error: "Access denied. Admin permissions required." });
    }

    const { discordId, role, githubUsername, contribution } = req.body;

    if (!discordId || !role || !contribution) {
      return res.status(400).json({ error: "Discord ID, role and contribution are required" });
    }

    // Check if contributor already exists
    const existingContributor = await Contributor.findOne({ discordId });
    if (existingContributor) {
      return res.status(400).json({ error: "Contributor already exists" });
    }

    // Get user info from Discord
    const discordMember = guild.members.cache.get(discordId);
    if (!discordMember) {
      return res.status(400).json({ error: "User not found in Discord server" });
    }

    // Create new contributor
    const newContributor = new Contributor({
      discordId,
      username: discordMember.user.username,
      avatar: discordMember.user.avatar,
      discriminator: discordMember.user.discriminator,
      githubUsername: githubUsername || null,
      role,
      contribution,
      joinedAt: discordMember.joinedAt || new Date()
    });

    await newContributor.save();

    // Log to Discord
    const logChannel = client.channels.cache.get(process.env.CODE_LOG_CHANNEL_ID);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle("👥 Yeni Yardımcı Eklendi")
        .setDescription(`**${discordMember.user.username}** proje yardımcısı olarak eklendi`)
        .addFields(
          { name: "Discord ID", value: discordId, inline: true },
          { name: "Rol", value: role, inline: true },
          { name: "Katkı", value: contribution, inline: false },
          { name: "Ekleyen", value: req.user.username, inline: true }
        )
        .setColor("#00ff00")
        .setTimestamp();
      
      logChannel.send({ embeds: [embed] });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error adding contributor:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render("error", { 
    message: "Something broke!",
    icon: null 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render("error", { 
    message: "Page not found",
    icon: null 
  });
});

// Do not call app.listen() on Vercel. Vercel provides the server.

// Discord Bot Login
client.login(process.env.DISCORD_TOKEN);

// Bot ready event
client.once('ready', async () => {
  // console.log(`🤖 AuraNest Bot logged in as ${client.user.tag}`);
  client.user.setActivity('AuraNest Code Share', { type: 'WATCHING' });
  
  // Fetch members for the specified guild
  const guild = client.guilds.cache.get(process.env.GUILD_ID);
  if (guild) {
    try {
      // console.log(`📥 Fetching members for guild: ${guild.name}`);
      await guild.members.fetch();
      // console.log(`✅ Successfully fetched ${guild.members.cache.size} members`);
    } catch (error) {
      console.error('❌ Error fetching guild members:', error);
    }
  } else {
    console.error('❌ Bot is not in the specified Discord server');
    // console.log('🔗 Bot invite link:');
    // console.log(`https://discord.com/api/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot%20applications.commands`);
  }
});

// Export Express app as default for Vercel (@vercel/node)
module.exports = app;