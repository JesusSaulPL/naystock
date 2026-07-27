import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient'; // Conexión a Supabase
import { 
  IonPage, 
  IonContent, 
  IonMenu, 
  IonList, 
  IonItem, 
  IonLabel, 
  IonMenuToggle, 
  IonIcon,
  useIonRouter,
  useIonViewWillEnter
} from '@ionic/react';
import { 
  menuOutline, 
  logOutOutline, 
  cameraOutline, 
  personCircleOutline,
  searchOutline,
  barcodeOutline,
  closeCircleOutline,
  stopCircleOutline
} from 'ionicons/icons';
import { BrowserMultiFormatReader } from '@zxing/library';

interface Category {
  id: string;
  name: string;
  iconUrl: string;
}

interface Producto {
  id: number | string;
  nombre: string;
  precio: number;
  stock: number;
  codigo_barras?: string;
}

const CATEGORIES: Category[] = [
  { id: 'lacteos', name: 'LÁCTEOS', iconUrl: 'https://cdn-icons-png.flaticon.com/512/3050/3050158.png' },
  { id: 'bebidas', name: 'BEBIDAS', iconUrl: 'https://cdn-icons-png.flaticon.com/512/2405/2405479.png' },
  { id: 'limpieza', name: 'LIMPIEZA', iconUrl: 'https://cdn-icons-png.flaticon.com/512/995/995053.png' },
  { id: 'higiene', name: 'HIGIENE', iconUrl: 'https://cdn-icons-png.flaticon.com/512/2913/2913520.png' },
  { id: 'granos', name: 'GRANOS', iconUrl: 'https://cdn-icons-png.flaticon.com/512/751/751621.png' },
  { id: 'despensa', name: 'DESPENSA', iconUrl: 'https://cdn-icons-png.flaticon.com/512/3082/3082060.png' }
];

export const Home: React.FC = () => {
  const router = useIonRouter();
  
  const [username, setUsername] = useState<string>('Usuario');
  const [userId, setUserId] = useState<string | number | null>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  // Estados para Búsqueda y Escáner
  const [queryBusqueda, setQueryBusqueda] = useState<string>('');
  const [resultados, setResultados] = useState<Producto[]>([]);
  const [buscando, setBuscando] = useState<boolean>(false);
  const [scanning, setScanning] = useState<boolean>(false);

  // Lector de Cámara
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useIonViewWillEnter(() => {
    cargarDatosUsuario();
    if (queryBusqueda.trim()) {
      ejecutarBusqueda(queryBusqueda);
    }
  });

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const cargarDatosUsuario = async () => {
    const rawUserData = localStorage.getItem('userData');
    if (rawUserData) {
      try {
        const parsedData = JSON.parse(rawUserData);
        // Prioriza 'nombre_completo' según la estructura SQL
        setUsername(parsedData.nombre_completo || parsedData.nombre || 'Usuario');
        setUserId(parsedData.id);

        if (parsedData.id) {
          // Obtener foto de perfil desde Supabase (tabla 'usuarios')
          const { data, error } = await supabase
            .from('usuarios')
            .select('foto_perfil')
            .eq('id', parsedData.id)
            .maybeSingle();

          if (data && data.foto_perfil) {
            setProfileImage(data.foto_perfil);
          }
        }
      } catch (e) {
        console.error("Error al leer datos de usuario", e);
      }
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && userId) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        setProfileImage(base64String);

        try {
          // Actualizar foto de perfil directamente en Supabase
          const { error } = await supabase
            .from('usuarios')
            .update({ foto_perfil: base64String })
            .eq('id', userId);
          
          if (error) {
            alert("Error al actualizar foto: " + error.message);
          } else {
            alert("¡Foto de perfil actualizada!");
          }
        } catch (error) {
          console.error("Error conectando a Supabase:", error);
          alert("Error de conexión con la base de datos.");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    router.push('/login', 'root', 'replace');
  };

  // --- LÓGICA DE BÚSQUEDA EN SUPABASE ---
  const ejecutarBusqueda = async (texto: string) => {
    const term = texto.trim();
    setQueryBusqueda(texto);

    if (!term) {
      setResultados([]);
      return;
    }

    setBuscando(true);
    try {
      const { data, error } = await supabase
        .from('productos')
        .select('id, nombre, precio, stock, codigo_barras')
        .or(`nombre.ilike.%${term}%,codigo_barras.ilike.%${term}%`);

      if (error) {
        console.error("Error al buscar en Supabase:", error.message);
        setResultados([]);
      } else {
        setResultados(data || []);
      }
    } catch (error) {
      console.error("Error al buscar productos:", error);
    } finally {
      setBuscando(false);
    }
  };

  // --- ESCÁNER DE CÁMARA ---
  const toggleCameraScanner = () => {
    if (scanning) {
      stopScanner();
    } else {
      startScanner();
    }
  };

  const startScanner = async () => {
    setScanning(true);
    codeReaderRef.current = new BrowserMultiFormatReader();

    setTimeout(async () => {
      try {
        if (videoRef.current) {
          if (codeReaderRef.current) {
            await codeReaderRef.current.decodeFromConstraints(
              { video: { facingMode: 'environment' } },
              videoRef.current,
              (result: any) => {
                if (result) {
                  const text = result.getText();
                  ejecutarBusqueda(text);
                  stopScanner();
                }
              }
            );
          } else {
            setScanning(false);
          }
        }
      } catch (err) {
        console.error("Error al acceder a la cámara:", err);
        alert("No se pudo acceder a la cámara.");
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

  const limpiarBusqueda = () => {
    setQueryBusqueda('');
    setResultados([]);
    stopScanner();
  };

  return (
    <>
      <IonMenu contentId="main-content">
        <div style={{ backgroundColor: '#8158B7', padding: '16px', color: '#fff', fontWeight: 'bold' }}>
          Perfil de Usuario
        </div>
        <IonContent>
          <div style={{ padding: '24px 16px', textAlign: 'center', borderBottom: '1px solid #eee' }}>
            <div style={{ position: 'relative', width: '90px', height: '90px', margin: '0 auto 12px auto' }}>
              {profileImage ? (
                <img 
                  src={profileImage} 
                  alt="Perfil" 
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '3px solid #8158B7' }} 
                />
              ) : (
                <IonIcon icon={personCircleOutline} style={{ fontSize: '90px', color: '#8158B7' }} />
              )}
              
              <label 
                htmlFor="photo-input" 
                style={{
                  position: 'absolute',
                  bottom: '0',
                  right: '0',
                  backgroundColor: '#8158B7',
                  borderRadius: '50%',
                  width: '30px',
                  height: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: '2px solid white'
                }}
              >
                <IonIcon icon={cameraOutline} style={{ color: 'white', fontSize: '16px' }} />
              </label>
              <input 
                id="photo-input" 
                type="file" 
                accept="image/*" 
                onChange={handleImageUpload} 
                style={{ display: 'none' }} 
              />
            </div>

            <h3 style={{ fontWeight: '800', margin: '4px 0 0 0', color: '#333', fontSize: '18px' }}>
              {username}
            </h3>
            <p style={{ fontSize: '12px', color: '#777', margin: '2px 0 0 0' }}>Administrador</p>
          </div>

          <IonList>
            <IonMenuToggle autoHide={false}>
              <IonItem button onClick={handleLogout} lines="none">
                <IonIcon slot="start" icon={logOutOutline} style={{ color: '#d32f2f' }} />
                <IonLabel style={{ color: '#d32f2f', fontWeight: 'bold' }}>Cerrar Sesión</IonLabel>
              </IonItem>
            </IonMenuToggle>
          </IonList>
        </IonContent>
      </IonMenu>

      <IonPage id="main-content" style={{ backgroundColor: '#FFFFFF' }}>
        {/* Header Superior */}
        <div style={{
          backgroundColor: '#8158B7',
          paddingTop: 'env(safe-area-inset-top)',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <div style={{
            height: '70px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 20px'
          }}>
            <span style={{ color: '#FFFFFF', fontSize: '28px', fontWeight: '800', fontFamily: 'sans-serif' }}>
              NayStock
            </span>
            <IonMenuToggle>
              <button style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                <IonIcon icon={menuOutline} style={{ fontSize: '32px', color: '#FFFFFF' }} />
              </button>
            </IonMenuToggle>
          </div>
        </div>

        <IonContent>
          {/* BARRA DE BÚSQUEDA Y ESCÁNER */}
          <div style={{ padding: '16px 20px 8px 20px', maxWidth: '400px', margin: '0 auto' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#F2EFFA',
              borderRadius: '16px',
              padding: '6px 12px',
              border: '1.5px solid #8158B7'
            }}>
              <IonIcon icon={searchOutline} style={{ fontSize: '20px', color: '#8158B7', marginRight: '8px' }} />
              
              <input
                type="text"
                placeholder="Buscar por nombre o código..."
                value={queryBusqueda}
                onChange={(e) => ejecutarBusqueda(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  width: '100%',
                  fontSize: '14px',
                  color: '#333'
                }}
              />

              {queryBusqueda && (
                <button onClick={limpiarBusqueda} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px' }}>
                  <IonIcon icon={closeCircleOutline} style={{ fontSize: '18px', color: '#888' }} />
                </button>
              )}

              <button 
                onClick={toggleCameraScanner}
                style={{ background: 'none', border: 'none', cursor: 'pointer', paddingLeft: '8px', borderLeft: '1px solid #CCC' }}
              >
                <IonIcon icon={scanning ? stopCircleOutline : barcodeOutline} style={{ fontSize: '22px', color: scanning ? '#D32F2F' : '#8158B7' }} />
              </button>
            </div>

            {/* Recuadro de Cámara */}
            {scanning && (
              <div style={{ marginTop: '12px', borderRadius: '12px', overflow: 'hidden', border: '2px dashed #8158B7', position: 'relative' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', height: '140px', objectFit: 'cover' }}
                />
                <button
                  onClick={stopScanner}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '4px 8px',
                    fontSize: '11px'
                  }}
                >
                  Cerrar Cámara
                </button>
              </div>
            )}
          </div>

          {/* RESULTADOS DE BÚSQUEDA O CATEGORÍAS */}
          {queryBusqueda.trim().length > 0 ? (
            <div style={{ padding: '8px 20px 24px 20px', maxWidth: '400px', margin: '0 auto' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 'bold', color: '#555', marginBottom: '12px' }}>
                {buscando ? 'Buscando en Supabase...' : `Resultados (${resultados.length})`}
              </h4>

              {resultados.length === 0 && !buscando ? (
                <div style={{ textAlign: 'center', color: '#888', marginTop: '30px' }}>
                  No se encontraron productos registrados.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {resultados.map((prod) => (
                    <div
                      key={prod.id}
                      style={{
                        backgroundColor: '#FAFAFA',
                        borderRadius: '14px',
                        padding: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        border: '1px solid #E2D9F3',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '15px', color: '#222', display: 'block' }}>{prod.nombre}</strong>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          Código: {prod.codigo_barras || 'N/A'}
                        </span>
                        <div style={{ fontSize: '12px', color: prod.stock > 0 ? '#2EB85C' : '#D32F2F', fontWeight: 'bold', marginTop: '2px' }}>
                          Stock: {prod.stock} piezas
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '16px', fontWeight: '800', color: '#8158B7' }}>
                          ${parseFloat(String(prod.precio)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '20px',
              padding: '16px 20px 24px 20px',
              maxWidth: '400px',
              margin: '0 auto'
            }}>
              {CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => router.push(`/category/${cat.id}`)}
                  style={{
                    backgroundColor: 'rgba(166, 105, 189, 0.35)',
                    borderRadius: '24px',
                    height: '140px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '12px',
                    boxSizing: 'border-box',
                    cursor: 'pointer'
                  }}
                >
                  <img
                    src={cat.iconUrl}
                    alt={cat.name}
                    style={{ width: '65px', height: '65px', objectFit: 'contain', marginBottom: '8px' }}
                  />
                  <span style={{ fontFamily: 'sans-serif', fontWeight: '800', fontSize: '13px', color: '#000000', letterSpacing: '0.5px' }}>
                    {cat.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </IonContent>

        {/* Footer Navigation */}
        <div style={{
          backgroundColor: 'rgba(217, 217, 217, 0.85)',
          height: '75px',
          width: '100%',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          borderTop: '1px solid #ccc'
        }}>
          <div onClick={() => router.push('/ventas')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
            <div style={{ width: '42px', height: '42px', backgroundColor: '#E55353', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1M18 8l-1 1M6 8l1 1M12 20v-7m0 0l-3 3m3-3l3 3" />
              </svg>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#000', marginTop: '2px' }}>Ventas</span>
          </div>

          <div onClick={() => router.push('/alertas')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
            <div style={{ width: '42px', height: '42px', backgroundColor: '#2EB85C', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v1.341C7.67 7.165 6 9.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#000', marginTop: '2px' }}>Alertas</span>
          </div>

          <div onClick={() => router.push('/agregar')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
            <div style={{ width: '42px', height: '42px', backgroundColor: '#3C4B64', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#000', marginTop: '2px' }}>Agregar</span>
          </div>
        </div>
      </IonPage>
    </>
  );
};

export default Home;