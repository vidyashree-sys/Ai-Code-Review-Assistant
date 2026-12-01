const mongoose = require('mongoose');

const ChallengeProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  challengeId: {
    type: String,
    required: true,
    trim: true
  },
  challengeTitle: {
    type: String,
    required: true,
    trim: true
  },
  lastCode: {
    type: String,
    default: ''
  },
  lastLanguage: {
    type: String,
    default: ''
  },
  lastScore: {
    type: Number,
    default: 0
  },
  bestScore: {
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
  completedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

ChallengeProgressSchema.index({ userId: 1, challengeId: 1 }, { unique: true });

module.exports = mongoose.model('ChallengeProgress', ChallengeProgressSchema);
