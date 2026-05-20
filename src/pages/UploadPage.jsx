import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const FACTORIES = [
  { id: 'agra-packaging', name: 'Agra Packaging' },
  { id: 'india-packaging', name: 'India Packaging' },
  { id: 'om-enterprises', name: 'Om Enterprises' }
];

export default function UploadPage() {
  const navigate = useNavigate();
  const [selectedFactory, setSelectedFactory] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setStatus({ type: '', message: '' });
    }
  };

  const handleRemove = () => {
    setFile(null);
    setPreview(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!selectedFactory || !file) return;

    setIsUploading(true);
    setStatus({ type: '', message: '' });

    try {
      const dateStr = new Date().toISOString().split('T')[0];
      const ext = file.name.split('.').pop() || 'jpg';
      const filename = `${selectedFactory}_${dateStr}_${Date.now()}.${ext}`;

      const { error } = await supabase.storage
        .from('factory-hisab')
        .upload(filename, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      setStatus({
        type: 'success',
        message: 'Hisab uploaded! You can close this page.'
      });

      // Reset after success
      setTimeout(() => {
        setSelectedFactory(null);
        handleRemove();
        setStatus({ type: '', message: '' });
      }, 3000);

    } catch (error) {
      console.error('Upload error:', error);
      setStatus({ type: 'error', message: error.message || 'Failed to upload. Please try again.' });
    } finally {
      setIsUploading(false);
    }
  };

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div>
      <header className="brand-header">
        <div
          className="brand-title"
          onClick={() => navigate('/dashboard')}
          style={{ cursor: 'pointer' }}
          title="Owner Dashboard"
        >
          ⚙ Factory Hisab
        </div>
        <div className="brand-subtitle">Daily Expense Upload</div>
      </header>

      <main className="upload-container">
        <div className="date-header">{today}</div>

        <button
          className="action-btn"
          style={{ width: '100%', borderColor: 'var(--accent)', color: 'var(--accent)', marginTop: '8px' }}
          onClick={() => navigate('/dashboard')}
        >
          🔐 Go to Owner Dashboard
        </button>

        {status.message && (
          <div className={`message-box message-${status.type}`}>
            {status.message}
          </div>
        )}

        {!preview ? (
          <>
            <div className="factory-buttons">
              {FACTORIES.map(factory => (
                <button
                  key={factory.id}
                  className={`factory-btn ${selectedFactory === factory.id ? 'active' : ''}`}
                  onClick={() => setSelectedFactory(factory.id)}
                >
                  {factory.name}
                </button>
              ))}
            </div>

            {selectedFactory && (
              <div className="action-buttons">
                <button
                  className="action-btn"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  📷 Take Photo
                </button>
                <button
                  className="action-btn"
                  onClick={() => galleryInputRef.current?.click()}
                >
                  🖼 Gallery
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="preview-container">
            <img src={preview} alt="Preview" className="preview-image" />
            <div className="preview-actions">
              <button
                className="danger-btn"
                onClick={handleRemove}
                disabled={isUploading}
              >
                Remove / Change
              </button>
            </div>
            <button
              className="primary-btn"
              onClick={handleSubmit}
              disabled={isUploading}
            >
              {isUploading ? (
                <><span className="spinner"></span> Uploading...</>
              ) : (
                'Submit Hisab'
              )}
            </button>
          </div>
        )}

        {/* Hidden File Inputs */}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          ref={cameraInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        <input
          type="file"
          accept="image/*"
          ref={galleryInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <footer className="footer">
          <p>Secure · Private · Not saved on your phone</p>
        </footer>
      </main>
    </div>
  );
}
