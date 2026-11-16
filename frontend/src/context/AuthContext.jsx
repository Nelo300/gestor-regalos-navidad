import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Revisar si hay sesión activa en Supabase Auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        fetchProfile(session.user.id, session.user);
      } else {
        setSession(null);
        setProfile(null);
        setLoading(false);
      }
    });

    // Escuchar cambios de autenticación en Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setSession(session);
        fetchProfile(session.user.id, session.user);
      } else {
        setSession(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId, authUser = null) => {
    try {
      const { data, error } = await supabase
        .from('perfil_usuario')
        .select('*, persona(*), lugar_inscripcion(*)')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        const rawRol = (data.rol || '').toLowerCase();
        let normRol = rawRol;
        if (rawRol === 'super-admin') normRol = 'superadmin';
        if (rawRol === 'encargado') normRol = 'jjvv';

        const mustChange = Boolean(authUser?.app_metadata?.must_change_password);

        setProfile({
          ...data,
          rol: normRol,
          raw_rol: data.rol,
          nombre: data.persona?.nombre || authUser?.email || 'Usuario',
          identificacion: data.persona?.identificacion || '',
          email: authUser?.email || '',
          junta_vecinal: data.lugar_inscripcion?.nombre || '',
          lugar_inscripcion_id: data.lugar_inscripcion?.id || data.lugar_inscripcion,
          primer_ingreso: mustChange,
          debe_cambiar_password: mustChange
        });
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Error fetching profile from Supabase:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = () => {
    // Deshabilitado: La autenticación se realiza únicamente contra Supabase Auth
  };

  const completeFirstLoginPasswordChange = () => {
    setProfile(prev => prev ? ({
      ...prev,
      primer_ingreso: false,
      debe_cambiar_password: false
    }) : null);
  };

  const logout = async () => {
    setSession(null);
    setProfile(null);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Signout warning:", err);
    }
  };

  const value = {
    session,
    user: session?.user,
    profile,
    loading,
    loginAsDemo,
    completeFirstLoginPasswordChange,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  return useContext(AuthContext);
};
