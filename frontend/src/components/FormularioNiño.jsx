import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function FormularioNiño() {
  const [formData, setFormData] = useState({
    rut: '',
    nombre: '',
    edad: '',
    sexo: 'M',
  });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '' });

    try {
      const { data, error } = await supabase
        .from('beneficiario')
        .insert([
          { 
            rut: formData.rut, 
            nombre: formData.nombre, 
            edad: parseInt(formData.edad), 
            sexo: formData.sexo 
          }
        ]);

      if (error) throw error;
      
      setStatus({ loading: false, error: '', success: '¡Niño registrado correctamente en la base de datos!' });
      // Limpiar formulario tras éxito
      setFormData({ rut: '', nombre: '', edad: '', sexo: 'M' });
      
    } catch (err) {
      console.error(err);
      setStatus({ loading: false, error: 'Error al registrar el niño. Revisa tus credenciales de Supabase o los datos ingresados.', success: '' });
    }
  };

  return (
    <div className="card shadow-sm border-0 glass">
      <div className="card-body p-4">
        <h4 className="fw-bold mb-4" style={{ color: 'var(--primary-red)' }}>Ingresar Nuevo Beneficiario</h4>
        
        {status.success && <div className="alert alert-success">{status.success}</div>}
        {status.error && <div className="alert alert-danger">{status.error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-bold text-secondary small">RUT del Niño</label>
            <input 
              type="text" 
              className="form-control bg-light" 
              name="rut"
              placeholder="Ej: 12345678-9" 
              value={formData.rut}
              onChange={handleChange}
              required 
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold text-secondary small">Nombre Completo</label>
            <input 
              type="text" 
              className="form-control bg-light" 
              name="nombre"
              placeholder="Nombre del beneficiario" 
              value={formData.nombre}
              onChange={handleChange}
              required 
            />
          </div>

          <div className="row mb-4">
            <div className="col-md-6 mb-3 mb-md-0">
              <label className="form-label fw-bold text-secondary small">Edad</label>
              <input 
                type="number" 
                className="form-control bg-light" 
                name="edad"
                min="0" max="15"
                placeholder="Ej: 5" 
                value={formData.edad}
                onChange={handleChange}
                required 
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold text-secondary small">Sexo</label>
              <select 
                className="form-select bg-light" 
                name="sexo"
                value={formData.sexo}
                onChange={handleChange}
                required
              >
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
                <option value="O">Otro</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-danger-custom w-100 py-2 fs-5" disabled={status.loading}>
            {status.loading ? (
              <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Guardando...</>
            ) : (
              'Guardar Niño en Supabase'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
