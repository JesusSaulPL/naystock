import React, { useState, useEffect } from 'react';
import { IonPage, IonContent, IonIcon, IonModal, useIonRouter } from '@ionic/react';
import { 
  arrowBackOutline, 
  notificationsOutline, 
  closeOutline, 
  addOutline, 
  removeOutline,
  barcodeOutline,
  addCircleOutline
} from 'ionicons/icons';
import { supabase } from '../supabaseClient'; // Conexión a Supabase

interface ProductoAlerta {
  id: number | string;
  nombre: string;
  existencia: number;
  imagen?: string;
}

export const Alertas: React.FC = () => {
  const router = useIonRouter();

  const [productosAlertas, setProductosAlertas] = useState<ProductoAlerta[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal Reabastecer
  const [productoSeleccionado, setProductoSeleccionado] = useState<ProductoAlerta | null>(null);
  const [cantidadAumentar, setCantidadAumentar] = useState<number>(1);
  const [modalReabastecer, setModalReabastecer] = useState<boolean>(false);
  const [procesandoReabastecimiento, setProcesandoReabastecimiento] = useState<boolean>(false);

  // Modal Info
  const [modalInfo, setModalInfo] = useState<boolean>(false);

  // Cargar productos con bajo inventario desde Supabase
  const cargarAlertas = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      // Consultar productos donde el stock sea menor o igual a 5 (ajusta el límite según tu criterio)
      const { data, error } = await supabase
        .from('productos')
        .select('id, nombre, stock, imagen')
        .lte('stock', 5)
        .order('stock', { ascending: true });

      if (error) {
        throw error;
      }

      if (data) {
        const mapeados: ProductoAlerta[] = data.map((prod) => ({
          id: prod.id,
          nombre: prod.nombre || 'Producto sin nombre',
          existencia: prod.stock ?? 0,
          imagen: prod.imagen || undefined
        }));
        setProductosAlertas(mapeados);
      }
    } catch (e: any) {
      console.error("Error al consultar alertas en Supabase:", e);
      setErrorMessage("No se pudo obtener la lista de alertas desde Supabase: " + (e.message || "Error desconocido"));
      setProductosAlertas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarAlertas();
  }, []);

  const abrirModalReabastecer = (prod: ProductoAlerta) => {
    setProductoSeleccionado(prod);
    setCantidadAumentar(1);
    setModalReabastecer(true);
  };

  const handleConfirmarReabastecer = async () => {
    if (!productoSeleccionado) return;

    setProcesandoReabastecimiento(true);

    try {
      const nuevoStock = productoSeleccionado.existencia + cantidadAumentar;

      const { error } = await supabase
        .from('productos')
        .update({ stock: nuevoStock })
        .eq('id', productoSeleccionado.id);

      if (error) {
        throw error;
      }

      setModalReabastecer(false);
      setProductoSeleccionado(null);
      cargarAlertas(); // Recargar la lista tras actualizar
    } catch (e: any) {
      console.error("Error al reabastecer en Supabase:", e);
      alert("Error al reabastecer: " + (e.message || "No se pudo actualizar el stock"));
    } finally {
      setProcesandoReabastecimiento(false);
    }
  };

  return (
    <IonPage style={{ backgroundColor: '#FFFFFF' }}>
      {/* Header Superior Morado */}
      <div style={{
        backgroundColor: '#8158B7',
        height: '65px',
        padding: '0 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <button 
          onClick={() => router.goBack()} 
          style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: 0 }}
        >
          <IonIcon icon={arrowBackOutline} style={{ fontSize: '28px' }} />
        </button>

        <span style={{ color: 'white', fontSize: '22px', fontWeight: 'bold' }}>Alertas</span>

        <button 
          onClick={() => setModalInfo(true)}
          style={{ 
            backgroundColor: '#B298DC', 
            border: 'none', 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            cursor: 'pointer' 
          }}
        >
          <IonIcon icon={notificationsOutline} style={{ fontSize: '22px', color: 'white' }} />
        </button>
      </div>

      {/* Contenido Principal */}
      <IonContent>
        <div style={{ padding: '20px 16px 80px 16px' }}>
          {loading ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '40px' }}>Consultando productos en la base de datos...</p>
          ) : errorMessage ? (
            <div style={{ textAlign: 'center', marginTop: '40px', padding: '16px', backgroundColor: '#FFEBEE', borderRadius: '12px', color: '#C62828' }}>
              <h4 style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>Error de Base de Datos</h4>
              <p style={{ fontSize: '13px', margin: 0 }}>{errorMessage}</p>
              <button 
                onClick={cargarAlertas} 
                style={{ marginTop: '12px', padding: '8px 16px', backgroundColor: '#C62828', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
              >
                Reintentar
              </button>
            </div>
          ) : productosAlertas.length === 0 ? (
            <div style={{ textAlign: 'center', marginTop: '60px', color: '#888' }}>
              <h3 style={{ fontWeight: 'bold', color: '#555' }}>¡Sin alertas pendientes!</h3>
              <p>No tienes productos registrados con bajo inventario en tu base de datos.</p>
            </div>
          ) : (
            productosAlertas.map((prod) => (
              <div 
                key={prod.id}
                style={{
                  backgroundColor: '#F5EFE6',
                  borderRadius: '16px',
                  padding: '12px 16px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                }}
              >
                {/* Cuadro de Imagen */}
                <div style={{
                  width: '70px',
                  height: '70px',
                  backgroundColor: '#EAE3D9',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#666',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  flexShrink: 0,
                  overflow: 'hidden'
                }}>
                  {prod.imagen ? (
                    <img src={prod.imagen} alt={prod.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    'Imagen'
                  )}
                </div>

                {/* Info del Producto Real */}
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 'bold', color: '#222' }}>
                    {prod.nombre}
                  </h3>
                  <div style={{ color: '#E53935', fontSize: '12px', fontWeight: 'bold' }}>
                    Existencia actual:
                  </div>
                  <div style={{ color: '#E53935', fontSize: '13px', fontWeight: 'bold' }}>
                    "{prod.existencia}"
                  </div>
                </div>

                {/* Botón Reabastecer */}
                <button
                  onClick={() => abrirModalReabastecer(prod)}
                  style={{
                    backgroundColor: '#43A047',
                    color: 'white',
                    border: 'none',
                    borderRadius: '20px',
                    padding: '8px 16px',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                    alignSelf: 'flex-end'
                  }}
                >
                  Reabastecer
                </button>
              </div>
            ))
          )}
        </div>
      </IonContent>

      {/* MODAL REABASTECER */}
      <IonModal 
        isOpen={modalReabastecer} 
        onDidDismiss={() => setModalReabastecer(false)}
        style={{ '--background': 'transparent' }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.4)',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#66BB6A',
            borderRadius: '20px',
            padding: '24px 20px',
            width: '100%',
            maxWidth: '300px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
            color: 'white'
          }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '26px', fontWeight: 'bold' }}>Reabastecer</h2>
            
            <p style={{ margin: '0 0 20px 0', fontSize: '15px', fontWeight: 'bold' }}>
              "{productoSeleccionado?.nombre}"
            </p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '24px' }}>
              <button
                onClick={() => setCantidadAumentar(prev => Math.max(1, prev - 1))}
                style={{
                  backgroundColor: '#388E3C',
                  border: 'none',
                  borderRadius: '12px',
                  width: '45px',
                  height: '45px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                <IonIcon icon={removeOutline} style={{ fontSize: '24px' }} />
              </button>

              <input
                type="number"
                value={cantidadAumentar}
                onChange={(e) => setCantidadAumentar(Math.max(1, parseInt(e.target.value) || 1))}
                style={{
                  width: '70px',
                  height: '45px',
                  backgroundColor: '#E0E0E0',
                  border: 'none',
                  borderRadius: '10px',
                  textAlign: 'center',
                  fontSize: '20px',
                  fontWeight: 'bold',
                  color: '#333'
                }}
              />

              <button
                onClick={() => setCantidadAumentar(prev => prev + 1)}
                style={{
                  backgroundColor: '#1B5E20',
                  border: 'none',
                  borderRadius: '12px',
                  width: '45px',
                  height: '45px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                <IonIcon icon={addOutline} style={{ fontSize: '24px' }} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <button
                onClick={() => setModalReabastecer(false)}
                disabled={procesandoReabastecimiento}
                style={{
                  backgroundColor: '#81C784',
                  color: '#1B5E20',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '10px 0',
                  flex: 1,
                  fontWeight: 'bold',
                  fontSize: '15px',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>

              <button
                onClick={handleConfirmarReabastecer}
                disabled={procesandoReabastecimiento}
                style={{
                  backgroundColor: '#1B5E20',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '10px 0',
                  flex: 1,
                  fontWeight: 'bold',
                  fontSize: '15px',
                  cursor: procesandoReabastecimiento ? 'wait' : 'pointer'
                }}
              >
                {procesandoReabastecimiento ? 'Guardando...' : 'Agregar'}
              </button>
            </div>
          </div>
        </div>
      </IonModal>

      {/* MODAL INFORMATIVO */}
      <IonModal 
        isOpen={modalInfo} 
        onDidDismiss={() => setModalInfo(false)}
        style={{ '--background': 'transparent' }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.4)',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#D1C4E9',
            borderRadius: '24px',
            padding: '24px 20px',
            width: '100%',
            maxWidth: '300px',
            textAlign: 'center',
            position: 'relative',
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
            color: '#333'
          }}>
            <button
              onClick={() => setModalInfo(false)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#000'
              }}
            >
              <IonIcon icon={closeOutline} style={{ fontSize: '28px' }} />
            </button>

            <h3 style={{ margin: '10px 0 16px 0', fontSize: '18px', fontWeight: 'bold' }}>
              ¿Cómo funcionan las alertas?
            </h3>

            <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#444', margin: '0', textAlign: 'center' }}>
              "Esta pantalla muestra automáticamente productos con existencias iguales o menores a 5 unidades. 
              Presiona <strong>'Reabastecer'</strong> para aumentar el stock y quitar el producto de esta lista."
            </p>
          </div>
        </div>
      </IonModal>

      {/* Navegación Inferior */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '70px',
        backgroundColor: '#FFFFFF',
        borderTop: '1px solid #E0E0E0',
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        zIndex: 10
      }}>
        <button 
          onClick={() => router.push('/ventas')}
          style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', cursor: 'pointer' }}
        >
          <div style={{ backgroundColor: '#FF8A80', borderRadius: '50%', padding: '8px', display: 'flex' }}>
            <IonIcon icon={barcodeOutline} style={{ fontSize: '22px', color: 'white' }} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#333' }}>Ventas</span>
        </button>

        <button 
          onClick={() => {}}
          style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', cursor: 'pointer' }}
        >
          <div style={{ backgroundColor: '#00695C', borderRadius: '50%', padding: '8px', display: 'flex' }}>
            <IonIcon icon={notificationsOutline} style={{ fontSize: '22px', color: 'white' }} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#00695C' }}>Alertas</span>
        </button>

        <button 
          onClick={() => router.push('/agregar')}
          style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', cursor: 'pointer' }}
        >
          <div style={{ backgroundColor: '#4A148C', borderRadius: '50%', padding: '8px', display: 'flex' }}>
            <IonIcon icon={addCircleOutline} style={{ fontSize: '22px', color: 'white' }} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#333' }}>Agregar</span>
        </button>
      </div>
    </IonPage>
  );
};

export default Alertas;