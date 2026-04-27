const { v2: translate } = require('@google-cloud/translate');

class TranslationService {
  constructor() {
    // Initialize Google Cloud Translate client
    this.translate = new translate.Translate();
  }

  async translate(text, targetLanguage = 'ar') {
    try {
      if (!text || text.trim() === '') {
        throw new Error('No text to translate');
      }

      const [translation] = await this.translate.translate(text, targetLanguage);
      
      return translation;
    } catch (error) {
      console.error('Translation error:', error);
      throw new Error(`Translation failed: ${error.message}`);
    }
  }

  async translateWithSegments(text, targetLanguage = 'ar') {
    try {
      // Split text into segments for better translation quality
      const segments = text.split('\n').filter(s => s.trim() !== '');
      
      const translatedSegments = [];
      for (const segment of segments) {
        const translated = await this.translate(segment, targetLanguage);
        translatedSegments.push(translated);
      }
      
      return translatedSegments.join('\n');
    } catch (error) {
      console.error('Segmented translation error:', error);
      // Fallback to simple translation
      return await this.translate(text, targetLanguage);
    }
  }
}

module.exports = new TranslationService();
