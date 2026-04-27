import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { videoAPI } from '../api';
import Header from './Header';
import VideoCard from './VideoCard';
import './Dashboard.css';

const Dashboard = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [sourceLanguage, setSourceLanguage] = useState('en');
  const [targetLanguage, setTargetLanguage] = useState('ar');
  const [dragActive, setDragActive] = useState(false);
  
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadVideos();
    const interval = setInterval(loadVideos, 5000); // Poll for updates
    return () => clearInterval(interval);
  }, []);

  const loadVideos = async () => {
    try {
      const response = await videoAPI.getList();
      setVideos(response.videos);
    } catch (error) {
      console.error('Error loading videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    if (!file.type.startsWith('video/')) {
      alert('Please upload a video file');
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('video', selectedFile);
      
      await videoAPI.upload(formData, sourceLanguage, targetLanguage);
      
      setSelectedFile(null);
      await loadVideos();
    } catch (error) {
      alert('Upload failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this video?')) return;
    
    try {
      await videoAPI.delete(id);
      await loadVideos();
    } catch (error) {
      alert('Delete failed: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="dashboard">
      <Header user={user} onLogout={logout} />
      
      <div className="container">
        {/* Upload Section */}
        <div className="card upload-section">
          <h2 style={{ marginBottom: '1.5rem' }}>Upload Video for Dubbing</h2>
          
          <div
            className={`upload-area ${dragActive ? 'drag-active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <div className="upload-icon">📹</div>
            <p className="upload-text">
              Drag & drop your video here, or click to select
            </p>
            <p className="upload-subtext">
              Supports MP4, MOV, AVI, MKV, WebM (Max 500MB)
            </p>
            <input
              type="file"
              id="video-upload"
              accept="video/*"
              onChange={handleChange}
              style={{ display: 'none' }}
            />
            <label htmlFor="video-upload" className="btn btn-secondary" style={{ marginTop: '1rem', display: 'inline-block' }}>
              Choose File
            </label>
          </div>

          {selectedFile && (
            <div className="selected-file" style={{ marginTop: '1.5rem', padding: '1rem', background: '#f0f0f0', borderRadius: '8px' }}>
              <p><strong>Selected:</strong> {selectedFile.name}</p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Source Language</label>
                  <select
                    className="form-select"
                    value={sourceLanguage}
                    onChange={(e) => setSourceLanguage(e.target.value)}
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="it">Italian</option>
                    <option value="pt">Portuguese</option>
                    <option value="ru">Russian</option>
                    <option value="zh">Chinese</option>
                    <option value="ja">Japanese</option>
                    <option value="ko">Korean</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Target Language</label>
                  <select
                    className="form-select"
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                  >
                    <option value="ar">Arabic</option>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                  </select>
                </div>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={uploading}
                style={{ marginTop: '1rem', width: '100%' }}
              >
                {uploading ? <span className="spinner"></span> : 'Start Dubbing Process'}
              </button>
            </div>
          )}
        </div>

        {/* Videos List */}
        <div style={{ marginTop: '2rem' }}>
          <h2>Your Videos</h2>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <span className="spinner" style={{ width: '40px', height: '40px' }}></span>
            </div>
          ) : videos.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <p style={{ fontSize: '1.25rem', color: '#888' }}>No videos yet. Upload your first video to get started!</p>
            </div>
          ) : (
            <div className="video-grid">
              {videos.map((video) => (
                <VideoCard key={video.id} video={video} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
