require('dotenv').config();
const mongoose = require('mongoose');

async function clearDatabase() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URL);
    console.log('✅ Connected to MongoDB');

    // Drop the codes collection
    const db = mongoose.connection.db;
    await db.dropCollection('codes');
    console.log('🗑️ Dropped codes collection');

    // Drop the users collection
    await db.dropCollection('users');
    console.log('🗑️ Dropped users collection');

    console.log('✅ Database cleared successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing database:', error);
    process.exit(1);
  }
}

clearDatabase(); 