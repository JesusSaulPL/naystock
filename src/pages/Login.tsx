import React, { useState, useEffect } from 'react';
import {
  IonPage,
  IonContent,
  IonToast,
  IonSpinner
} from '@ionic/react';
import { useIonRouter } from '@ionic/react';
import { supabase } from '../supabaseClient';

export const Login: React.FC = () => {
  const router = useIonRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [esModoRecuperacion, setEsModoRecuperacion] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [cargandoReset, setCargandoReset] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Escuchar si el usuario abrió la app desde el correo de restablecimiento
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setEsModoRecuperacion(true);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // 🔑 Iniciar sesión
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setToastMessage('Por favor completa todos los campos.');
      return;
    }

    setCargando(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setCargando(false);

    if (error) {
      setToastMessage('Error de inicio de sesión: ' + error.message);
    } else {
      router.push('/home', 'forward', 'replace');
    }
  };

  // 📧 Enviar correo de recuperación
  const handleOlvidePassword = async () => {
    if (!email) {
      setToastMessage('Por favor ingresa tu correo primero en la casilla de arriba.');
      return;
    }

    setCargandoReset(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'http://192.168.1.106:8100/login',
    });

    setCargandoReset(false);

    if (error) {
      setToastMessage('Error: ' + error.message);
    } else {
      setToastMessage('¡Enlace enviado! Revisa la bandeja de tu correo.');
    }
  };

  // 🔐 Guardar nueva contraseña
  const handleGuardarNuevaPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevaPassword) {
      setToastMessage('Por favor escribe tu nueva contraseña.');
      return;
    }

    setCargando(true);
    const { error } = await supabase.auth.updateUser({
      password: nuevaPassword,
    });
    setCargando(false);

    if (error) {
      setToastMessage('Error al actualizar contraseña: ' + error.message);
    } else {
      setToastMessage('¡Contraseña actualizada con éxito! Ya puedes entrar.');
      setEsModoRecuperacion(false);
      setNuevaPassword('');
    }
  };

  // 🧹 Borrar caché de sesión anterior
  const handleBorrarCache = async () => {
    await supabase.auth.signOut();
    localStorage.clear();
    sessionStorage.clear();
    setToastMessage('Caché y sesión limpios correctamente.');
  };

  return (
    <IonPage>
      <IonContent style={{ '--background': '#FFFFFF' }}>
        
        {/* Encabezado Morado NayStock */}
        <div style={{
          backgroundColor: '#7D55C7',
          padding: '30px 20px',
          color: 'white',
          fontSize: '32px',
          fontWeight: 'bold',
          letterSpacing: '0.5px'
        }}>
          NayStock
        </div>

        {/* Tarjeta Gris Central */}
        <div style={{
          backgroundColor: '#F3F3F5',
          borderRadius: '24px',
          margin: '25px 20px',
          padding: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}>

          {esModoRecuperacion ? (
            /* Vista para ingresar la NUEVA contraseña tras pulsar el correo */
            <form onSubmit={handleGuardarNuevaPassword}>
              <div style={{ marginBottom: '18px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '15px', color: '#1A1A1A', marginBottom: '8px', fontWeight: '500' }}>
                  Nueva Contraseña
                </label>
                <input
                  type="password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '15px',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                style={{
                  width: '100%',
                  backgroundColor: '#3B82F6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '25px',
                  padding: '14px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginTop: '10px',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                }}
              >
                {cargando ? <IonSpinner name="crescent" style={{ color: 'white' }} /> : 'Guardar nueva contraseña'}
              </button>
            </form>
          ) : (
            /* Vista Normal de Login según tu maquetación */
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '18px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '15px', color: '#1A1A1A', marginBottom: '8px', fontWeight: '500' }}>
                  Correo
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '15px',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '15px', color: '#1A1A1A', marginBottom: '8px', fontWeight: '500' }}>
                  Contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '15px',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                style={{
                  width: '100%',
                  backgroundColor: '#3B82F6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '25px',
                  padding: '14px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                }}
              >
                {cargando ? <IonSpinner name="crescent" style={{ color: 'white' }} /> : 'Iniciar sesión'}
              </button>

              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <button
                  type="button"
                  onClick={handleOlvidePassword}
                  disabled={cargandoReset}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4B5563',
                    fontStyle: 'italic',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  {cargandoReset ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                </button>
              </div>

              <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '14px', color: '#1A1A1A' }}>
                ¿No tienes una cuenta?{' '}
                <span
                  onClick={() => router.push('/Registro', 'forward', 'replace')}
                  style={{ color: '#2563EB', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Registrarse
                </span>
              </div>

              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={handleBorrarCache}
                  style={{
                    background: 'none',
                    border: '1px dashed #A0AEC0',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    color: '#6B7280',
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  Borrar caché de sesión anterior
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Notificación flotante Toast */}
        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={3000}
          onDidDismiss={() => setToastMessage(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Login;