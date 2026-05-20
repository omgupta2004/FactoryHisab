import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const FACTORIES = [
  { id: 'agra-packaging', name: 'Agra Packaging' },
  { id: 'india-packaging', name: 'India Packaging' },
  { id: 'om-enterprises', name: 'Om Enterprises' }
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterFactory, setFilterFactory] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.storage
        .from('factory-hisab')
        .list('', { limit: 2000, sortBy: { column: 'created_at', order: 'desc' } });

      if (error) throw error;

      const validFiles = data.filter(file => !file.name.startsWith('.'));

      const parsedPhotos = validFiles.map(file => {
        const parts = file.name.split('_');
        const factoryId = parts[0];
        const date = parts[1];

        const { data: { publicUrl } } = supabase.storage
          .from('factory-hisab')
          .getPublicUrl(file.name);

        return {
          id: file.id,
          name: file.name,
          factoryId,
          date,
          created_at: file.created_at,
          url: publicUrl
        };
      });

      setPhotos(parsedPhotos);
    } catch (error) {
      console.error('Error fetching photos:', error);
      alert('Failed to load photos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchPhotos();
    }
  }, [isAuthenticated]);

  const filteredPhotos = useMemo(() => {
    return photos.filter(photo => {
      const matchFactory = filterFactory === 'all' || photo.factoryId === filterFactory;
      const matchDate = !filterDate || photo.date === filterDate;
      return matchFactory && matchDate;
    });
  }, [photos, filterFactory, filterDate]);

  // Group by date
  const groupedPhotos = useMemo(() => {
    const groups = {};
    filteredPhotos.forEach(photo => {
      if (!groups[photo.date]) {
        groups[photo.date] = [];
      }
      groups[photo.date].push(photo);
    });

    // Sort dates descending
    return Object.keys(groups)
      .sort((a, b) => new Date(b) - new Date(a))
      .map(date => ({
        date,
        formattedDate: new Date(date).toLocaleDateString('en-IN', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        }),
        items: groups[date]
      }));
  }, [filteredPhotos]);

  const factoryCounts = useMemo(() => {
    const counts = { all: photos.length };
    FACTORIES.forEach(f => counts[f.id] = 0);
    photos.forEach(p => {
      if (counts[p.factoryId] !== undefined) {
        counts[p.factoryId]++;
      }
    });
    return counts;
  }, [photos]);

  const handleDelete = async (filename) => {
    if (!window.confirm('Are you sure you want to delete this hisab?')) return;

    try {
      const { error } = await supabase.storage
        .from('factory-hisab')
        .remove([filename]);

      if (error) throw error;

      setPhotos(photos.filter(p => p.name !== filename));
      setSelectedPhoto(null);
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete photo');
    }
  };

  const handlePrint = (url) => {
    const win = window.open('', '_blank');
    win.document.write(`<html><body style="margin:0;display:flex;justify-content:center;align-items:center;height:100vh;background:#000;">
      <img src="${url}" style="max-width:100%;max-height:100vh;height:auto" onload="window.print()">
    </body></html>`);
    win.document.close();
  };

  const getFactoryName = (id) => FACTORIES.find(f => f.id === id)?.name || id;

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput === '1234') {
      setIsAuthenticated(true);
    } else {
      alert('Incorrect PIN');
      setPinInput('');
    }
  };

  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '24px' }}>
        <h2 style={{ marginBottom: '24px', fontFamily: 'Rajdhani', color: 'var(--accent)', fontSize: '28px' }}>🔒 Enter Owner PIN</h2>
        <form onSubmit={handlePinSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '300px' }}>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="****"
            style={{
              padding: '16px',
              fontSize: '24px',
              textAlign: 'center',
              letterSpacing: '12px',
              borderRadius: '12px',
              border: '1px solid var(--border)',
              background: 'var(--surface2)',
              color: 'var(--text)'
            }}
            autoFocus
          />
          <button type="submit" className="primary-btn">Unlock Dashboard</button>
          <button type="button" className="action-btn" onClick={() => navigate('/')}>← Back</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <header className="brand-header">
        <div
          className="brand-title"
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
          title="Back to Upload Page"
        >
          ⚙ Factory Hisab Dashboard
        </div>
        <div className="brand-subtitle">Owner's View</div>
      </header>

      <main className="dashboard-container">
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-value">{factoryCounts.all}</div>
            <div className="stat-label">Total Uploads</div>
          </div>
          {FACTORIES.map(f => (
            <div className="stat-card" key={f.id}>
              <div className="stat-value">{factoryCounts[f.id]}</div>
              <div className="stat-label">{f.name}</div>
            </div>
          ))}
        </div>

        <div className="controls-bar">
          <div className="tabs">
            <button
              className={`tab ${filterFactory === 'all' ? 'active' : ''}`}
              onClick={() => setFilterFactory('all')}
            >
              All ({factoryCounts.all})
            </button>
            {FACTORIES.map(f => (
              <button
                key={f.id}
                className={`tab ${filterFactory === f.id ? 'active' : ''}`}
                onClick={() => setFilterFactory(f.id)}
              >
                {f.name} ({factoryCounts[f.id]})
              </button>
            ))}
          </div>

          <div className="filters">
            <input
              type="date"
              className="date-input"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
            {filterDate && (
              <button className="btn-secondary" onClick={() => setFilterDate('')}>Clear</button>
            )}
            <button className="btn-secondary" onClick={fetchPhotos}>
              {loading ? '↻...' : '↻ Refresh'}
            </button>
          </div>
        </div>

        <div>
          <p style={{ marginBottom: '16px', color: 'var(--muted)' }}>
            Showing {filteredPhotos.length} photos
          </p>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div className="spinner"></div> Loading...
            </div>
          ) : groupedPhotos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>
              No hisab found for this filter.
            </div>
          ) : (
            groupedPhotos.map(group => (
              <div key={group.date} className="date-group">
                <h2 className="date-group-title">{group.formattedDate}</h2>
                <div className="photo-grid">
                  {group.items.map(photo => (
                    <div
                      key={photo.id}
                      className="photo-card"
                      onClick={() => setSelectedPhoto(photo)}
                    >
                      <img
                        src={photo.url}
                        alt="Hisab"
                        className="photo-thumb"
                        loading="lazy"
                      />
                      <div className="photo-meta">
                        <span className={`factory-badge ${photo.factoryId}`}>
                          {getFactoryName(photo.factoryId)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Modal */}
      {selectedPhoto && (
        <div className="modal-overlay" onClick={() => setSelectedPhoto(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {getFactoryName(selectedPhoto.factoryId)} - {selectedPhoto.date}
              </div>
              <button className="modal-close" onClick={() => setSelectedPhoto(null)}>×</button>
            </div>

            <div className="modal-body">
              <img src={selectedPhoto.url} alt="Full Hisab" className="modal-image" />
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => handlePrint(selectedPhoto.url)}
              >
                🖨 Print
              </button>
              <a
                href={selectedPhoto.url}
                download={selectedPhoto.name}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                ⬇ Download
              </a>
              <button
                className="danger-btn"
                onClick={() => handleDelete(selectedPhoto.name)}
              >
                🗑 Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
