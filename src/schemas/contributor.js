const mongoose = require('mongoose');

const contributorSchema = new mongoose.Schema({
  discordId: {
    type: String,
    required: true,
    unique: true
  },
  username: {
    type: String,
    required: true
  },
  avatar: {
    type: String
  },
  discriminator: {
    type: String
  },
  githubUsername: {
    type: String,
    trim: true
  },
  githubUrl: {
    type: String,
    trim: true
  },
  contribution: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  role: {
    type: String,
    enum: ['Developer', 'Designer', 'Tester', 'Documentation', 'Bug Fixer', 'Feature Contributor', 'Other'],
    default: 'Other'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  lastContribution: {
    type: Date,
    default: Date.now
  }
});

// Create indexes
contributorSchema.index({ role: 1 });
contributorSchema.index({ isActive: 1 });

module.exports = mongoose.model('Contributor', contributorSchema); 