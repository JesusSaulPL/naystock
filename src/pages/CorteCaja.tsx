import React, { useEffect, useState } from 'react';
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/react';
import { arrowBackOutline } from 'ionicons/icons';
import { supabase } from '../supabaseClient'; // Conexión a Supabase

interface ProductoVendido {
  producto_nombre: string;
  cantidad: number;
  precio_unitario: number;
}

export const CorteCaja: React.FC = () => {
  const router = useIonRouter();
  const [numVentas, setNumVentas] = useState(0);
  const [totalVentas, setTotalVentas] = useState(0);
  const [productos, setProductos] = useState<ProductoVendido[]>([]);
  const [cargando, setCargando] = useState(true);

  const fondoInicial = 100;

  useEffect(() => {
    fetchCorte();
  }, []);

  // Función para obtener la fecha de inicio del día en formato local YYYY-MM-DD T00:00:00
  const getInicioHoyISO = () => {
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    return `${año}-${mes}-${dia}T00:00:00`;
  };

  const fetchCorte = async () => {
    setCargando(true);
    try {
      const hoyInicio = getInicioHoyISO();

      // 1. Obtener las ventas del día
      const { data: ventasData, error: ventasError } = await supabase
        .from('ventas')
        .select('id, total')
        .gte('fecha', hoyInicio);

      if (ventasError) throw ventasError;

      if (!ventasData || ventasData.length === 0) {
        setNumVentas(0);
        setTotalVentas(0);
        setProductos([]);
        return;
      }

      const cantidadVentas = ventasData.length;
      const sumaTotal = ventasData.reduce((acc, v) => acc + (Number(v.total) || 0), 0);

      setNumVentas(cantidadVentas);
      setTotalVentas(sumaTotal);

      const idsVentas = ventasData.map((v) => v.id);

      // 2. Traer todos los detalles de las ventas (pedimos * para asegurar que no falte ninguna columna)
      const { data: detallesData, error: detallesError } = await supabase
        .from('detalle_ventas')
        .select('*')
        .in('venta_id', idsVentas);

      if (detallesError) throw detallesError;

      console.log('Datos recibidos de detalle_ventas:', detallesData); // Revisa la consola si sigue fallando

      // 3. Agrupar productos
      const mapaProductos: { [key: string]: ProductoVendido } = {};

      detallesData?.forEach((item: any) => {
        // Buscamos el nombre en varios nombres comunes de columna por si acaso
        const nombre = 
          item.producto_nombre || 
          item.nombre_producto || 
          item.nombre || 
          item.producto || 
          'Producto sin nombre';

        const cant = Number(item.cantidad) || 0;
        const precio = Number(item.precio_unitario) || Number(item.precio) || 0;

        if (mapaProductos[nombre]) {
          mapaProductos[nombre].cantidad += cant;
        } else {
          mapaProductos[nombre] = {
            producto_nombre: nombre,
            cantidad: cant,
            precio_unitario: precio
          };
        }
      });

      setProductos(Object.values(mapaProductos));
    } catch (e) {
      console.error('Error al obtener el corte de caja:', e);
      setProductos([]);
      setNumVentas(0);
      setTotalVentas(0);
    } finally {
      setCargando(false);
    }
  };

  return (
    <IonPage style={{ backgroundColor: '#FFFFFF' }}>
      {/* Header Superior */}
      <div style={{ backgroundColor: '#8158B7', height: '65px', padding: '0 20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
        <button 
          onClick={() => router.goBack()} 
          style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        >
          <IonIcon icon={arrowBackOutline} style={{ fontSize: '28px' }} />
        </button>
        <span style={{ color: 'white', fontSize: '22px', fontWeight: 'bold' }}>Corte de caja</span>
      </div>

      <IonContent style={{ padding: '16px' }}>
        <div style={{ padding: '16px' }}>
          
          {/* Tarjetas Informativas Superior */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ background: '#E8F5E9', padding: '10px', borderRadius: '8px' }}>
              <div style={{ fontSize: '10px', color: '#666' }}>FONDO INICIAL</div>
              <strong>${fondoInicial.toFixed(2)}</strong>
            </div>
            <div style={{ background: '#E8F5E9', padding: '10px', borderRadius: '8px' }}>
              <div style={{ fontSize: '10px', color: '#666' }}>TOTAL EN VENTA</div>
              <strong>${totalVentas.toFixed(2)}</strong>
            </div>
            <div style={{ background: '#E8F5E9', padding: '10px', borderRadius: '8px' }}>
              <div style={{ fontSize: '10px', color: '#666' }}>TOTAL EN CAJA</div>
              <strong>${(totalVentas + fondoInicial).toFixed(2)}</strong>
            </div>
          </div>

          <h4 style={{ borderBottom: '1px solid #ccc', paddingBottom: '6px', color: '#5E3894', fontWeight: 'bold' }}>
            Productos vendidos hoy
          </h4>
          
          <div style={{ minHeight: '200px' }}>
            {cargando ? (
              <p style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>Cargando resumen del día...</p>
            ) : productos.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#888', marginTop: '20px' }}>No hay ventas registradas el día de hoy.</p>
            ) : (
              productos.map((prod, i) => (
                <div 
                  key={i} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '10px 0', 
                    borderBottom: '1px solid #eee' 
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 'bold', color: '#333' }}>
                      {prod.producto_nombre}
                    </span>
                    <span style={{ fontSize: '12px', color: '#666' }}>
                      {prod.cantidad} {prod.cantidad === 1 ? 'unidad' : 'unidades'} x ${prod.precio_unitario.toFixed(2)}
                    </span>
                  </div>
                  <strong style={{ color: '#5E3894', fontSize: '15px' }}>
                    ${(prod.cantidad * prod.precio_unitario).toFixed(2)}
                  </strong>
                </div>
              ))
            )}
          </div>

          <div style={{ textAlign: 'center', margin: '20px 0', fontWeight: 'bold', color: '#8158B7', fontSize: '16px' }}>
            No. Ventas: {numVentas}
          </div>

          <button
            onClick={() => window.print()}
            style={{ width: '100%', backgroundColor: '#8158B7', color: 'white', border: 'none', borderRadius: '20px', padding: '12px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            Descargar corte de caja
          </button>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default CorteCaja;