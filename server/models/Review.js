const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  // Link this review to a specific user
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    default: "Untitled Review"
  },
  language: {
    type: String,
    required: true, // e.g., 'javascript', 'python', 'cpp'
    default: 'javascript'
  },
  codeSnippet: {
    type: String,
    required: true
  },
  // This object stores everything we get back from Gemini/OpenAI
  analysis: {
    healthScore: { 
        type: Number, 
        default: 0 
    },
    summary: String,
    bugs: [String], // Array of strings for list of bugs
    improvements: [String],
    suggestedCode: String // The 'fixed' version of the code
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  }
}, { timestamps: true }); // Automatically adds createdAt and updatedAt

module.exports = mongoose.model('Review', ReviewSchema);