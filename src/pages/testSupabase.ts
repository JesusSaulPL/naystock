import { supabase } from '../supabaseClient';

/**
 * Función aislada para verificar la conexión a Supabase,
 * lectura de datos e inserción de prueba sin alterar tu flujo actual.
 */
export const probarConexionSupabase = async () => {
  console.log('--- 🧪 INICIANDO PRUEBA DE CONEXIÓN A SUPABASE ---');

  try {
    // 1. Verificar variables de entorno
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!url || !key) {
      console.error('❌ Error: Las variables VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY no están definidas en el archivo .env');
      return { exito: false, mensaje: 'Faltan variables en .env' };
    }

    console.log('✅ Variables de entorno detectadas correctamente.');

    // 2. Intentar leer la tabla 'productos'
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .limit(3);

    if (error) {
      console.error('❌ Error de conexión o consulta en Supabase:', error.message);
      return { exito: false, mensaje: error.message };
    }

    console.log('🎉 ¡CONEXIÓN EXITOSA CON SUPABASE!');
    console.log('📦 Registros encontrados en "productos":', data);

    return { 
      exito: true, 
      mensaje: 'Conexión exitosa', 
      totalProductos: data ? data.length : 0 
    };

  } catch (err: any) {
    console.error('❌ Error inesperado ejecutando la prueba:', err);
    return { exito: false, mensaje: err.message || 'Error desconocido' };
  }
};
// Se ejecutará automáticamente apenas se cargue la aplicación
probarConexionSupabase();