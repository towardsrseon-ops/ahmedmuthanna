const speech = require('@google-cloud/speech');
const fs = require('fs');
const path = require('path');

class SpeechToTextService {
  constructor() {
    // Initialize Google Cloud Speech client
    // Make sure GOOGLE_APPLICATION_CREDENTIALS is set in .env
    this.client = new speech.SpeechClient();
  }

  async extractAudioFromVideo(videoPath, audioPath) {
    return new Promise((resolve, reject) => {
      const ffmpeg = require('fluent-ffmpeg');
      ffmpeg(videoPath)
        .outputOptions('-vn') // No video
        .outputOptions('-acodec pcm_s16le') // Audio codec
        .outputOptions('-ar 16000') // Sample rate 16kHz
        .outputOptions('-ac 1') // Mono channel
        .save(audioPath)
        .on('end', () => resolve(audioPath))
        .on('error', (err) => reject(err));
    });
  }

  async transcribe(audioPath, languageCode = 'en-US') {
    try {
      // Read the audio file
      const audioBytes = fs.readFileSync(audioPath).toString('base64');

      // Configure request
      const request = {
        audio: {
          content: audioBytes,
        },
        config: {
          encoding: 'LINEAR16',
          sampleRateHertz: 16000,
          languageCode: languageCode,
          enableAutomaticPunctuation: true,
        },
      };

      // Perform speech-to-text
      const [response] = await this.client.recognize(request);
      const transcription = response.results
        .map(result => result.alternatives[0].transcript)
        .join('\n');

      return transcription;
    } catch (error) {
      console.error('Speech-to-Text error:', error);
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  async processVideo(videoPath, languageCode = 'en-US') {
    const audioPath = path.join(
      path.dirname(videoPath),
      `audio_${Date.now()}.wav`
    );

    try {
      // Extract audio from video
      await this.extractAudioFromVideo(videoPath, audioPath);
      
      // Transcribe audio to text
      const transcript = await this.transcribe(audioPath, languageCode);
      
      return {
        transcript,
        audioPath
      };
    } catch (error) {
      // Clean up audio file if transcription fails
      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
      throw error;
    }
  }
}

module.exports = new SpeechToTextService();
