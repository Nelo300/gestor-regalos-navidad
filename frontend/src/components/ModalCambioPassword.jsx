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

    if (newPassword.length < 8) {
      setErrorMsg('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden. Por favor verifícalas.');
      return;
    }

    setLoading(true);

    try {
      const { data: fnData, error: fnError } = await supabase.functions.invoke('gestionar-usuarios', {
        body: {
          action: 'cambiar_clave_inicial',
          clave_nueva: newPassword
        }
      });

      if (fnError) {
        const { error: authError } = await supabase.auth.updateUser({
          password: newPassword
        });
        if (authError) throw authError;
      } else if (fnData && fnData.ok === false) {
        throw new Error(fnData.mensaje || 'No se pudo actualizar la contraseña.');
      } else if (fnData?.refresh_session) {
        await supabase.auth.refreshSession();
      }

      if (completeFirstLoginPasswordChange) {
        completeFirstLoginPasswordChange(newPassword);
      }

      setSuccessMsg('Contraseña actualizada correctamente.');

      setTimeout(() => {
        if (onPasswordChanged) {
          onPasswordChanged();
        }
      }, 1000);

    } catch (err) {
      console.error('Error al cambiar contraseña de primer ingreso:', err);
      setErrorMsg('No se pudo actualizar la contraseña: ' + (err.message || 'Inténtalo de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1055 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '720px', width: '95%' }}>
        <div className="modal-content border-0 shadow rounded-3 overflow-hidden">
          <div className="modal-header bg-white border-bottom px-4 py-3">
            <h5 className="modal-title fw-bold text-dark mb-0">Cambio de contraseña</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Cerrar"
              onClick={handleClose}
            />
          </div>

          <div className="modal-body p-0">
            <div className="row g-0">
              {/* Columna izquierda: información de la cuenta */}
              <div className="col-md-5 bg-light p-4 border-end d-flex flex-column justify-content-center">
                <div className="mb-3">
                  <span className="text-muted small d-block">Usuario</span>
                  <span className="fw-semibold text-dark">{profile?.nombre || 'Usuario'}</span>
                </div>

                <div>
                  <span className="text-muted small d-block">Lugar asignado</span>
                  <span className="fw-semibold text-dark">{profile?.junta_vecinal || 'Municipalidad Central'}</span>
                </div>
              </div>

              {/* Columna derecha: formulario */}
              <div className="col-md-7 p-4 bg-white d-flex flex-column justify-content-center">
                {errorMsg && (
                  <div className="alert alert-danger py-2 small mb-3">
                    {errorMsg}
                  </div>
                )}

                {successMsg ? (
                  <div className="alert alert-success py-3 mb-0">
                    <div className="fw-semibold mb-1">{successMsg}</div>
                    <small>Redirigiendo al panel...</small>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold small text-dark">Nueva contraseña</label>
                      <div className="input-group">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="form-control"
                          placeholder="Mínimo 8 caracteres"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="form-label fw-semibold small text-dark">Confirmar contraseña</label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        placeholder="Repite la contraseña"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                      />
                    </div>

                    <div className="d-flex justify-content-end gap-2 pt-2">
                      <button
                        type="button"
                        className="btn btn-outline-secondary px-3"
                        onClick={handleClose}
                        disabled={loading}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="btn btn-danger px-4 fw-semibold"
                        disabled={loading}
                      >
                        {loading ? 'Guardando...' : 'Guardar contraseña'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
