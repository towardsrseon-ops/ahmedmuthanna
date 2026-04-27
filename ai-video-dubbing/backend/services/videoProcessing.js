const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

class VideoProcessingService {
  constructor() {
    this.outputDir = process.env.OUTPUT_DIR || './output';
  }

  async getVideoDuration(videoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata.format.duration);
      });
    });
  }

  async extractAudio(videoPath, audioPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .outputOptions('-vn') // No video
        .outputOptions('-acodec pcm_s16le') // Audio codec
        .outputOptions('-ar 16000') // Sample rate
        .outputOptions('-ac 1') // Mono
        .save(audioPath)
        .on('end', () => resolve(audioPath))
        .on('error', (err) => reject(err));
    });
  }

  async muteVideo(videoPath, mutedVideoPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .outputOptions('-an') // No audio
        .outputOptions('-c:v copy') // Copy video codec
        .save(mutedVideoPath)
        .on('end', () => resolve(mutedVideoPath))
        .on('error', (err) => reject(err));
    });
  }

  async mergeAudioWithVideo(videoPath, audioPath, outputPath, progressCallback) {
    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(videoPath)
        .input(audioPath)
        .outputOptions('-c:v copy') // Copy video codec
        .outputOptions('-c:a aac') // Audio codec AAC
        .outputOptions('-map 0:v:0') // Take video from first input
        .outputOptions('-map 1:a:0') // Take audio from second input
        .outputOptions('-shortest') // End when shortest stream ends
        .on('progress', (progress) => {
          if (progressCallback) {
            progressCallback(progress.percent || 0);
          }
        })
        .on('end', () => resolve(outputPath))
        .on('error', (err) => reject(err))
        .save(outputPath);
    });
  }

  async dubVideo(videoPath, audioPath, outputPath, progressCallback) {
    try {
      const mutedVideoPath = path.join(
        path.dirname(videoPath),
        `muted_${Date.now()}.mp4`
      );

      // Step 1: Mute original video
      await this.muteVideo(videoPath, mutedVideoPath);

      // Step 2: Merge new audio with muted video
      await this.mergeAudioWithVideo(
        mutedVideoPath,
        audioPath,
        outputPath,
        progressCallback
      );

      // Clean up muted video
      if (fs.existsSync(mutedVideoPath)) {
        fs.unlinkSync(mutedVideoPath);
      }

      return outputPath;
    } catch (error) {
      console.error('Video dubbing error:', error);
      throw error;
    }
  }

  async adjustAudioSpeed(audioPath, output_path, targetDuration, currentDuration) {
    return new Promise((resolve, reject) => {
      const speedFactor = currentDuration / targetDuration;
      
      // Clamp speed factor to reasonable values (0.5x to 2x)
      const clampedSpeed = Math.max(0.5, Math.min(2.0, speedFactor));
      
      ffmpeg(audioPath)
        .audioFilters(`atempo=${clampedSpeed}`)
        .save(output_path)
        .on('end', () => resolve(output_path))
        .on('error', (err) => reject(err));
    });
  }

  async processDubbing(videoPath, audioPath, outputPath, progressCallback) {
    try {
      // Get video duration
      const videoDuration = await this.getVideoDuration(videoPath);
      
      // Get audio duration
      const audioDuration = await this.getVideoDuration(audioPath);
      
      // If audio is significantly different from video, adjust speed
      if (Math.abs(videoDuration - audioDuration) > 2) {
        const adjustedAudioPath = path.join(
          path.dirname(audioPath),
          `adjusted_${Date.now()}.mp3`
        );
        
        await this.adjustAudioSpeed(audioPath, adjustedAudioPath, videoDuration, audioDuration);
        
        // Use adjusted audio for dubbing
        await this.dubVideo(videoPath, adjustedAudioPath, outputPath, progressCallback);
        
        // Clean up adjusted audio
        if (fs.existsSync(adjustedAudioPath)) {
          fs.unlinkSync(adjustedAudioPath);
        }
      } else {
        // Direct dubbing without speed adjustment
        await this.dubVideo(videoPath, audioPath, outputPath, progressCallback);
      }
      
      return outputPath;
    } catch (error) {
      console.error('Dubbing processing error:', error);
      throw error;
    }
  }
}

module.exports = new VideoProcessingService();
