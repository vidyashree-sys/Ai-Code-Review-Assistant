const mongoose = require('mongoose');

const ChallengeSubmissionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  challengeId: {
    type: String,
    required: true,
  },
  language: {
    type: String,
    required: true,
  },
  passedTests: {
    type: Number,
    required: true,
  },
  totalTests: {
    type: Number,
    required: true,
  },
  score: {
    type: Number,
    required: true,
  },
  solved: {
    type: Boolean,
    required: true,
  },
}, { timestamps: true });

ChallengeSubmissionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ChallengeSubmission', ChallengeSubmissionSchema);
