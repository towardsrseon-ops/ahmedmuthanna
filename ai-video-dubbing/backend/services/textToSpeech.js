const axios = require('axios');
const fs = require('fs');
const path = require('path');

class TextToSpeechService {
  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY;
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
    this.baseUrl = 'https://api.elevenlabs.io/v1';
  }

  async generateSpeech(text, output_path, language = 'ar') {
    try {
      if (!text || text.trim() === '') {
        throw new Error('No text to convert to speech');
      }

      // ElevenLabs API endpoint for text-to-speech
      const url = `${this.baseUrl}/text-to-speech/${this.voiceId}`;
      
      // Prepare request body
      const requestBody = {
        text: text,
        model_id: "eleven_multilingual_v2", // Supports Arabic and multiple languages
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true
        }
      };

      // Make API request
      const response = await axios.post(url, JSON.stringify(requestBody), {
        headers: {
          'xi-api-key': this.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg'
        },
        responseType: 'arraybuffer'
      });

      // Save audio file
      fs.writeFileSync(output_path, response.data);
      
      return output_path;
    } catch (error) {
      console.error('Text-to-Speech error:', error.response?.data || error.message);
      throw new Error(`TTS failed: ${error.response?.data?.detail?.message || error.message}`);
    }
  }

  async generateSpeechWithTiming(text, output_path, language = 'ar') {
    try {
      // For more advanced timing control, we can split text into sentences
      // and generate speech for each sentence separately
      
      const sentences = text.match(/[^\.!\?]+[\.!\?]+/g) || [text];
      const tempFiles = [];
      
      for (let i = 0; i < sentences.length; i++) {
        const tempPath = path.join(
          path.dirname(output_path),
          `temp_sentence_${i}.mp3`
        );
        
        await this.generateSpeech(sentences[i], tempPath, language);
        tempFiles.push(tempPath);
      }
      
      // Merge all audio files using ffmpeg
      return new Promise((resolve, reject) => {
        const ffmpeg = require('fluent-ffmpeg');
        const fileList = tempFiles.map(f => `file '${f}'`).join('\n');
        const listFilePath = path.join(
          path.dirname(output_path),
          `filelist_${Date.now()}.txt`
        );
        
        fs.writeFileSync(listFilePath, fileList);
        
        ffmpeg()
          .input(listFilePath)
          .inputOptions('-f concat')
          .inputOptions('-safe 0')
          .outputOptions('-c copy')
          .save(output_path)
          .on('end', () => {
            // Clean up temp files
            tempFiles.forEach(f => {
              if (fs.existsSync(f)) fs.unlinkSync(f);
            });
            fs.unlinkSync(listFilePath);
            resolve(output_path);
          })
          .on('error', (err) => reject(err));
      });
    } catch (error) {
      console.error('Advanced TTS error:', error);
      // Fallback to simple generation
      return await this.generateSpeech(text, output_path, language);
    }
  }
}

module.exports = new TextToSpeechService();
