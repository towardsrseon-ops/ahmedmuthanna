const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const Video = require('../models/Video');

// Import services
const speechToTextService = require('../services/speechToText');
const translationService = require('../services/translation');
const textToSpeechService = require('../services/textToSpeech');
const videoProcessingService = require('../services/videoProcessing');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|mkv|webm|flv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed (mp4, mov, avi, mkv, webm, flv)'));
    }
  }
});

// @route   POST /api/video/upload
// @desc    Upload a video for dubbing
router.post('/upload', auth, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No video file uploaded' });
    }

    const { sourceLanguage = 'en', targetLanguage = 'ar' } = req.body;

    // Create video record
    const video = new Video({
      userId: req.userId,
      originalFilename: req.file.originalname,
      uploadedPath: req.file.path,
      sourceLanguage,
      targetLanguage,
      status: 'pending',
      fileSize: req.file.size
    });

    await video.save();

    // Start processing in background
    processVideoDubbing(video._id, sourceLanguage, targetLanguage);

    res.json({
      message: 'Video uploaded successfully',
      video: {
        id: video._id,
        originalFilename: video.originalFilename,
        status: video.status,
        progress: video.progress,
        createdAt: video.createdAt
      }
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ 
      message: 'Error uploading video',
      error: err.message 
    });
  }
});

// Background processing function
async function processVideoDubbing(videoId, sourceLanguage, targetLanguage) {
  try {
    const video = await Video.findById(videoId);
    if (!video) return;

    // Update status to processing
    video.status = 'processing';
    video.progress = 5;
    await video.save();

    const outputDir = process.env.OUTPUT_DIR || './output';
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Step 1: Extract audio and transcribe (20%)
    video.progress = 10;
    await video.save();

    const { transcript, audioPath } = await speechToTextService.processVideo(
      video.uploadedPath,
      `${sourceLanguage}-${sourceLanguage.toUpperCase()}`
    );

    video.transcript = transcript;
    video.progress = 30;
    await video.save();

    // Step 2: Translate text (50%)
    video.progress = 40;
    await video.save();

    const translatedText = await translationService.translateWithSegments(
      transcript,
      targetLanguage
    );

    video.translatedText = translatedText;
    video.progress = 50;
    await video.save();

    // Step 3: Generate speech from translated text (70%)
    video.progress = 60;
    await video.save();

    const ttsOutputPath = path.join(outputDir, `tts_${video._id}.mp3`);
    await textToSpeechService.generateSpeech(
      translatedText,
      ttsOutputPath,
      targetLanguage
    );

    video.audioPath = ttsOutputPath;
    video.progress = 70;
    await video.save();

    // Step 4: Merge audio with video (90%)
    video.progress = 80;
    await video.save();

    const finalOutputPath = path.join(outputDir, `dubbed_${video._id}.mp4`);
    await videoProcessingService.processDubbing(
      video.uploadedPath,
      ttsOutputPath,
      finalOutputPath,
      (percent) => {
        video.progress = Math.min(90, 80 + (percent / 100) * 10);
        video.save();
      }
    );

    // Complete
    video.outputPath = finalOutputPath;
    video.status = 'completed';
    video.progress = 100;
    video.completedAt = new Date();
    await video.save();

    // Clean up temporary files
    if (fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath);
    }

  } catch (error) {
    console.error('Processing error:', error);
    const video = await Video.findById(videoId);
    if (video) {
      video.status = 'failed';
      video.error = error.message;
      await video.save();
    }
  }
}

// @route   GET /api/video/:id
// @desc    Get video processing status
router.get('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findOne({ 
      _id: req.params.id,
      userId: req.userId 
    });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json({
      video: {
        id: video._id,
        originalFilename: video.originalFilename,
        status: video.status,
        progress: video.progress,
        sourceLanguage: video.sourceLanguage,
        targetLanguage: video.targetLanguage,
        transcript: video.transcript,
        translatedText: video.translatedText,
        createdAt: video.createdAt,
        completedAt: video.completedAt,
        error: video.error,
        downloadUrl: video.status === 'completed' ? `/output/${path.basename(video.outputPath)}` : null
      }
    });
  } catch (err) {
    console.error('Get video error:', err);
    res.status(500).json({ message: 'Error fetching video status' });
  }
});

// @route   GET /api/video/list
// @desc    Get all videos for current user
router.get('/list', auth, async (req, res) => {
  try {
    const videos = await Video.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select('-transcript -translatedText');

    res.json({
      videos: videos.map(video => ({
        id: video._id,
        originalFilename: video.originalFilename,
        status: video.status,
        progress: video.progress,
        sourceLanguage: video.sourceLanguage,
        targetLanguage: video.targetLanguage,
        createdAt: video.createdAt,
        completedAt: video.completedAt,
        downloadUrl: video.status === 'completed' ? `/output/${path.basename(video.outputPath)}` : null
      }))
    });
  } catch (err) {
    console.error('List videos error:', err);
    res.status(500).json({ message: 'Error fetching videos' });
  }
});

// @route   DELETE /api/video/:id
// @desc    Delete a video
router.delete('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findOne({ 
      _id: req.params.id,
      userId: req.userId 
    });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Delete files
    if (fs.existsSync(video.uploadedPath)) {
      fs.unlinkSync(video.uploadedPath);
    }
    if (video.outputPath && fs.existsSync(video.outputPath)) {
      fs.unlinkSync(video.outputPath);
    }
    if (video.audioPath && fs.existsSync(video.audioPath)) {
      fs.unlinkSync(video.audioPath);
    }

    // Delete database record
    await Video.deleteOne({ _id: video._id });

    res.json({ message: 'Video deleted successfully' });
  } catch (err) {
    console.error('Delete video error:', err);
    res.status(500).json({ message: 'Error deleting video' });
  }
});

module.exports = router;
