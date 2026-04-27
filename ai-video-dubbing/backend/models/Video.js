const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  originalFilename: {
    type: String,
    required: true
  },
  uploadedPath: {
    type: String,
    required: true
  },
  outputPath: {
    type: String
  },
  sourceLanguage: {
    type: String,
    default: 'en'
  },
  targetLanguage: {
    type: String,
    default: 'ar'
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  transcript: {
    type: String
  },
  translatedText: {
    type: String
  },
  audioPath: {
    type: String
  },
  error: {
    type: String
  },
  duration: {
    type: Number
  },
  fileSize: {
    type: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  }
});

module.exports = mongoose.model('Video', videoSchema);
