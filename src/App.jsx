import React, { useState, useEffect, useRef } from 'react';

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('home'); // 'home' | 'camera' | 'analysis'
  const [photos, setPhotos] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Load photos from LocalStorage
  useEffect(() => {
    const storedPhotos = JSON.parse(localStorage.getItem('daily_face_photos') || '[]');
    setPhotos(storedPhotos);
  }, []);

  const savePhoto = (photoData) => {
    const updatedPhotos = [photoData, ...photos];
    setPhotos(updatedPhotos);
    localStorage.setItem('daily_face_photos', JSON.stringify(updatedPhotos));
  };

  const deletePhoto = (id) => {
    const updatedPhotos = photos.filter(p => p.id !== id);
    setPhotos(updatedPhotos);
    localStorage.setItem('daily_face_photos', JSON.stringify(updatedPhotos));
    if (selectedPhoto?.id === id) {
      setSelectedPhoto(null);
      setCurrentScreen('home');
    }
  };

  return (
    <>
      <header className="app-header">
        <h1>Daily Skin Tracker</h1>
      </header>

      <main className="content">
        {currentScreen === 'home' && (
          <GalleryScreen 
            photos={photos} 
            onOpenCamera={() => setCurrentScreen('camera')} 
            onViewPhoto={(photo) => { setSelectedPhoto(photo); setCurrentScreen('analysis'); }}
          />
        )}
        {currentScreen === 'camera' && (
          <CameraScreen 
            onCancel={() => setCurrentScreen('home')} 
            onCapture={(photoData) => {
              savePhoto(photoData);
              setSelectedPhoto(photoData);
              setCurrentScreen('analysis');
            }}
          />
        )}
        {currentScreen === 'analysis' && selectedPhoto && (
          <AnalysisScreen 
            photoData={selectedPhoto} 
            onBack={() => { setSelectedPhoto(null); setCurrentScreen('home'); }}
            onDelete={() => deletePhoto(selectedPhoto.id)}
          />
        )}
      </main>

      {/* Basic Nav Bar */}
      {(currentScreen === 'home' || currentScreen === 'analysis') && (
        <nav className="nav-bar">
          <div className={`nav-item ${currentScreen === 'home' ? 'active' : ''}`} onClick={() => { setSelectedPhoto(null); setCurrentScreen('home'); }}>
            <span className="nav-icon">📅</span>
            <span>History</span>
          </div>
          <div className="nav-item" onClick={() => setCurrentScreen('camera')}>
            <span className="nav-icon" style={{ fontSize: '2rem', marginTop: '-15px', color: 'var(--color-primary)' }}>📸</span>
            <span>Capture</span>
          </div>
        </nav>
      )}
    </>
  );
};

// --- Gallery Component ---
const GalleryScreen = ({ photos, onOpenCamera, onViewPhoto }) => {
  if (photos.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <h2 style={{ color: 'var(--color-primary)' }}>No Photos Yet!</h2>
        <p>Start your daily skin tracking journey.</p>
        <button className="btn-primary" onClick={onOpenCamera} style={{ marginTop: '1rem' }}>Take First Photo</button>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1rem', color: '#444' }}>Your Progress</h2>
      <div className="gallery-grid">
        {photos.map(p => (
          <div key={p.id} className="gallery-item" onClick={() => onViewPhoto(p)}>
            <img src={p.imageUri} alt={`Photo from ${p.date}`} />
            <div className="gallery-date">
              {new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Camera Component ---
const CameraScreen = ({ onCancel, onCapture }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);

  useEffect(() => {
    let activeStream = null;
    const startCamera = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } } 
        });
        activeStream = s;
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err) {
        console.error("Camera error:", err);
        alert("Camera access denied or unavailable.");
      }
    };
    startCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const takePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Set canvas to actual video size to capture full resolution
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    
    // Mirror the image horizontally if it's the front camera
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // We get the data URL
    const imageUri = canvas.toDataURL('image/jpeg', 0.8);
    
    onCapture({
      id: Date.now().toString(),
      date: new Date().toISOString(),
      imageUri: imageUri,
      analysis: null // Will be populated by analysis screen
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="camera-container">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="camera-view"
          style={{ transform: 'scaleX(-1)' }} // Mirror view for user
        />
        <div className="face-guide"></div>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
      <div className="camera-controls">
        <button onClick={onCancel} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#666', cursor: 'pointer', marginRight: '2rem' }}>Cancel</button>
        <button className="capture-btn" onClick={takePhoto}></button>
        <div style={{ width: '4rem' }}></div> {/* Spacer for alignment */}
      </div>
    </div>
  );
};

// --- Analysis Screen Component ---
const AnalysisScreen = ({ photoData, onBack, onDelete }) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [blemishes, setBlemishes] = useState(photoData.analysis || []);
  const [error, setError] = useState('');

  const runAnalysis = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const base64data = photoData.imageUri.split(',')[1];
      
      const { GoogleGenerativeAI } = await import(/* @vite-ignore */ "https://esm.sh/@google/generative-ai");
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY; 
      if (!apiKey) throw new Error("Missing VITE_GEMINI_API_KEY environment variable.");
      
      const genAI = new GoogleGenerativeAI(apiKey);
      const prompt = `Perform a comprehensive dermatological scan of this face. 
Identify up to 10 distinct skin blemishes (acne, dark spots, papules). 
Return ONLY a valid JSON array of objects, with no markdown formatting.
Each object must have exactly these keys:
{
  "cx": (number between 0-100 representing horizontal percentage coordinate from the left edge),
  "cy": (number between 0-100 representing vertical percentage coordinate from the top edge),
  "size": (number representing the relative diameter pixel size of the blemish)
}`;

      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent([
          prompt,
          { inlineData: { data: base64data, mimeType: 'image/jpeg' } }
      ]);
      
      const responseText = result.response.text();
      let cleanedJSON = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const jsonArray = JSON.parse(cleanedJSON);
      
      setBlemishes(jsonArray);
      
      // Update local storage with analysis
      const storedPhotos = JSON.parse(localStorage.getItem('daily_face_photos') || '[]');
      const updated = storedPhotos.map(p => p.id === photoData.id ? { ...p, analysis: jsonArray } : p);
      localStorage.setItem('daily_face_photos', JSON.stringify(updated));

    } catch (err) {
      console.error(err);
      setError("Analysis failed: " + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 'bold', cursor: 'pointer' }}>← Back</button>
        <button onClick={onDelete} style={{ background: 'none', border: 'none', color: '#ff4d4d', cursor: 'pointer' }}>🗑️ Delete</button>
      </div>

      <div style={{ position: 'relative', width: '100%', maxWidth: '400px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
        <img src={photoData.imageUri} alt="Captured face" style={{ width: '100%', display: 'block' }} />
        
        {/* Render Blemishes */}
        {blemishes.map((b, i) => (
          <div 
            key={i} 
            className="blemish-marker"
            style={{
              left: `${b.cx}%`,
              top: `${b.cy}%`,
              width: `${Math.max(15, b.size)}px`,
              height: `${Math.max(15, b.size)}px`
            }}
            title={`Blemish at ${b.cx}%,${b.cy}%`}
          ></div>
        ))}
      </div>

      <div style={{ marginTop: '1.5rem', width: '100%', textAlign: 'center' }}>
        <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>
          {new Date(photoData.date).toLocaleString()}
        </p>

        {analyzing ? (
          <div style={{ color: 'var(--color-info)', fontWeight: 'bold' }}>Analyzing with Gemini AI...</div>
        ) : blemishes.length > 0 ? (
          <div style={{ padding: '1rem', background: 'var(--color-bg)', borderRadius: '8px' }}>
            <strong>{blemishes.length}</strong> blemishes detected.
          </div>
        ) : (
          <button className="btn-secondary" onClick={runAnalysis}>
            Run AI Analysis
          </button>
        )}
        {error && <div style={{ color: 'red', marginTop: '1rem', fontSize: '0.9rem' }}>{error}</div>}
      </div>
    </div>
  );
};

export default App;
