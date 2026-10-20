import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function ModalCambioPassword({ onPasswordChanged, onClose }) {
  const { profile, session, completeFirstLoginPasswordChange, logout } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleClose = async () => {
    if (onClose) {
      onClose();
    } else if (logout) {
      await logout();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden. Por favor verifícalas.');
      return;
    }

    setLoading(true);

    try {
      // 1. Si es sesión Supabase activa, actualizar contraseña en Supabase Auth
      if (session && !session.user?.id?.startsWith('demo-')) {
        const { error: authError } = await supabase.auth.updateUser({
          password: newPassword
        });
        if (authError) throw authError;

        // Actualizar en perfil_usuario
        await supabase
          .from('perfil_usuario')
          .update({
            primer_ingreso: false,
            debe_cambiar_password: false
          })
          .eq('user_id', session.user.id);
      }

      // 2. Invocar callback de AuthContext para actualizar estado local y storage
      if (completeFirstLoginPasswordChange) {
        completeFirstLoginPasswordChange(newPassword);
      }

      // Actualizar también en usuarios_locales si existe
      const localUsers = JSON.parse(localStorage.getItem('usuarios_locales') || '[]');
      const updatedUsers = localUsers.map(u => {
        if (u.email === profile?.email || u.id === profile?.id) {
          return { ...u, primer_ingreso: false, debe_cambiar_password: false };
        }
        return u;
      });
      localStorage.setItem('usuarios_locales', JSON.stringify(updatedUsers));

      setSuccessMsg('¡Contraseña actualizada con éxito! Tu cuenta ha sido activada de forma definitiva.');

      setTimeout(() => {
        if (onPasswordChanged) {
          onPasswordChanged();
        }
      }, 1200);

    } catch (err) {
      console.error('Error al cambiar contraseña de primer ingreso:', err);
      setErrorMsg('Error al actualizar contraseña: ' + (err.message || 'Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(6px)', zIndex: 1055 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
          {/* Header estilizado con botón cerrar */}
          <div className="bg-danger bg-gradient text-white p-4 text-center position-relative">
            <button
              type="button"
              className="btn-close btn-close-white position-absolute top-0 end-0 m-3"
              aria-label="Cerrar modal"
              title="Cerrar y volver"
              onClick={handleClose}
            />
            <div className="badge bg-white text-danger fw-bold mb-2">Seguridad de la Cuenta</div>
            <h4 className="fw-bold mb-1">Primer Acceso al Sistema</h4>
            <p className="mb-0 text-white-50 small">
              Establece tu contraseña personal para completar la activación de tu cuenta.
            </p>
          </div>

          <div className="modal-body p-4">
            {errorMsg && (
              <div className="alert alert-danger py-2 small mb-3">
                {errorMsg}
              </div>
            )}

            {successMsg ? (
              <div className="alert alert-success py-3 text-center rounded-3">
                <div className="fs-1 mb-2">🎉</div>
                <h6 className="fw-bold text-success mb-1">{successMsg}</h6>
                <small className="text-secondary">Ingresando a tu panel de Junta Vecinal...</small>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="p-3 bg-light rounded-3 mb-4 border">
                  <div className="small text-muted mb-1">Encargado/a:</div>
                  <strong className="text-dark d-block">{profile?.nombre || 'Encargado JJVV'}</strong>
                  <div className="small text-muted mt-2 mb-1">Junta Vecinal Asignada:</div>
                  <span className="badge bg-secondary">{profile?.junta_vecinal || 'Sector Municipal'}</span>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">Nueva Contraseña Definitiva *</label>
                  <div className="input-group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Mínimo 6 caracteres"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                  <div className="form-text small text-muted">
                    Crea una contraseña segura que recuerdes con facilidad.
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-bold small text-secondary">Confirmar Nueva Contraseña *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Repite tu nueva contraseña"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-danger-custom w-100 py-2 fw-bold fs-6 shadow-sm mt-3"
                  disabled={loading}
                >
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2"></span> Activando Cuenta...</>
                  ) : (
                    'Cambiar Contraseña y Activar Cuenta'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
