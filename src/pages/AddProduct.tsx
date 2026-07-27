import React, { useState, useRef } from 'react';
import { IonPage, IonContent, IonIcon, useIonRouter, IonActionSheet } from '@ionic/react';
import { arrowBackOutline, cameraOutline, barcodeOutline, stopCircleOutline, imageOutline } from 'ionicons/icons';
import { BrowserMultiFormatReader } from '@zxing/library';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { supabase } from '../supabaseClient'; // Conexión a Supabase

export const AddProduct: React.FC = () => {
  const router = useIonRouter();

  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [categoria, setCategoria] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [imagenBase64, setImagenBase64] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Selector de cámara / galería
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);

  // Escáner de código de barras
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  // --- LÓGICA DE CAPTURA DE FOTOS ---
  const tomarFotoConCamara = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });

      if (image.dataUrl) {
        setImagenBase64(image.dataUrl);
      }
    } catch (error) {
      console.log("Captura de foto cancelada o no disponible", error);
    }
  };

  const seleccionarDeGaleria = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos
      });

      if (image.dataUrl) {
        setImagenBase64(image.dataUrl);
      }
    } catch (error) {
      console.log("Selección de galería cancelada", error);
    }
  };

  // --- ESCÁNER DE CÓDIGO DE BARRAS ---
  const startScanner = async () => {
    setScanning(true);
    codeReaderRef.current = new BrowserMultiFormatReader();

    setTimeout(async () => {
      try {
        const codeReader = codeReaderRef.current;
        if (videoRef.current && codeReader) {
          await codeReader.decodeFromConstraints(
            { video: { facingMode: 'environment' } },
            videoRef.current,
            (result) => {
              if (result) {
                setCodigoBarras(result.getText());
                stopScanner();
              }
            }
          );
        }
      } catch (err) {
        console.error(err);
        alert("No se pudo acceder a la cámara para escanear.");
        setScanning(false);
      }
    }, 500);
  };

  const stopScanner = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
    }
    setScanning(false);
  };

  // --- GUARDAR PRODUCTO EN SUPABASE ---
  const handleGuardarProducto = async () => {
    if (!nombre.trim() || !precio.trim() || !categoria.trim()) {
      alert("Por favor llena Nombre, Precio y Categoría.");
      return;
    }

    setGuardando(true);

    try {
      // Inserción directa en la tabla 'productos' de Supabase
      const { error } = await supabase
        .from('productos')
        .insert([
          {
            nombre: nombre.trim(),
            precio: parseFloat(precio),
            stock: parseInt(stock) || 0,
            categoria: categoria,
            codigo_barras: codigoBarras.trim() || null,
            imagen: imagenBase64 || null
          }
        ]);

      if (error) {
        console.error("Error al guardar en Supabase:", error);
        alert("Error al guardar el producto: " + error.message);
      } else {
        alert("¡Producto guardado exitosamente!");
        stopScanner();
        router.goBack();
      }
    } catch (e) {
      console.error("Error inesperado:", e);
      alert("Error de conexión al guardar el producto.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <IonPage style={{ backgroundColor: '#FFFFFF' }}>
      {/* Header con ajuste para Status Bar */}
      <div style={{
        backgroundColor: '#8158B7',
        paddingTop: 'env(safe-area-inset-top)',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{
          height: '65px',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          <button onClick={() => { stopScanner(); router.goBack(); }} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
            <IonIcon icon={arrowBackOutline} style={{ fontSize: '28px' }} />
          </button>
          <span style={{ color: 'white', fontSize: '20px', fontWeight: 'bold' }}>Agregar Producto</span>
        </div>
      </div>

      <IonContent style={{ padding: '16px' }}>
        <div style={{ padding: '20px' }}>
          
          {/* Subir / Tomar Foto */}
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ width: '120px', height: '120px', margin: '0 auto 10px auto', borderRadius: '16px', border: '2px dashed #8158B7', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#F8F5FB' }}>
              {imagenBase64 ? (
                <img src={imagenBase64} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <IonIcon icon={cameraOutline} style={{ fontSize: '48px', color: '#8158B7' }} />
              )}
            </div>
            
            <button
              type="button"
              onClick={() => setShowPhotoOptions(true)}
              style={{ backgroundColor: '#8158B7', color: 'white', padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}
            >
              Añadir Foto de Producto
            </button>
          </div>

          {/* Menú de opciones de Foto (Cámara o Galería) */}
          <IonActionSheet
            isOpen={showPhotoOptions}
            onDidDismiss={() => setShowPhotoOptions(false)}
            header="Seleccionar imagen"
            buttons={[
              {
                text: 'Tomar foto con cámara',
                icon: cameraOutline,
                handler: () => tomarFotoConCamara()
              },
              {
                text: 'Elegir de la galería',
                icon: imageOutline,
                handler: () => seleccionarDeGaleria()
              },
              {
                text: 'Cancelar',
                role: 'cancel'
              }
            ]}
          />

          {/* Formulario */}
          <label style={{ fontSize: '12px', color: '#666' }}>Nombre del Producto (*):</label>
          <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Leche Entera 1L" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', color: '#666' }}>Precio ($) (*):</label>
              <input type="number" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="0.00" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#666' }}>Stock Inicial:</label>
              <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />
            </div>
          </div>

          {/* Categorías sincronizadas */}
          <label style={{ fontSize: '12px', color: '#666' }}>Categoría (*):</label>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px', backgroundColor: 'white' }}>
            <option value="">Selecciona una categoría</option>
            <option value="lacteos">Lácteos</option>
            <option value="bebidas">Bebidas</option>
            <option value="limpieza">Limpieza</option>
            <option value="higiene">Higiene</option>
            <option value="granos">Granos</option>
            <option value="despensa">Despensa</option>
          </select>

          {/* Código de barras + Botón de Escáner */}
          <label style={{ fontSize: '12px', color: '#666' }}>Código de Barras:</label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <input type="text" value={codigoBarras} onChange={(e) => setCodigoBarras(e.target.value)} placeholder="Escanea o escribe el código" style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #CCC' }} />
            <button onClick={scanning ? stopScanner : startScanner} style={{ backgroundColor: scanning ? '#D32F2F' : '#8158B7', color: 'white', border: 'none', borderRadius: '8px', padding: '0 16px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <IonIcon icon={scanning ? stopCircleOutline : barcodeOutline} style={{ fontSize: '24px' }} />
            </button>
          </div>

          {/* Visor de Cámara de Escáner */}
          {scanning && (
            <div style={{ border: '2px dashed #8158B7', borderRadius: '12px', overflow: 'hidden', marginBottom: '16px' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '160px', objectFit: 'cover' }}
              />
            </div>
          )}

          <button 
            onClick={handleGuardarProducto} 
            disabled={guardando}
            style={{ 
              width: '100%', 
              backgroundColor: guardando ? '#888888' : '#2EB85C', 
              color: 'white', 
              border: 'none', 
              padding: '14px', 
              borderRadius: '25px', 
              fontWeight: 'bold', 
              fontSize: '16px', 
              marginTop: '10px',
              cursor: guardando ? 'not-allowed' : 'pointer'
            }}
          >
            {guardando ? 'Guardando...' : 'Guardar Producto'}
          </button>

        </div>
      </IonContent>
    </IonPage>
  );
};

export default AddProduct;