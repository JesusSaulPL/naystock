import React, { useState, useRef } from 'react';
import { IonPage, IonContent, IonIcon, IonModal, useIonRouter, useIonViewWillEnter } from '@ionic/react';
import { arrowBackOutline, createOutline, cameraOutline, barcodeOutline, imageOutline, stopCircleOutline } from 'ionicons/icons';
import { useParams } from 'react-router-dom';
import { BrowserMultiFormatReader } from '@zxing/library';
import { supabase } from '../supabaseClient'; // Conexión a Supabase

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  codigo_barras?: string;
  imagen?: string;
  categoria?: string;
}

export const CategoryProducts: React.FC = () => {
  const router = useIonRouter();
  const { categoryId } = useParams<{ categoryId: string }>();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [guardando, setGuardando] = useState<boolean>(false);

  // Estado para la edición
  const [productoEditar, setProductoEditar] = useState<Producto | null>(null);
  const [nombre, setNombre] = useState<string>('');
  const [precio, setPrecio] = useState<string>('');
  const [stock, setStock] = useState<string>('');
  const [codigoBarras, setCodigoBarras] = useState<string>('');
  const [imagenBase64, setImagenBase64] = useState<string>('');

  // Escáner para edición
  const [escaneandoCodigo, setEscaneandoCodigo] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useIonViewWillEnter(() => {
    fetchProductos();
  });

  // Obtener productos filtrados por categoría desde Supabase
  const fetchProductos = async () => {
    setCargando(true);
    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('categoria', categoryId);

      if (error) {
        console.error("Error Supabase al cargar productos:", error);
      } else if (data) {
        setProductos(data);
      }
    } catch (e) {
      console.error("Error al cargar productos:", e);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalEditar = (prod: Producto) => {
    setProductoEditar(prod);
    setNombre(prod.nombre);
    setPrecio(prod.precio.toString());
    setStock(prod.stock.toString());
    setCodigoBarras(prod.codigo_barras || '');
    setImagenBase64(prod.imagen || '');
  };

  const cerrarModal = () => {
    stopScanner();
    setProductoEditar(null);
  };

  // Convertir imagen subida a Base64
  const handleSeleccionarImagen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagenBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Escáner en el Modal de Edición
  const startScanner = async () => {
    setEscaneandoCodigo(true);
    codeReaderRef.current = new BrowserMultiFormatReader();

    setTimeout(async () => {
      try {
        const reader = codeReaderRef.current;
        if (reader && videoRef.current) {
          await reader.decodeFromConstraints(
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
        console.error("Error cámara:", err);
        alert("No se pudo acceder a la cámara.");
        setEscaneandoCodigo(false);
      }
    }, 500);
  };

  const stopScanner = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
    }
    setEscaneandoCodigo(false);
  };

  // Guardar cambios en Supabase
  const handleGuardarCambios = async () => {
    if (!productoEditar) return;
    if (!nombre.trim() || !precio.trim()) {
      alert("Por favor, ingresa al menos Nombre y Precio.");
      return;
    }

    setGuardando(true);

    try {
      const { error } = await supabase
        .from('productos')
        .update({
          nombre: nombre.trim(),
          precio: parseFloat(precio),
          stock: parseInt(stock) || 0,
          codigo_barras: codigoBarras.trim() || null,
          imagen: imagenBase64 || null
        })
        .eq('id', productoEditar.id);

      if (error) {
        console.error("Error al actualizar en Supabase:", error);
        alert("Error al actualizar: " + error.message);
      } else {
        cerrarModal();
        fetchProductos(); // Recargar la lista
      }
    } catch (e) {
      console.error(e);
      alert("Error de conexión al guardar cambios");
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
          <button onClick={() => router.goBack()} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
            <IonIcon icon={arrowBackOutline} style={{ fontSize: '28px' }} />
          </button>
          <span style={{ color: 'white', fontSize: '20px', fontWeight: 'bold' }}>Productos de la Categoría</span>
        </div>
      </div>

      <IonContent style={{ padding: '16px' }}>
        <div style={{ padding: '16px' }}>
          {cargando ? (
            <p style={{ textAlign: 'center', marginTop: '40px', color: '#666' }}>Cargando productos...</p>
          ) : productos.length === 0 ? (
            <p style={{ textAlign: 'center', marginTop: '40px', color: '#888' }}>No hay productos registrados en esta categoría.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              {productos.map((prod) => (
                <div key={prod.id} style={{ backgroundColor: '#F8F5FB', borderRadius: '12px', padding: '12px', border: '1px solid #E0D4ED', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  
                  {/* Botón Editar */}
                  <button
                    onClick={() => abrirModalEditar(prod)}
                    style={{ position: 'absolute', top: '8px', right: '8px', background: '#8158B7', border: 'none', color: 'white', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <IonIcon icon={createOutline} style={{ fontSize: '16px' }} />
                  </button>

                  {/* Imagen del Producto */}
                  <div style={{ width: '80px', height: '80px', borderRadius: '8px', backgroundColor: '#EFEFEF', marginBottom: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {prod.imagen ? (
                      <img src={prod.imagen} alt={prod.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <IonIcon icon={imageOutline} style={{ fontSize: '32px', color: '#AAA' }} />
                    )}
                  </div>

                  <strong style={{ fontSize: '14px', textAlign: 'center', color: '#333' }}>{prod.nombre}</strong>
                  <span style={{ fontSize: '13px', color: '#2EB85C', fontWeight: 'bold', marginTop: '4px' }}>${parseFloat(prod.precio.toString()).toFixed(2)}</span>
                  <span style={{ fontSize: '11px', color: '#666' }}>Stock: {prod.stock}</span>
                  {prod.codigo_barras && (
                    <span style={{ fontSize: '10px', color: '#888', marginTop: '2px', fontFamily: 'monospace' }}>Cód: {prod.codigo_barras}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </IonContent>

      {/* MODAL EDITAR PRODUCTO */}
      <IonModal isOpen={!!productoEditar} onDidDismiss={cerrarModal}>
        <IonContent>
          <div style={{ padding: '24px' }}>
            <h3 style={{ color: '#8158B7', marginTop: 0, textAlign: 'center' }}>Editar Producto</h3>

            {/* Vista Previa / Carga de Imagen */}
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ width: '110px', height: '110px', margin: '0 auto 10px auto', borderRadius: '12px', border: '2px dashed #8158B7', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#F9F9F9' }}>
                {imagenBase64 ? (
                  <img src={imagenBase64} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <IonIcon icon={cameraOutline} style={{ fontSize: '40px', color: '#8158B7' }} />
                )}
              </div>
              <label style={{ backgroundColor: '#8158B7', color: 'white', padding: '6px 14px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                Cambiar Imagen
                <input type="file" accept="image/*" onChange={handleSeleccionarImagen} style={{ display: 'none' }} />
              </label>
            </div>

            {/* Formulario */}
            <label style={{ fontSize: '12px', color: '#666' }}>Nombre del Producto:</label>
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#666' }}>Precio ($):</label>
                <input type="number" value={precio} onChange={(e) => setPrecio(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#666' }}>Stock:</label>
                <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CCC', marginBottom: '12px' }} />
              </div>
            </div>

            {/* Campo Código de Barras + Escáner */}
            <label style={{ fontSize: '12px', color: '#666' }}>Código de Barras:</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input type="text" value={codigoBarras} onChange={(e) => setCodigoBarras(e.target.value)} placeholder="Ej: 750100000000" style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #CCC' }} />
              <button onClick={escaneandoCodigo ? stopScanner : startScanner} style={{ backgroundColor: escaneandoCodigo ? '#D32F2F' : '#8158B7', color: 'white', border: 'none', borderRadius: '8px', padding: '0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <IonIcon icon={escaneandoCodigo ? stopCircleOutline : barcodeOutline} style={{ fontSize: '20px' }} />
              </button>
            </div>

            {/* Visor del Escáner */}
            {escaneandoCodigo && (
              <div style={{ border: '2px solid #8158B7', borderRadius: '8px', overflow: 'hidden', marginBottom: '12px' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', height: '140px', objectFit: 'cover' }}
                />
              </div>
            )}

            {/* Botones de Acción */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={cerrarModal} style={{ flex: 1, backgroundColor: '#888', color: 'white', border: 'none', padding: '12px', borderRadius: '12px', fontWeight: 'bold' }}>Cancelar</button>
              <button 
                onClick={handleGuardarCambios} 
                disabled={guardando}
                style={{ 
                  flex: 1, 
                  backgroundColor: guardando ? '#AAA' : '#8158B7', 
                  color: 'white', 
                  border: 'none', 
                  padding: '12px', 
                  borderRadius: '12px', 
                  fontWeight: 'bold',
                  cursor: guardando ? 'not-allowed' : 'pointer'
                }}
              >
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </IonContent>
      </IonModal>
    </IonPage>
  );
};

export default CategoryProducts;