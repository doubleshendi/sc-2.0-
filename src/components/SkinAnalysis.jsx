import React, { useState, useEffect } from 'react';

const SkinAnalysis = ({ onNext, userPhoto, faceData, analysisResults }) => {
    const [analyzing, setAnalyzing] = useState(true);
    const [clusters, setClusters] = useState([]);
    const [geminiError, setGeminiError] = useState("");
    const [analysisTimestamp] = useState(new Date().toISOString());
    const [generatedImage, setGeneratedImage] = useState(null);

    // NEW TEXT AND UI REQUIRED BY USER
    const prescribedText = `This skin analysis is based on the visual information in your photo. I selected the top eight blemishes based on their size, prominence, and features that make them easier to categorize.

In dermatology, different terms are used to classify acne and blemishes:
• Papule: A small, raised, red bump.
• Pustule: A raised bump with a visible white center.
• Macule: A flat spot of color change.`;

    useEffect(() => {
        if (!userPhoto) {
            setAnalyzing(false);
            return;
        }

        const runGeminiAnalysis = async () => {
            try {
                // 1. Fetch the image from object URL to base64
                const response = await fetch(userPhoto);
                const blob = await response.blob();
                
                const base64data = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result.split(',')[1]);
                    reader.readAsDataURL(blob);
                });

                // 2. Load Gemini SDK via esm.sh safely inside the browser
                const { GoogleGenerativeAI } = await import(/* @vite-ignore */ "https://esm.sh/@google/generative-ai");
                
                // 3. Get Key from Vite Env (.env.local)
                const apiKey = import.meta.env.VITE_GEMINI_API_KEY; 
                if (!apiKey) throw new Error("Missing VITE_GEMINI_API_KEY inside environment variables.");
                const genAI = new GoogleGenerativeAI(apiKey);
                
                // 4. Prompt Gemini with explicit JSON instructions
                const prompt = `Perform a comprehensive dermatological scan of this entire face. 
Identify up to 10 distinct, prominent skin blemishes (acne, dark spots, papules). 
CRITICAL INSTRUCTION: You must scan the ENTIRE face equally. Do not just focus on the forehead. You must actively search for and include blemishes located on the LEFT CHEEK, RIGHT CHEEK, and the CHIN.
Return ONLY a valid JSON array of objects, with absolutely no markdown formatting or backticks.
Each object must have exactly these keys:
{
  "cx": (number between 0-100 representing horizontal percentage coordinate),
  "cy": (number between 0-100 representing vertical percentage coordinate),
  "size": (number representing the relative diameter pixel size of the blemish to display, e.g., 18 for a small spot, 35 for a larger patch)
}`;

                const performGeneration = async (modelName) => {
                    const model = genAI.getGenerativeModel({ model: modelName });
                    return await model.generateContent([
                        prompt,
                        { inlineData: { data: base64data, mimeType: blob.type || 'image/jpeg' } }
                    ]);
                };

                let result;
                try {
                    result = await performGeneration("gemini-2.5-flash");
                } catch (err) {
                    console.warn("Primary model failed, attempting fallback:", err.message);
                    try {
                       result = await performGeneration("gemini-1.5-flash");
                    } catch (backupErr) {
                       console.warn("Secondary model failed, attempting ultimate fallback:", backupErr.message);
                       result = await performGeneration("gemini-1.5-pro");
                    }
                }
                
                const responseText = result.response.text();
                
                // Fast cleanup of typical LLM markdown blocks
                let cleanedJSON = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
                const jsonArray = JSON.parse(cleanedJSON);
                
                setClusters(jsonArray);

                // Send to Historical Logging Backend
                try {
                    await fetch("http://localhost:5000/api/save-analysis", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            imageBase64: base64data,
                            timestamp: analysisTimestamp,
                            blemishes: jsonArray
                        })
                    });
                } catch (apiErr) {
                    console.log("Historical logging backend not running. Data not permanently stored.", apiErr);
                }
            } catch (e) {
                console.error("Gemini Vision API Error:", e);
                setGeminiError(e.message);
            } finally {
                setAnalyzing(false);
            }
        };

        runGeminiAnalysis();
    }, [userPhoto]);

    // BACKGROUND CANVAS COMPILATOR
    useEffect(() => {
        if (!userPhoto || clusters.length === 0 || !faceData?.landmarks) return;

        const compileCanvas = async () => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            
            const img = new Image();
            img.crossOrigin = "anonymous";
            
            await new Promise(resolve => { 
                img.onload = resolve; 
                img.src = userPhoto; 
            });

            const cw = img.width;
            const ch = img.height;
            canvas.width = cw;
            canvas.height = ch;

            // 1. Draw raw photo
            ctx.drawImage(img, 0, 0, cw, ch);

            // 2. Filter Clusters (Exclude eyes/mouth)
            const kp = faceData.landmarks;
            const inZone = (pt, conns) => {
                let minX = 100, maxX = 0, minY = 100, maxY = 0;
                conns.forEach(c => {
                    minX = Math.min(minX, kp[c.start].x, kp[c.end].x);
                    maxX = Math.max(maxX, kp[c.start].x, kp[c.end].x);
                    minY = Math.min(minY, kp[c.start].y, kp[c.end].y);
                    maxY = Math.max(maxY, kp[c.start].y, kp[c.end].y);
                });
                const cx = pt.cx / 100;
                const cy = pt.cy / 100;
                return cx >= (minX-0.01) && cx <= (maxX+0.01) && cy >= (minY-0.01) && cy <= (maxY+0.01);
            };
            
            let validClusters = clusters.filter(c => {
                const fl = window.FaceLandmarker;
                if (!fl) return true;
                if (inZone(c, fl.FACE_LANDMARKS_LEFT_EYE)) return false;
                if (inZone(c, fl.FACE_LANDMARKS_RIGHT_EYE)) return false;
                if (inZone(c, fl.FACE_LANDMARKS_LIPS)) return false;
                if (kp[1] && kp[133] && kp[362]) {
                    const bridge = (kp[133].y + kp[362].y) / 2;
                    const nLen = kp[1].y - bridge;
                    const cCy = kp[1].y - (nLen/2);
                    const cCx = kp[1].x;
                    const px = c.cx/100, py = c.cy/100;
                    if (px >= cCx - 0.06 && px <= cCx + 0.06 && py >= cCy - (nLen*0.5) && py <= cCy + (nLen*0.5)) return false;
                }
                return true;
            });

            // 3. Frosted Mask Layer (using offscreen for holes)
            const maskCanvas = document.createElement("canvas");
            maskCanvas.width = cw;
            maskCanvas.height = ch;
            const mCtx = maskCanvas.getContext("2d");
            
            mCtx.fillStyle = "rgba(60, 60, 60, 0.45)";
            mCtx.fillRect(0, 0, cw, ch);
            
            mCtx.globalCompositeOperation = "destination-out";
            mCtx.fillStyle = "black";
            validClusters.forEach(c => {
                mCtx.beginPath();
                const pxRadius = (c.size || 20) * 0.65 * (cw / 500);
                mCtx.arc((c.cx / 100) * cw, (c.cy / 100) * ch, pxRadius, 0, Math.PI * 2);
                mCtx.fill();
            });

            ctx.drawImage(maskCanvas, 0, 0);

            // 4. Draw Red Rings
            ctx.strokeStyle = "#ff4d4d";
            ctx.lineWidth = 2.5 * (cw / 500);
            
            validClusters.forEach(c => {
                ctx.beginPath();
                const pxRadius = ((c.size || 20) * 0.65 + 1.5) * (cw / 500);
                ctx.arc((c.cx / 100) * cw, (c.cy / 100) * ch, pxRadius, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(255, 70, 70, 0.1)";
                ctx.fill();
                ctx.stroke();
            });

            // 5. Draw Black Wireframes
            ctx.strokeStyle = "rgba(0,0,0,0.7)";
            ctx.lineWidth = 0.4 * (cw/100); 
            ctx.lineJoin = "round";

            const drawConnections = (conns, isEllipse=false, padX=1, padY=1) => {
                if (!conns) return;
                let minX = cw, maxX = 0, minY = ch, maxY = 0;
                conns.forEach(c => {
                    const p1 = kp[c.start], p2 = kp[c.end];
                    minX = Math.min(minX, p1.x*cw, p2.x*cw); maxX = Math.max(maxX, p1.x*cw, p2.x*cw);
                    minY = Math.min(minY, p1.y*ch, p2.y*ch); maxY = Math.max(maxY, p1.y*ch, p2.y*ch);
                });
                
                if (isEllipse) {
                    const cx = (minX + maxX)/2, cy = (minY + maxY)/2;
                    const rx = Math.max(((maxX - minX)/2) * padX, 1);
                    const ry = Math.max(((maxY - minY)/2) * padY, 1);
                    ctx.beginPath();
                    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
                    ctx.stroke();
                } else {
                    ctx.beginPath();
                    conns.forEach((c) => {
                        const p1 = kp[c.start], p2 = kp[c.end];
                        ctx.moveTo(p1.x*cw, p1.y*ch);
                        ctx.lineTo(p2.x*cw, p2.y*ch);
                    });
                    ctx.stroke();
                }
            };

            const fl = window.FaceLandmarker;
            if (fl) {
                drawConnections(fl.FACE_LANDMARKS_FACE_OVAL);
                drawConnections(fl.FACE_LANDMARKS_LEFT_EYE, true, 1.2, 1.5);
                drawConnections(fl.FACE_LANDMARKS_RIGHT_EYE, true, 1.2, 1.5);
                drawConnections(fl.FACE_LANDMARKS_LIPS); // Traces the exact path so it preserves the spacing between the lips
            }

            if (kp[1] && kp[133] && kp[362]) {
                const bX = ((kp[133].x + kp[362].x) / 2) * cw;
                const bY = (((kp[133].y + kp[362].y) / 2) * ch) - (2 * (ch/100));
                const nW = (kp[362].x - kp[133].x) * cw * 1.1;
                const tX = kp[1].x * cw;
                const tY = kp[1].y * ch;
                
                ctx.beginPath();
                ctx.moveTo(bX, bY);
                ctx.lineTo(tX - nW/2, tY - (1*(ch/100)));
                ctx.quadraticCurveTo(tX, tY + (4*(ch/100)), tX + nW/2, tY - (1*(ch/100)));
                ctx.lineTo(bX, bY);
                ctx.closePath();
                ctx.stroke();
            }

            // 6. Draw Watermark
            ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
            ctx.font = `bold ${Math.max(14, cw*0.03)}px monospace`;
            ctx.textAlign = "right";
            ctx.shadowColor = "rgba(0,0,0,0.9)";
            ctx.shadowBlur = 4;
            ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1;
            ctx.fillText(`📸 ${new Date(analysisTimestamp).toLocaleString()}`, cw - 20, ch - 20);

            // Compress to Flat Image
            setGeneratedImage(canvas.toDataURL("image/jpeg", 0.95));
        };

        compileCanvas();
    }, [clusters, userPhoto, faceData, analysisTimestamp]);

    if (analyzing) {
        return (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                <div className="spinner" style={spinnerStyle}></div>
                <h2 style={{ marginTop: '2rem', color: 'var(--color-pale-blue)' }}>Consulting Gemini Vision AI...</h2>
                <p>Analyzing the visual information in your photo to categorize elements...</p>
                <style>{`
                  @keyframes spin { to { transform: rotate(360deg); } }
                  @keyframes pulse { 0% { opacity: 0.6; transform: scale(0.95); } 100% { opacity: 1; transform: scale(1.05); } }
                `}</style>
            </div>
        );
    }

    return (
        <div className="card">
            <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>Personalized Dermatological Analysis</h2>
            
            <div style={{ textAlign: 'left', marginBottom: '2rem', padding: '1.2rem', background: 'rgba(255,255,255,0.7)', borderRadius: '15px', border: '1px solid var(--color-pale-blue)' }}>
                <p style={{ whiteSpace: 'pre-line', fontSize: '1.05rem', color: '#444', lineHeight: 1.6 }}>
                    {prescribedText}
                </p>
            </div>

            {geminiError && (
                <div style={{color: '#d9485e', background: '#ffeaee', padding: '1rem', borderRadius: '10px', textAlign: 'center', marginBottom: '2rem', fontWeight: 'bold' }}>
                    Failed to contact Gemini Server: {geminiError}
                </div>
            )}

            {userPhoto && !geminiError && (
                <div style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'inline-block', maxWidth: '500px', width: '100%', borderRadius: '15px', border: '3px solid var(--color-pale-blue)', overflow: 'hidden' }}>
                        
                        {generatedImage ? (
                            <img id="analysis-hero-img" src={generatedImage} alt="Your Face" style={{ width: '100%', display: 'block' }} />
                        ) : (
                            <div style={{ padding: '4rem', color: '#666' }}>
                                <div className="spinner" style={spinnerStyle}></div>
                                <p style={{ marginTop: '1rem' }}>Compiling graphical layers...</p>
                            </div>
                        )}

                    </div>
                </div>
            )}

            <div style={{ textAlign: 'center', marginTop: '3rem' }}>
                <button className="btn-primary" onClick={onNext} style={{ fontSize: '1.2rem', padding: '1rem 2.5rem' }}>See Recommended Routine</button>
            </div>
            <style>{`
              @keyframes spin { to { transform: rotate(360deg); } }
              @keyframes pulse { 0% { opacity: 0.4; stroke-width: 0.5; } 100% { opacity: 1; stroke-width: 1.2; } }
            `}</style>
        </div>
    );
};

const spinnerStyle = {
    margin: '0 auto',
    width: '60px',
    height: '60px',
    border: '6px solid rgba(174, 198, 207, 0.3)',
    borderTopColor: 'var(--color-pale-blue)',
    borderRadius: '50%',
    animation: 'spin 1s ease-in-out infinite'
};

export default SkinAnalysis;
