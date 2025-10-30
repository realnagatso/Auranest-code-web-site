const mongoose = require('mongoose');
const config = require('./config');

// MongoDB connection options
const mongoOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  autoIndex: true,
  autoCreate: true
};

// Connect to MongoDB
function connectDB() {
  return new Promise((resolve, reject) => {
    mongoose.connect(config.mongoURL, mongoOptions)
      .then(() => {
        console.log('✅ Connected to MongoDB successfully');
        resolve();
      })
      .catch((error) => {
        console.error('❌ MongoDB connection error:', error);
        reject(error);
      });
  });
}

// Disconnect from MongoDB
function disconnectDB() {
  return mongoose.disconnect()
    .then(() => {
      console.log('✅ Disconnected from MongoDB');
    })
    .catch((error) => {
      console.error('❌ Error disconnecting from MongoDB:', error);
    });
}

// Handle connection events
mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB connection established');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB connection disconnected');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDB();
  process.exit(0);
});

module.exports = {
  connectDB,
  disconnectDB,
  connection: mongoose.connection
}; 