import { createClient } from '@supabase/supabase-js';

// Limpiar la URL en caso de que incluya /rest/v1/ accidentalmente
const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn("Faltan las credenciales de Supabase en el archivo .env");
}

// Limpiar datos de prueba antiguos en localStorage para mostrar únicamente datos reales de Supabase
if (typeof window !== 'undefined' && window.localStorage) {
  ['beneficiarios_locales', 'jjvv_locales', 'campanias_locales', 'usuarios_locales', 'demo_session'].forEach((key) => {
    window.localStorage.removeItem(key);
  });
}

export const supabase = createClient(supabaseUrl, supabaseKey);
