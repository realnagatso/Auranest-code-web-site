const mongoose = require('mongoose');

const codeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  code: {
    type: String,
    required: true,
    maxlength: 10000
  },
  language: {
    type: String,
    default: 'text',
    trim: true,
    enum: ['text', 'javascript', 'typescript', 'python', 'java', 'cpp', 'csharp', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin', 'html', 'css', 'scss', 'sql', 'bash', 'powershell', 'yaml', 'json', 'xml', 'markdown', 'dockerfile', 'shell']
  },
  category: {
    type: String,
    default: 'general',
    trim: true
  },
  author: {
    type: String,
    required: true
  },
  authorName: {
    type: String,
    required: true
  },
  authorAvatar: {
    type: String
  },
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    type: String
  }],
  views: {
    type: Number,
    default: 0
  },
  reports: [{
    reporter: String,
    reporterName: String,
    reason: String,
    reportedAt: {
      type: Date,
      default: Date.now
    }
  }],
  package: {
    type: String,
    enum: ['normal', 'gold', 'diamond', 'premium'],
    default: 'normal'
  },
  tags: [{
    type: String,
    trim: true
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
codeSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Create indexes for better performance
codeSchema.index({ author: 1 });
codeSchema.index({ category: 1 });
codeSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Code', codeSchema); 