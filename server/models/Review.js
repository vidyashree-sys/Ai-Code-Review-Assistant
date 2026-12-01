const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  challengeId: {
    type: String,
    trim: true
  },
  challengeTitle: {
    type: String,
    trim: true
  },
  language: {
    type: String,
    required: true
  },
  code: {
    type: String,
    required: true
  },
  review: {
    type: String,
    required: true
  },

  // ADDED THIS LINE BELOW
  efficiencyScore: {
    type: Number,
    default: 0
  },
  passedTests: {
    type: Number,
    default: 0
  },
  totalTests: {
    type: Number,
    default: 0
  },
  testResults: {
    type: [mongoose.Schema.Types.Mixed],
    default: []
  },
  solved: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Review', ReviewSchema);