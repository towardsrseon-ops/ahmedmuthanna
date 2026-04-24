import { useState, useRef } from 'react';
import { Upload, Video, Image, FileText, Play, Download } from 'lucide-react';

interface MergeResult {
  success: boolean;
  message: string;
  videoUrl?: string;
}

export default function AIMediaMerger() {
  const [image, setImage] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<MergeResult | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideo(file);
      const url = URL.createObjectURL(file);
      setPreviewVideo(url);
    }
  };

  const mergeMedia = async () => {
    if (!image || !video || !prompt) {
      setResult({
        success: false,
        message: 'الرجاء رفع صورة وفيديو وكتابة النص المطلوب'
      });
      return;
    }

    setIsProcessing(true);
    setResult(null);

    try {
      // إنشاء Canvas للدمج
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Canvas غير متوفر');

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Context غير متوفر');

      // تحميل الصورة والفيديو
      const img = await loadImage(image);
      const videoElement = await loadVideo(video);

      // إعداد أبعاد الكانفاس
      canvas.width = videoElement.videoWidth || 1920;
      canvas.height = videoElement.videoHeight || 1080;

      // إنشاء stream من الكانفاس
      const stream = canvas.captureStream(30);
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setResult({
          success: true,
          message: 'تم دمج الوسائط بنجاح!',
          videoUrl: url
        });
        setIsProcessing(false);
      };

      mediaRecorder.start();

      // رسم الفيديو مع الصورة والنص
      const duration = Math.min(videoElement.duration * 1000, 10000); // 10 ثواني كحد أقصى
      const startTime = Date.now();

      const draw = () => {
        const elapsed = Date.now() - startTime;
        
        // مسح الكانفاس
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // رسم إطار الفيديو الحالي
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

        // رسم الصورة كـ overlay (نصف شفافة)
        ctx.globalAlpha = 0.3;
        const imgSize = Math.min(canvas.width, canvas.height) * 0.3;
        ctx.drawImage(img, canvas.width - imgSize - 20, 20, imgSize, imgSize);
        ctx.globalAlpha = 1.0;

        // رسم النص (Prompt)
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 10;
        
        // تقسيم النص إلى أسطر
        const words = prompt.split(' ');
        const lines: string[] = [];
        let currentLine = '';
        
        words.forEach(word => {
          const testLine = currentLine + word + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > canvas.width - 100 && currentLine !== '') {
            lines.push(currentLine);
            currentLine = word + ' ';
          } else {
            currentLine = testLine;
          }
        });
        lines.push(currentLine);

        // رسم الأسطر في أسفل الفيديو
        const lineHeight = 60;
        const startY = canvas.height - (lines.length * lineHeight) - 20;
        
        lines.forEach((line, index) => {
          ctx.fillText(line.trim(), canvas.width / 2, startY + (index * lineHeight));
        });

        if (elapsed < duration) {
          requestAnimationFrame(draw);
        } else {
          mediaRecorder.stop();
        }
      };

      draw();

    } catch (error) {
      console.error('Error merging media:', error);
      setResult({
        success: false,
        message: 'حدث خطأ أثناء الدمج: ' + (error as Error).message
      });
      setIsProcessing(false);
    }
  };

  const loadImage = (file: File): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const loadVideo = (file: File): Promise<HTMLVideoElement> => {
    return new Promise((resolve, reject) => {
      const videoEl = document.createElement('video');
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.onloadeddata = () => resolve(videoEl);
      videoEl.onerror = reject;
      videoEl.src = URL.createObjectURL(file);
    });
  };

  const downloadResult = () => {
    if (result?.videoUrl) {
      const a = document.createElement('a');
      a.href = result.videoUrl;
      a.download = 'merged-video.webm';
      a.click();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-5xl font-bold text-white text-center mb-8">
          🎬 AI Media Merger
        </h1>
        <p className="text-xl text-white/80 text-center mb-12">
          ارفع صورة وفيديو، واكتب النص ليتم دمجهما معاً
        </p>

        <div className="grid md:grid-cols-3 gap-8 mb-8">
          {/* صورة */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-4">
              <Image className="w-8 h-8 text-blue-400" />
              <h2 className="text-2xl font-bold text-white">الصورة</h2>
            </div>
            
            <label className="block">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="border-2 border-dashed border-white/30 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition-colors">
                {previewImage ? (
                  <img src={previewImage} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-white/50 mx-auto mb-4" />
                    <p className="text-white/70">اضغط لرفع صورة</p>
                  </>
                )}
              </div>
            </label>
          </div>

          {/* فيديو */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-4">
              <Video className="w-8 h-8 text-green-400" />
              <h2 className="text-2xl font-bold text-white">الفيديو</h2>
            </div>
            
            <label className="block">
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                className="hidden"
              />
              <div className="border-2 border-dashed border-white/30 rounded-xl p-8 text-center cursor-pointer hover:border-green-400 transition-colors">
                {previewVideo ? (
                  <video src={previewVideo} className="max-h-48 mx-auto rounded-lg" controls />
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-white/50 mx-auto mb-4" />
                    <p className="text-white/70">اضغط لرفع فيديو</p>
                  </>
                )}
              </div>
            </label>
          </div>

          {/* النص */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center gap-3 mb-4">
              <FileText className="w-8 h-8 text-yellow-400" />
              <h2 className="text-2xl font-bold text-white">النص (Prompt)</h2>
            </div>
            
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="اكتب النص الذي تريد ظهوره في الفيديو..."
              className="w-full h-48 bg-white/5 border border-white/20 rounded-xl p-4 text-white placeholder-white/50 focus:outline-none focus:border-yellow-400 resize-none"
            />
          </div>
        </div>

        {/* زر الدمج */}
        <div className="text-center mb-8">
          <button
            onClick={mergeMedia}
            disabled={isProcessing || !image || !video || !prompt}
            className={`px-12 py-4 rounded-full text-xl font-bold flex items-center gap-3 mx-auto transition-all ${
              isProcessing || !image || !video || !prompt
                ? 'bg-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 transform hover:scale-105'
            } text-white`}
          >
            {isProcessing ? (
              <>
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                جاري المعالجة...
              </>
            ) : (
              <>
                <Play className="w-6 h-6" />
                دمج الوسائط
              </>
            )}
          </button>
        </div>

        {/* النتيجة */}
        {result && (
          <div className={`rounded-2xl p-8 ${result.success ? 'bg-green-500/20 border-green-500' : 'bg-red-500/20 border-red-500'} border-2`}>
            <div className="text-center">
              <h3 className={`text-2xl font-bold mb-4 ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                {result.message}
              </h3>
              
              {result.success && result.videoUrl && (
                <div className="space-y-4">
                  <video 
                    src={result.videoUrl} 
                    controls 
                    className="max-w-2xl mx-auto rounded-xl shadow-2xl"
                  />
                  <button
                    onClick={downloadResult}
                    className="px-8 py-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full text-white font-bold flex items-center gap-2 mx-auto hover:from-green-600 hover:to-blue-600 transition-all"
                  >
                    <Download className="w-5 h-5" />
                    تحميل الفيديو
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Canvas مخفي للمعالجة */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}
