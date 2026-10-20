import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Revisar si hay sesión activa en Supabase Auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        fetchProfile(session.user.id);
      } else {
        // 2. Revisar si hay sesión demo en localStorage
        const demoSession = JSON.parse(localStorage.getItem('demo_session') || 'null');
        if (demoSession) {
          setSession(demoSession.session);
          setProfile(demoSession.profile);
        }
        setLoading(false);
      }
    });

    // Escuchar cambios de autenticación en Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setSession(session);
        fetchProfile(session.user.id);
      } else {
        const demoSession = JSON.parse(localStorage.getItem('demo_session') || 'null');
        if (demoSession) {
          setSession(demoSession.session);
          setProfile(demoSession.profile);
        } else {
          setSession(null);
          setProfile(null);
        }
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('perfil_usuario')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setProfile(data);
      } else {
        // Buscar en usuarios locales si existe
        const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
        const matched = localUsers.find(u => u.id === userId || u.user_id === userId);
        if (matched) {
          setProfile(matched);
        } else {
          setProfile({ id: userId, user_id: userId, nombre: 'Usuario', rol: 'admin', primer_ingreso: false });
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
      const matched = localUsers.find(u => u.id === userId || u.user_id === userId);
      setProfile(matched || { id: userId, user_id: userId, nombre: 'Usuario', rol: 'admin', primer_ingreso: false });
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = (rol = 'superadmin', nombre = 'Usuario Demo', extra = {}) => {
    const fakeSession = { user: { id: `demo-${rol}`, email: extra.email || `${rol}@sanjoaquin.cl` } };
    const fakeProfile = {
      id: `demo-${rol}`,
      user_id: `demo-${rol}`,
      nombre,
      rol,
      junta_vecinal: extra.junta_vecinal || (rol === 'jjvv' ? 'Junta Vecinal N°1 - San Joaquín Centro' : undefined),
      primer_ingreso: extra.primer_ingreso ?? false,
      debe_cambiar_password: extra.debe_cambiar_password ?? false,
      ...extra
    };

    localStorage.setItem('demo_session', JSON.stringify({ session: fakeSession, profile: fakeProfile }));
    setSession(fakeSession);
    setProfile(fakeProfile);
  };

  const completeFirstLoginPasswordChange = (_newPassword) => {
    setProfile(prev => {
      const updated = {
        ...prev,
        primer_ingreso: false,
        debe_cambiar_password: false
      };
      const demoSession = JSON.parse(localStorage.getItem('demo_session') || 'null');
      if (demoSession) {
        localStorage.setItem('demo_session', JSON.stringify({
          ...demoSession,
          profile: updated
        }));
      }
      return updated;
    });
  };

  const logout = async () => {
    localStorage.removeItem('demo_session');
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
