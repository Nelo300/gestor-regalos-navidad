import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { parseChileanCedulaQR } from '../utils/rutIpeUtils';

export default function QRScannerAdulto({ onScanSuccess, onSwitchToManual }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [scannedResult, setScannedResult] = useState(null);
  const [scanningMode, setScanningMode] = useState('camera'); // 'camera' | 'upload'

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const animationFrameId = useRef(null);
  const streamRef = useRef(null);

  // Reproducir un sonido agradable de confirmación mediante Web Audio API
  const playBeep = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // Nota A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Audio no permitido o silenciado
    }
  };

  // Detener la cámara
  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Iniciar la cámara
  const startCamera = async () => {
    setErrorMsg('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg('Tu navegador o dispositivo no soporta acceso a la cámara. Puedes usar la opción de subir imagen o simular escaneo.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', true);
        videoRef.current.play();
        setCameraActive(true);
        requestAnimationFrame(tickScan);
      }
    } catch (err) {
      console.warn('Error accediendo a cámara:', err);
      setErrorMsg('No se pudo acceder a la cámara (puede estar bloqueada o sin permisos). Usa la opción de subir foto o la prueba rápida.');
      setCameraActive(false);
    }
  };

  // Ciclo continuo de lectura de frames en Canvas con jsQR
  const tickScan = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.height = videoRef.current.videoHeight;
        canvas.width = videoRef.current.videoWidth;
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code && code.data) {
          handleDetectedQR(code.data);
          return; // Detener ciclo tras lectura exitosa
        }
      }
    }
    animationFrameId.current = requestAnimationFrame(tickScan);
  };

  // Procesar código QR detectado
  const handleDetectedQR = (qrString) => {
    const parsed = parseChileanCedulaQR(qrString);
    if (parsed.isValid) {
      playBeep();
      stopCamera();
      setScannedResult(parsed);
      if (onScanSuccess) {
        onScanSuccess(parsed);
      }
    } else {
      setErrorMsg('Código detectado pero no corresponde a un carnet chileno válido. Intenta acercar mejor el QR del reverso.');
    }
  };

  // Procesar imagen cargada desde archivo
  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
          handleDetectedQR(code.data);
        } else {
          setErrorMsg('No se detectó ningún código QR en la imagen proporcionada. Asegúrate de que sea nítida.');
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Simular escaneo de cédula de identidad chilena para pruebas rápidas
  const handleDemoScan = () => {
    // URL típica del Registro Civil chileno (SIDIV) presente al reverso de la cédula, incluyendo nombre y contacto
    const sampleSidivUrl = 'https://portal.sidiv.registrocivil.cl/docstatus?RUN=15678901-2&type=CEDULA&serial=A38291047&name=María Josefa Pérez Silva&phone=+56987654321';
    handleDetectedQR(sampleSidivUrl);
  };

  // Limpiar y resetear escáner para escanear otra vez
  const handleResetScan = () => {
    setScannedResult(null);
    setErrorMsg('');
    startCamera();
  };

  // Iniciar cámara al montar el componente si está en modo cámara
  useEffect(() => {
    if (scanningMode === 'camera' && !scannedResult) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [scanningMode]);

  return (
    <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
      {/* Banner informativo */}
      <div className="p-3 bg-danger bg-gradient text-white d-flex justify-content-between align-items-center">
        <div>
          <span className="fw-bold">Escaneo de Carnet (Adulto Responsable)</span>
        </div>
        <span className="badge bg-dark bg-opacity-25 text-white small">
          Solo Adulto Responsable
        </span>
      </div>

      <div className="p-4">
        {/* Resultado exitoso */}
        {scannedResult ? (
          <div className="text-center py-3">
            <div
              className="rounded-circle bg-success bg-opacity-10 text-success d-inline-flex align-items-center justify-content-center mb-3"
              style={{ width: '70px', height: '70px' }}
            >
              <svg width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
                <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
              </svg>
            </div>
            <h5 className="fw-bold text-success mb-1">¡Carnet Escaneado Correctamente!</h5>
            <p className="text-secondary small mb-3">
              Datos obtenidos desde el código QR oficial del Registro Civil chileno.
            </p>

            <div className="p-3 bg-light rounded-3 text-start mb-4 border d-inline-block w-100" style={{ maxWidth: '420px' }}>
              <div className="d-flex justify-content-between py-1 border-bottom">
                <span className="text-muted small">RUT Adulto:</span>
                <strong className="text-danger fs-5">{scannedResult.rut}</strong>
              </div>
              {scannedResult.nombre && (
                <div className="d-flex justify-content-between py-1 border-bottom">
                  <span className="text-muted small">Nombre Adulto:</span>
                  <span className="fw-semibold text-dark">{scannedResult.nombre}</span>
                </div>
              )}
              {scannedResult.serial && (
                <div className="d-flex justify-content-between py-1 border-bottom">
                  <span className="text-muted small">Número Documento / Serie:</span>
                  <span className="fw-semibold text-dark">{scannedResult.serial}</span>
                </div>
              )}
              <div className="d-flex justify-content-between py-1">
                <span className="text-muted small">Tipo Documento:</span>
                <span className="badge bg-success">Cédula de Identidad Vigente</span>
              </div>
            </div>

            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill btn-sm px-3"
                onClick={handleResetScan}
              >
                Volver a Escanear
              </button>
              {onSwitchToManual && (
                <button
                  type="button"
                  className="btn btn-outline-dark rounded-pill btn-sm px-3"
                  onClick={onSwitchToManual}
                >
                  Editar o Ingresar Manualmente
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Escáner Activo / Selección */
          <div>
            {/* Explicación visual */}
            <div className="alert alert-light border rounded-3 p-3 mb-3 d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center">
                <div className="me-3 fs-2 text-danger">🪪</div>
                <div>
                  <strong className="d-block text-dark small">Ubica el reverso de la cédula de identidad</strong>
                  <span className="text-muted small">
                    Apunta la cámara al código QR cuadrado que se encuentra en la parte trasera del carnet del adulto.
                  </span>
                </div>
              </div>
              {onSwitchToManual && (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm rounded-pill fw-bold ms-2 text-nowrap"
                  onClick={onSwitchToManual}
                  title="Ingresar manualmente los datos del adulto responsable"
                >
                  Ingresar datos manualmente
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="alert alert-warning py-2 small mb-3">
                {errorMsg}
              </div>
            )}

            {/* Pestañas de modo: Cámara vs Archivo */}
            <ul className="nav nav-pills nav-fill mb-3 bg-light p-1 rounded-pill">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link py-1 rounded-pill fw-bold small ${scanningMode === 'camera' ? 'active bg-danger text-white' : 'text-secondary'}`}
                  onClick={() => setScanningMode('camera')}
                >
                  📷 Cámara en Vivo
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link py-1 rounded-pill fw-bold small ${scanningMode === 'upload' ? 'active bg-danger text-white' : 'text-secondary'}`}
                  onClick={() => {
                    stopCamera();
                    setScanningMode('upload');
                  }}
                >
                  📁 Subir Foto del Carnet
                </button>
              </li>
            </ul>

            {scanningMode === 'camera' && (
              <div className="position-relative bg-dark rounded-4 overflow-hidden mb-3 text-center" style={{ minHeight: '280px' }}>
                <video
                  ref={videoRef}
                  className="w-100 h-100"
                  style={{ maxHeight: '320px', objectFit: 'cover' }}
                  muted
                  playsInline
                />
                <canvas ref={canvasRef} style={{ display: 'none' }} />

                {/* Retícula y mira de escaneo */}
                <div
                  className="position-absolute top-50 start-50 translate-middle pointer-events-none"
                  style={{
                    width: '200px',
                    height: '200px',
                    border: '3px solid rgba(255, 255, 255, 0.85)',
                    borderRadius: '16px',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                    overflow: 'hidden'
                  }}
                >
                  {/* Línea láser de escaneo animada */}
                  <div
                    style={{
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent, #ff3b30, #ff8080, #ff3b30, transparent)',
                      boxShadow: '0 0 8px #ff3b30',
                      animation: 'scanLaser 2s ease-in-out infinite'
                    }}
                  />
                </div>

                {!cameraActive && (
                  <div className="position-absolute top-50 start-50 translate-middle text-white p-3">
                    <div className="spinner-border text-danger mb-2" role="status"></div>
                    <div className="small">Iniciando cámara...</div>
                  </div>
                )}
              </div>
            )}

            {scanningMode === 'upload' && (
              <div className="p-4 border-2 border-dashed rounded-4 text-center mb-3 bg-light">
                <div className="fs-1 text-secondary mb-2">📸</div>
                <h6 className="fw-bold mb-1">Selecciona una fotografía del QR del carnet</h6>
                <p className="text-muted small mb-3">Soporta formatos JPG, PNG y WEBP</p>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  onChange={handleFileUpload}
                />
                <canvas ref={canvasRef} style={{ display: 'none' }} />
              </div>
            )}

            {/* Acceso Rápido de Prueba (Demo) */}
            <div className="d-flex flex-wrap justify-content-between align-items-center pt-2 border-top">
              <span className="small text-muted">¿No tienes un carnet a mano?</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3"
                onClick={handleDemoScan}
              >
                ⚡ Simular Escaneo Carnet Adulto (Demo)
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes scanLaser {
          0% { transform: translateY(0px); opacity: 0.2; }
          50% { transform: translateY(195px); opacity: 1; }
          100% { transform: translateY(0px); opacity: 0.2; }
        }
      `}</style>
    </div>
  );
}
