import React, { useState, useEffect, useRef } from 'react';
import { IonPage, IonContent, IonIcon, IonModal, useIonRouter } from '@ionic/react';
import { 
  trashOutline, 
  checkmarkCircleOutline, 
  cameraOutline, 
  stopCircleOutline, 
  arrowBackOutline,
  addOutline,
  removeOutline,
  warningOutline,
  barcodeOutline,
  searchOutline
} from 'ionicons/icons';
import { BrowserMultiFormatReader } from '@zxing/library';
import { supabase } from '../supabaseClient';

interface CartItem {
  id: number | string;
  isCustom?: boolean;
  nombre: string;
  precio: number;
  cantidad: number;
  stockDisponible?: number;
}

export const Ventas: React.FC = () => {
  const router = useIonRouter();

  const [carrito, setCarrito] = useState<CartItem[]>([]);
  const [scanning, setScanning] = useState<boolean>(false);
  const [scannedCode, setScannedCode] = useState<string>('');
  const [codigoManual, setCodigoManual] = useState<string>('');

  // Modales
  const [modalTipo, setModalTipo] = useState<'Numpad' | 'ConfirmarPago' | 'Finalizado' | 'AlertaStock' | null>(null);
  const [categoriaSel, setCategoriaSel] = useState<string>('');
  
  // Teclado numérico
  const [montoIngresado, setMontoIngresado] = useState<string>('');
  const [codigoIngresado, setCodigoIngresado] = useState<string>('');

  // Pago
  const [pagoCon, setPagoCon] = useState<string>('');
  const [procesandoVenta, setProcesandoVenta] = useState<boolean>(false);

  // Alerta de Stock
  const [itemPendiente, setItemPendiente] = useState<{
    id: number | string;
    isCustom?: boolean;
    nombre: string;
    precio: number;
    nuevaCantidad: number;
    stock: number;
  } | null>(null);

  // Lector de Cámara
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  const totalCarrito = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const pagoNumerico = parseFloat(pagoCon) || 0;
  const cambioCalculado = pagoNumerico > totalCarrito ? pagoNumerico - totalCarrito : 0;

  // Manejo de Cámara
  const stopScanner = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
      codeReaderRef.current = null;
    }
    setScanning(false);
  };

  const startScanner = async () => {
    stopScanner(); // Asegurar limpieza previa
    setScanning(true);
    const codeReader = new BrowserMultiFormatReader();
    codeReaderRef.current = codeReader;

    try {
      await new Promise((res) => setTimeout(res, 200)); // Esperar render de video
      if (videoRef.current) {
        await codeReader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          videoRef.current,
          (result) => {
            if (result) {
              const text = result.getText();
              setScannedCode(text);
              buscarYAgregarProducto(text);
              stopScanner();
            }
          }
        );
      }
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      alert("No se pudo acceder a la cámara. Revisa los permisos.");
      stopScanner();
    }
  };

  const toggleCameraScanner = () => {
    if (scanning) stopScanner();
    else startScanner();
  };

  // Buscar Producto en Supabase
  const buscarYAgregarProducto = async (codigo: string) => {
    const codLimpio = codigo.trim();
    if (!codLimpio) return;

    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('codigo_barras', codLimpio)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          alert(`El código "${codLimpio}" no existe en el catálogo.`);
        } else {
          alert("Error de conexión al buscar el producto.");
        }
        return;
      }

      if (data) {
        const id = data.id;
        const nombre = data.nombre || 'Producto sin nombre';
        const precio = parseFloat(data.precio) || 0;
        const stockActual = parseInt(data.stock ?? 0, 10);

        procesarIntentoAgregar(id, nombre, precio, stockActual, 1, false);
        setCodigoManual('');
      }
    } catch (e) {
      console.error("Error en la consulta:", e);
      alert("Error inesperado al buscar producto.");
    }
  };

  const handleBuscarManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    buscarYAgregarProducto(codigoManual);
  };

  const procesarIntentoAgregar = (
    id: number | string, 
    nombre: string, 
    precio: number, 
    stock: number, 
    cantidadAumentar = 1,
    isCustom = false
  ) => {
    const itemEnCarrito = carrito.find(item => item.id === id);
    const cantidadActual = itemEnCarrito ? itemEnCarrito.cantidad : 0;
    const nuevaCantidad = cantidadActual + cantidadAumentar;

    if (!isCustom && nuevaCantidad > stock) {
      setItemPendiente({ id, isCustom, nombre, precio, nuevaCantidad, stock });
      setModalTipo('AlertaStock');
    } else {
      forzarAgregarAlCarrito(id, nombre, precio, nuevaCantidad, stock, isCustom);
    }
  };

  const forzarAgregarAlCarrito = (
    id: number | string, 
    nombre: string, 
    precio: number, 
    nuevaCantidad: number, 
    stock: number,
    isCustom = false
  ) => {
    setCarrito((prev) => {
      const index = prev.findIndex((item) => item.id === id);
      if (index > -1) {
        const nuevo = [...prev];
        nuevo[index].cantidad = nuevaCantidad;
        return nuevo;
      }
      return [...prev, { id, isCustom, nombre, precio, cantidad: nuevaCantidad, stockDisponible: stock }];
    });
  };

  const cambiarCantidadDirecta = (idx: number, delta: number) => {
    const item = carrito[idx];
    const nuevaCantidad = item.cantidad + delta;

    if (nuevaCantidad <= 0) {
      handleEliminarItem(idx);
      return;
    }

    const stock = item.stockDisponible ?? 999;
    if (!item.isCustom && delta > 0 && nuevaCantidad > stock) {
      setItemPendiente({
        id: item.id,
        isCustom: item.isCustom,
        nombre: item.nombre,
        precio: item.precio,
        nuevaCantidad,
        stock
      });
      setModalTipo('AlertaStock');
    } else {
      const nuevo = [...carrito];
      nuevo[idx].cantidad = nuevaCantidad;
      setCarrito(nuevo);
    }
  };

  const handleNumpadPress = (val: string) => {
    if (val === 'C') {
      setMontoIngresado('');
      setCodigoIngresado('');
    } else {
      if (categoriaSel === 'TECLEAR CODIGO') {
        setCodigoIngresado((prev) => prev + val);
      } else {
        if (val === '.' && montoIngresado.includes('.')) return;
        setMontoIngresado((prev) => prev + val);
      }
    }
  };

  const handleAgregarDesdeNumpad = () => {
    if (categoriaSel === 'TECLEAR CODIGO') {
      if (!codigoIngresado) return;
      buscarYAgregarProducto(codigoIngresado);
    } else {
      const precio = parseFloat(montoIngresado);
      if (!precio || precio <= 0) return;
      
      const customId = `custom_${categoriaSel}_${Date.now()}`;
      procesarIntentoAgregar(customId, categoriaSel, precio, 999, 1, true);
    }

    setMontoIngresado('');
    setCodigoIngresado('');
    setModalTipo(null);
  };

  const handleEliminarItem = (index: number) => {
    setCarrito((prev) => prev.filter((_, i) => i !== index));
  };

  // Guardar Venta
  const handleConfirmarCobro = async () => {
    if (isNaN(pagoNumerico) || pagoNumerico < totalCarrito) {
      alert("El pago ingresado es inferior al total.");
      return;
    }

    setProcesandoVenta(true);

    try {
      // 1. Insertar Venta
      const { data: ventaData, error: ventaError } = await supabase
        .from('ventas')
        .insert([{ total: totalCarrito, cambio: cambioCalculado }])
        .select('id')
        .single();

      if (ventaError) throw ventaError;

      // 2. Insertar Detalle coincidiendo exactamente con tu esquema SQL
      const detalles = carrito.map((item) => ({
        venta_id: ventaData.id,
        producto_nombre: item.nombre,
        cantidad: item.cantidad,
        precio_unitario: item.precio,
        subtotal: item.precio * item.cantidad
      }));

      const { error: detalleError } = await supabase
        .from('detalle_ventas')
        .insert(detalles);

      if (detalleError) throw detalleError;

      // 3. Actualizar Inventarios
      const updatesStock = carrito
        .filter((item) => typeof item.id === 'number' && !item.isCustom)
        .map((item) => {
          const nuevoStock = Math.max(0, (item.stockDisponible ?? 0) - item.cantidad);
          return supabase
            .from('productos')
            .update({ stock: nuevoStock })
            .eq('id', item.id);
        });

      await Promise.all(updatesStock);
      setModalTipo('Finalizado');
    } catch (e: any) {
      console.error("Error al procesar venta:", e);
      alert("No se pudo completar la venta: " + (e.message || "Error de red"));
    } finally {
      setProcesandoVenta(false);
    }
  };

  const handleCerrarTodo = () => {
    setCarrito([]);
    setPagoCon('');
    setModalTipo(null);
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  return (
    <IonPage style={{ backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#8158B7', paddingTop: 'env(safe-area-inset-top)', width: '100%' }}>
        <div style={{ height: '65px', padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => { stopScanner(); router.goBack(); }}
              style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
            >
              <IonIcon icon={arrowBackOutline} style={{ fontSize: '28px' }} />
            </button>
            <span style={{ color: 'white', fontSize: '22px', fontWeight: 'bold' }}>Ventas</span>
          </div>

          <button 
            onClick={() => { stopScanner(); router.push('/corte'); }}
            style={{ background: '#5E3894', border: 'none', color: 'white', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>
            Corte de caja
          </button>
        </div>
      </div>

      <IonContent>
        <div style={{ padding: '16px' }}>
          
          {/* Búsqueda Manual */}
          <form onSubmit={handleBuscarManualSubmit} style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <IonIcon 
                  icon={barcodeOutline} 
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#8158B7', fontSize: '20px' }} 
                />
                <input
                  type="text"
                  placeholder="Escribir código de producto..."
                  value={codigoManual}
                  onChange={(e) => setCodigoManual(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 10px 10px 40px',
                    borderRadius: '12px',
                    border: '2px solid #8158B7',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box',
                    backgroundColor: '#FAFAFA'
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  backgroundColor: '#8158B7',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                <IonIcon icon={searchOutline} style={{ fontSize: '18px' }} />
                Buscar
              </button>
            </div>
          </form>

          {/* Visor de Cámara */}
          <div style={{ 
            backgroundColor: '#F0E8F8', 
            border: '2px dashed #8158B7', 
            borderRadius: '16px', 
            minHeight: '120px', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            marginBottom: '16px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <video 
              ref={videoRef} 
              autoPlay
              playsInline
              muted
              style={{
                width: '100%', 
                height: '120px', 
                objectFit: 'cover', 
                display: scanning ? 'block' : 'none' 
              }} 
            />

            {!scanning && (
              <div style={{ textAlign: 'center', padding: '10px' }}>
                <span style={{ fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '2px', fontSize: '12px' }}>Último Escaneo</span>
                <div style={{ fontFamily: 'monospace', letterSpacing: '3px', fontSize: '16px', fontWeight: 'bold', color: '#333' }}>
                  {scannedCode || '||||||| ||| ||||'}
                </div>
              </div>
            )}

            <button
              onClick={toggleCameraScanner}
              style={{
                marginTop: scanning ? '0' : '4px',
                position: scanning ? 'absolute' : 'relative',
                bottom: scanning ? '10px' : 'auto',
                backgroundColor: scanning ? '#D32F2F' : '#8158B7',
                color: 'white',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
              }}
            >
              <IonIcon icon={scanning ? stopCircleOutline : cameraOutline} style={{ fontSize: '16px' }} />
              {scanning ? 'Detener Cámara' : 'Abrir Cámara'}
            </button>
          </div>

          {/* Lista Carrito */}
          <div style={{ backgroundColor: '#F9F8FD', borderRadius: '16px', padding: '12px', minHeight: '180px', border: '1px solid #E2D9F3' }}>
            <h4 style={{ margin: '0 0 10px 0', color: '#5E3894', borderBottom: '1px solid #D1C4E9', paddingBottom: '6px', fontWeight: 'bold' }}>
              Carrito
            </h4>
            
            {carrito.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#888', marginTop: '40px' }}>No hay productos en el carrito</p>
            ) : (
              carrito.map((item, idx) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid #EFEFEF', paddingBottom: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: '14px', color: '#222' }}>{item.nombre}</strong>
                    <div style={{ fontSize: '12px', color: '#777' }}>${item.precio.toFixed(2)} c/u</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                    <button
                      onClick={() => cambiarCantidadDirecta(idx, -1)}
                      style={{ backgroundColor: '#E0E0E0', border: 'none', borderRadius: '6px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      <IonIcon icon={removeOutline} style={{ fontSize: '16px' }} />
                    </button>

                    <span style={{ fontWeight: 'bold', fontSize: '14px', minWidth: '20px', textAlign: 'center' }}>
                      {item.cantidad}
                    </span>

                    <button
                      onClick={() => cambiarCantidadDirecta(idx, 1)}
                      style={{ backgroundColor: '#8158B7', color: 'white', border: 'none', borderRadius: '6px', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      <IonIcon icon={addOutline} style={{ fontSize: '16px' }} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#2EB85C' }}>
                      ${(item.precio * item.cantidad).toFixed(2)}
                    </span>
                    <button onClick={() => handleEliminarItem(idx)} style={{ background: '#FFEBEE', border: 'none', color: '#D32F2F', borderRadius: '6px', padding: '6px', cursor: 'pointer', display: 'flex' }}>
                      <IonIcon icon={trashOutline} style={{ fontSize: '16px' }} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Botón Finalizar */}
          <button
            disabled={carrito.length === 0}
            onClick={() => setModalTipo('ConfirmarPago')}
            style={{
              width: '100%',
              backgroundColor: carrito.length > 0 ? '#2EB85C' : '#CCC',
              color: 'white',
              border: 'none',
              borderRadius: '25px',
              padding: '14px',
              fontWeight: 'bold',
              fontSize: '16px',
              marginTop: '16px',
              cursor: carrito.length > 0 ? 'pointer' : 'not-allowed',
              boxShadow: carrito.length > 0 ? '0 4px 10px rgba(46,184,92,0.3)' : 'none'
            }}
          >
            Finalizar Cobro (${totalCarrito.toFixed(2)})
          </button>

          {/* Botones de Selección Rápida */}
          <h5 style={{ margin: '20px 0 10px 0', textAlign: 'center', color: '#666', fontSize: '12px', letterSpacing: '0.5px' }}>BARRA DE BOTONES MÁGICOS</h5>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
            {[
              { title: 'Frutas y Verduras', key: 'FRUTAS Y VERDURAS' },
              { title: 'Dulces', key: 'DULCES' },
              { title: 'Bolis y Hielos', key: 'BOLIS Y HIELOS' },
              { title: 'Teclear Código', key: 'TECLEAR CODIGO' }
            ].map((btn, i) => (
              <button
                key={i}
                onClick={() => { 
                  setCategoriaSel(btn.key); 
                  setMontoIngresado('');
                  setCodigoIngresado('');
                  setModalTipo('Numpad'); 
                }}
                style={{ backgroundColor: '#FAF0E6', border: '1px solid #DDD', borderRadius: '12px', padding: '10px 4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                {btn.title}
              </button>
            ))}
          </div>
        </div>
      </IonContent>

      {/* MODAL ALERTA STOCK */}
      <IonModal isOpen={modalTipo === 'AlertaStock'} onDidDismiss={() => setModalTipo(null)}>
        <IonContent className="ion-padding">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <div style={{ backgroundColor: '#FFF3E0', borderRadius: '20px', padding: '24px 20px', width: '100%', maxWidth: '320px', textAlign: 'center', border: '2px solid #FFB74D' }}>
              <IonIcon icon={warningOutline} style={{ fontSize: '50px', color: '#F57C00', marginBottom: '8px' }} />
              
              <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: 'bold', color: '#E65100' }}>
                Stock Insuficiente
              </h3>

              <p style={{ fontSize: '13px', color: '#5D4037', lineHeight: '1.4', margin: '0 0 16px 0' }}>
                El producto <strong>"{itemPendiente?.nombre}"</strong> solo tiene <strong>{itemPendiente?.stock}</strong> unidades registradas.<br/><br/>
                ¿Deseas vender <strong>{itemPendiente?.nuevaCantidad}</strong> unidades de todas formas?
              </p>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  onClick={() => setModalTipo(null)}
                  style={{ backgroundColor: '#B0BEC5', color: '#37474F', border: 'none', padding: '10px 16px', borderRadius: '10px', fontWeight: 'bold', flex: 1, cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                
                <button
                  onClick={() => {
                    if (itemPendiente) {
                      forzarAgregarAlCarrito(
                        itemPendiente.id, 
                        itemPendiente.nombre, 
                        itemPendiente.precio, 
                        itemPendiente.nuevaCantidad, 
                        itemPendiente.stock,
                        itemPendiente.isCustom
                      );
                    }
                    setModalTipo(null);
                  }}
                  style={{ backgroundColor: '#E65100', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '10px', fontWeight: 'bold', flex: 1, cursor: 'pointer' }}
                >
                  Sí, vender
                </button>
              </div>
            </div>
          </div>
        </IonContent>
      </IonModal>

      {/* MODAL NUMPAD */}
      <IonModal isOpen={modalTipo === 'Numpad'} onDidDismiss={() => setModalTipo(null)}>
        <IonContent className="ion-padding">
          <div style={{ padding: '20px', backgroundColor: '#B298DC', borderRadius: '20px', textAlign: 'center', maxWidth: '360px', margin: '0 auto' }}>
            <h3 style={{ color: 'white', margin: '0 0 10px 0' }}>{categoriaSel}</h3>
            
            <div style={{ backgroundColor: 'white', padding: '10px', borderRadius: '8px', fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>
              {categoriaSel === 'TECLEAR CODIGO' ? (codigoIngresado || 'Código...') : `$${montoIngresado || '0'}`}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', maxWidth: '240px', margin: '0 auto 15px auto' }}>
              {['1','2','3','4','5','6','7','8','9','C','0','.'].map((num) => (
                <button key={num} onClick={() => handleNumpadPress(num)} style={{ padding: '12px', fontSize: '18px', fontWeight: 'bold', borderRadius: '8px', border: 'none', background: 'white', cursor: 'pointer' }}>
                  {num}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button onClick={() => setModalTipo(null)} style={{ background: '#D32F2F', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>CANCELAR</button>
              <button onClick={handleAgregarDesdeNumpad} style={{ background: '#2EB85C', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>ACEPTAR</button>
            </div>
          </div>
        </IonContent>
      </IonModal>

      {/* MODAL CONFIRMAR PAGO */}
      <IonModal isOpen={modalTipo === 'ConfirmarPago'} onDidDismiss={() => setModalTipo(null)}>
        <IonContent className="ion-padding">
          <div style={{ padding: '20px 0', textAlign: 'center', maxWidth: '360px', margin: '0 auto' }}>
            <h3>Confirmar Pago</h3>
            <p style={{ fontSize: '18px', fontWeight: 'bold' }}>Total a cobrar: ${totalCarrito.toFixed(2)}</p>

            <label style={{ display: 'block', fontSize: '12px', color: '#666', marginTop: '15px' }}>Pago con efectivo:</label>
            <input
              type="number"
              value={pagoCon}
              onChange={(e) => setPagoCon(e.target.value)}
              placeholder="0.00"
              style={{ width: '80%', padding: '10px', fontSize: '18px', textAlign: 'center', borderRadius: '8px', border: '1px solid #ccc', margin: '8px 0 15px 0' }}
            />

            <h4 style={{ color: '#2EB85C' }}>Cambio a dar: ${cambioCalculado.toFixed(2)}</h4>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
              <button onClick={() => setModalTipo(null)} style={{ background: '#8158B7', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '15px', cursor: 'pointer' }}>Cancelar</button>
              <button 
                onClick={handleConfirmarCobro} 
                disabled={procesandoVenta}
                style={{ background: procesandoVenta ? '#AAA' : '#4A148C', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '15px', fontWeight: 'bold', cursor: procesandoVenta ? 'not-allowed' : 'pointer' }}
              >
                {procesandoVenta ? 'Procesando...' : 'Cobrar'}
              </button>
            </div>
          </div>
        </IonContent>
      </IonModal>

      {/* MODAL FINALIZADO */}
      <IonModal isOpen={modalTipo === 'Finalizado'} onDidDismiss={handleCerrarTodo}>
        <IonContent className="ion-padding">
          <div style={{ padding: '40px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '80px', color: '#8158B7' }} />
            <h2>Cobro finalizado</h2>
            <button onClick={handleCerrarTodo} style={{ backgroundColor: '#8158B7', color: 'white', border: 'none', padding: '10px 25px', borderRadius: '20px', marginTop: '20px', fontWeight: 'bold', cursor: 'pointer' }}>
              Aceptar
            </button>
          </div>
        </IonContent>
      </IonModal>
    </IonPage>
  );
};

export default Ventas;