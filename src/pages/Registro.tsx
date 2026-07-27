import React, { useState } from 'react';
import { IonContent, IonPage, useIonRouter } from '@ionic/react';
import { supabase } from '../supabaseClient'; // Conexión a Supabase

const Registro: React.FC = () => {
  const router = useIonRouter();

  // Estados para capturar la información del formulario
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cargando, setCargando] = useState(false);

  // Navegar al Login
  const handleLoginRedirect = () => {
    router.push('/login', 'forward');
  };

  // Función para registrar al usuario en Supabase
  const handleRegistro = async () => {
    // Validamos campos vacíos
    if (!nombre.trim() || !correo.trim() || !password.trim() || !telefono.trim()) {
      alert("Por favor, llena todos los campos.");
      return;
    }

    setCargando(true);

    try {
      // 1. Verificar si el correo ya está registrado en la tabla 'usuarios'
      const { data: usuarioExistente } = await supabase
        .from('usuarios')
        .select('correo')
        .eq('correo', correo.trim())
        .maybeSingle();

      if (usuarioExistente) {
        alert("Este correo electrónico ya se encuentra registrado.");
        setCargando(false);
        return;
      }

      // 2. Insertar el nuevo usuario en Supabase
      const { error } = await supabase
        .from('usuarios')
        .insert([
          {
            nombre_completo: nombre.trim(),
            correo: correo.trim(),
            password: password,
            telefono: telefono.trim()
          }
        ]);

      if (error) {
        console.error("Error al registrar en Supabase:", error);
        alert("Error al registrar: " + error.message);
      } else {
        alert("¡Registro exitoso! Ya puedes iniciar sesión.");
        
        // Limpiamos el formulario
        setNombre('');
        setCorreo('');
        setPassword('');
        setTelefono('');

        // Redirigimos al Login
        router.push('/login', 'forward');
      }
    } catch (error) {
      console.error("Error inesperado:", error);
      alert('Ocurrió un error inesperado. Revisa tu conexión a internet.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <IonPage>
      <IonContent className="registro-content" scrollY={true}>
        
        {/* Encabezado morado superior */}
        <div className="top-header">
          <h1 className="header-title">NayStock</h1>
        </div>

        {/* Contenedor principal */}
        <div className="main-wrapper">
          
          <div className="form-card">
            
            <div className="input-group">
              <label>Nombre Completo</label>
              <input 
                type="text" 
                className="custom-input" 
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label>Correo</label>
              <input 
                type="email" 
                className="custom-input" 
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label>Contraseña</label>
              <input 
                type="password" 
                className="custom-input" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label>Teléfono</label>
              <input 
                type="tel" 
                className="custom-input" 
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
              />
            </div>

            {/* Botón principal */}
            <button 
              className="btn-register" 
              onClick={handleRegistro}
              disabled={cargando}
            >
              {cargando ? 'Registrando...' : 'Registrarse'}
            </button>

            {/* Línea separadora */}
            <hr className="divider" />

            {/* Enlaces inferiores */}
            <div className="footer-links">
              <span className="text-normal">Ya tengo una cuenta</span>
              <span className="text-link" onClick={handleLoginRedirect}>
                Iniciar sesión
              </span>
            </div>

          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Registro;