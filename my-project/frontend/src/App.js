import React, { useState } from 'react';

const CLASS_LABELS = {
  glioma:      { label: 'Glioma',      color: '#e74c3c' },
  meningioma:  { label: 'Méningiome',  color: '#e67e22' },
  no_tumor:    { label: 'Pas de tumeur', color: '#27ae60' },
  pituitary:   { label: 'Tumeur pituitaire', color: '#8e44ad' },
};

export default function App() {
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError]     = useState(null);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    setLoading(true);

    const form = new FormData();
    form.append('file', file);

    try {
      const BACKEND_URL = 'http://localhost:8000';
      const res = await fetch(`${BACKEND_URL}/predict`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setResult(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const top = result
    ? CLASS_LABELS[result.prediction]
    : null;

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>🧠 Brain Tumor Detection</h1>
        <p style={styles.subtitle}>Upload an MRI scan to get a prediction</p>

        <label style={styles.uploadBtn}>
          Choose MRI Image
          <input type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
        </label>

        {preview && (
          <img src={preview} alt="MRI preview" style={styles.preview} />
        )}

        {loading && <p style={styles.loading}>⏳ Analyzing...</p>}

        {error && <p style={styles.error}>❌ {error}</p>}

        {result && top && (
          <div style={styles.resultBox}>
            <div style={{ ...styles.badge, background: top.color }}>
              {top.label}
            </div>
            <p style={styles.confidence}>
              Confidence: <strong>{(result.confidence * 100).toFixed(1)}%</strong>
            </p>

            <div style={styles.barContainer}>
              {Object.entries(result.probabilities).map(([cls, prob]) => (
                <div key={cls} style={styles.barRow}>
                  <span style={styles.barLabel}>{CLASS_LABELS[cls].label}</span>
                  <div style={styles.barTrack}>
                    <div style={{
                      ...styles.barFill,
                      width: `${(prob * 100).toFixed(1)}%`,
                      background: CLASS_LABELS[cls].color,
                    }} />
                  </div>
                  <span style={styles.barPct}>{(prob * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f0f4f8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'sans-serif',
    padding: '20px',
  },
  card: {
    background: '#fff',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: '520px',
    width: '100%',
    boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  title: { fontSize: '1.8rem', margin: '0 0 8px', color: '#1a1a2e' },
  subtitle: { color: '#666', marginBottom: '24px' },
  uploadBtn: {
    display: 'inline-block',
    padding: '12px 28px',
    background: '#1a1a2e',
    color: '#fff',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '1rem',
    marginBottom: '20px',
  },
  preview: {
    width: '100%',
    maxHeight: '260px',
    objectFit: 'contain',
    borderRadius: '8px',
    marginBottom: '16px',
    border: '1px solid #eee',
  },
  loading: { color: '#888', fontSize: '1rem' },
  error:   { color: '#e74c3c', fontSize: '0.95rem' },
  resultBox: { marginTop: '16px', textAlign: 'left' },
  badge: {
    display: 'inline-block',
    color: '#fff',
    padding: '8px 20px',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '1.1rem',
    marginBottom: '8px',
  },
  confidence: { color: '#444', marginBottom: '16px', textAlign: 'center' },
  barContainer: { display: 'flex', flexDirection: 'column', gap: '8px' },
  barRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  barLabel: { width: '150px', fontSize: '0.85rem', color: '#555' },
  barTrack: { flex: 1, background: '#eee', borderRadius: '4px', height: '12px' },
  barFill:  { height: '12px', borderRadius: '4px', transition: 'width 0.4s ease' },
  barPct:   { width: '45px', fontSize: '0.8rem', color: '#555', textAlign: 'right' },
};
