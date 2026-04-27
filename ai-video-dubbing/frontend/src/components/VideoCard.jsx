import { useState } from 'react';
import './VideoCard.css';

const VideoCard = ({ video, onDelete }) => {
  const [showPlayer, setShowPlayer] = useState(false);

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { text: 'Pending', class: 'status-pending' },
      processing: { text: 'Processing', class: 'status-processing' },
      completed: { text: 'Completed', class: 'status-completed' },
      failed: { text: 'Failed', class: 'status-failed' }
    };
    return statusMap[status] || { text: status, class: '' };
  };

  const statusInfo = getStatusBadge(video.status);

  return (
    <div className="video-card">
      <div className="video-thumbnail">
        {video.status === 'completed' ? (
          showPlayer && video.downloadUrl ? (
            <video controls src={video.downloadUrl} />
          ) : (
            <span>🎬</span>
          )
        ) : (
          <span>⏳</span>
        )}
      </div>

      <div className="video-info">
        <h3 className="video-title" title={video.originalFilename}>
          {video.originalFilename}
        </h3>

        <div className="video-meta">
          <span>{video.sourceLanguage?.toUpperCase()} → {video.targetLanguage?.toUpperCase()}</span>
          <span className={`status-badge ${statusInfo.class}`}>
            {statusInfo.text}
          </span>
        </div>

        {video.status === 'processing' && (
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${video.progress}%` }}
              />
            </div>
            <p className="progress-text">{video.progress}% Complete</p>
          </div>
        )}

        {video.status === 'failed' && video.error && (
          <div className="alert alert-error" style={{ fontSize: '0.85rem', padding: '0.5rem' }}>
            {video.error}
          </div>
        )}

        <div className="video-actions">
          {video.status === 'completed' && (
            <>
              <button 
                className="btn btn-primary"
                onClick={() => setShowPlayer(!showPlayer)}
              >
                {showPlayer ? 'Hide Preview' : 'Preview'}
              </button>
              <a 
                href={video.downloadUrl} 
                download 
                className="btn btn-secondary"
                style={{ textDecoration: 'none', textAlign: 'center' }}
              >
                Download
              </a>
            </>
          )}
          
          <button 
            className="btn btn-danger"
            onClick={() => onDelete(video.id)}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
