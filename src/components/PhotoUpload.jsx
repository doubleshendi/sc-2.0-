import React, { useState, useEffect, useRef } from 'react';

const PhotoUpload = ({ onUploadComplete }) => {
    const [facePhoto, setFacePhoto] = useState(null);
    const [faceData, setFaceData] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const faceDetectorRef = useRef(null);

    useEffect(() => {
        const initDetector = async () => {
            try {
                const visionModule = await import(/* @vite-ignore */ "https://esm.sh/@mediapipe/tasks-vision@0.10.3");
                const { FaceLandmarker, FilesetResolver } = visionModule;
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
                );
                
                // Mount the FaceLandmarker on the window so SkinAnalysis can access its static connection arrays
                window.FaceLandmarker = FaceLandmarker;

                faceDetectorRef.current = await FaceLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
                        delegate: "GPU"
                    },
                    runningMode: "IMAGE",
                    numFaces: 1
                });
            } catch (e) {
                console.error("Failed to load FaceDetector:", e);
            }
        };
        initDetector();
    }, []);

    const validateAndSetPhoto = async (file, setter) => {
        setIsScanning(true);
        setErrorMsg("");
        
        if (!faceDetectorRef.current) {
            // Fallback if AI hasn't loaded yet
            setter(URL.createObjectURL(file));
            setFaceData(null);
            setIsScanning(false);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.src = objectUrl;
        
        img.onload = () => {
            try {
                const results = faceDetectorRef.current.detect(img);
                if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                    setter(objectUrl);
                    setFaceData({
                        landmarks: results.faceLandmarks[0]
                    });
                } else {
                    setErrorMsg("We couldn't detect a clear face mask. Please try again with a better angle.");
                    setFaceData(null);
                }
            } catch (err) {
                console.error("Detection error:", err);
                setter(objectUrl); // fallback
                setFaceData(null);
            } finally {
                setIsScanning(false);
            }
        };
    };

    const handleUpload = (e) => {
        if (e.target.files && e.target.files[0]) {
            validateAndSetPhoto(e.target.files[0], setFacePhoto);
        }
    };

    return (
        <div className="card">
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>Daily Face Check-in</h2>
            <p style={{ textAlign: 'center', marginBottom: '2rem' }}>Upload a photo of your face to track your journey and receive AI analysis.</p>

            {errorMsg && (
                <div style={errorStyle}>
                    ⚠️ {errorMsg}
                </div>
            )}

            {isScanning && (
                <div style={{ textAlign: 'center', color: 'var(--color-pale-blue)', fontWeight: 'bold', marginBottom: '1rem' }}>
                    Scanning photo for face...
                </div>
            )}

            <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <div style={uploadBoxStyle}>
                    <h3>Your Snapshot</h3>
                    {facePhoto ? (
                        <div style={{position: 'relative'}}>
                             <img src={facePhoto} alt="Your Face" style={imagePreviewStyle} />
                             <button style={deleteBtnStyle} onClick={() => { setFacePhoto(null); setFaceData(null); }}>✕</button>
                        </div>
                    ) : (
                        <label style={{...uploadLabelStyle, opacity: isScanning ? 0.5 : 1, pointerEvents: isScanning ? 'none' : 'auto'}}>
                            <span>+ Select Photo</span>
                            <input type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
                        </label>
                    )}
                </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '3rem' }}>
                <button
                    className="btn-primary"
                    onClick={() => onUploadComplete({ facePhoto, faceData })}
                    disabled={!facePhoto || isScanning}
                    style={{ opacity: !facePhoto || isScanning ? 0.5 : 1 }}
                >
                    Analyze My Face
                </button>
            </div>
        </div>
    );
};

const uploadBoxStyle = {
    flex: '1',
    minWidth: '250px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2rem',
    background: 'rgba(255,255,255,0.5)',
    borderRadius: '15px',
    border: '2px dashed var(--color-pale-blue)'
};

const uploadLabelStyle = {
    marginTop: '1rem',
    padding: '3rem',
    background: 'rgba(255,255,255,0.8)',
    borderRadius: '50%',
    width: '150px',
    height: '150px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'var(--color-pale-blue)',
    fontWeight: 'bold',
    transition: 'transform 0.3s'
};

const imagePreviewStyle = {
    marginTop: '1rem',
    width: '150px',
    height: '150px',
    objectFit: 'cover',
    borderRadius: '15px'
};

const deleteBtnStyle = {
    position: 'absolute',
    top: '15px',
    right: '5px',
    background: '#ff8a9a',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '25px',
    height: '25px',
    cursor: 'pointer',
    fontWeight: 'bold'
};

const errorStyle = {
    background: '#ffeaee',
    color: '#d9485e',
    padding: '1rem',
    borderRadius: '10px',
    textAlign: 'center',
    marginBottom: '2rem',
    fontWeight: 'bold',
    border: '1px solid #ff8a9a'
}

export default PhotoUpload;
