import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function SearchBox() {
  const [rut, setRut] = useState('');
  const [nombre, setNombre] = useState('');
  const [searchState, setSearchState] = useState({ loading: false, checked: false, isRegistered: false, error: '' });

  const handleSearch = async (e) => {
    if (e) e.preventDefault();

    const cleanRut = rut.trim();
    const cleanNombre = nombre.trim();

    if (!cleanRut && !cleanNombre) {
      setSearchState({ loading: false, checked: false, isRegistered: false, error: 'Por favor ingresa el RUT/IPE o el Nombre del niño/a.' });
      return;
    }

    setSearchState({ loading: true, checked: false, isRegistered: false, error: '' });

    try {
      let query = supabase
        .from('beneficiario')
        .select('id, persona!inner(identificacion, nombre)');

      if (cleanRut && cleanNombre) {
        query = query
          .ilike('persona.identificacion', `%${cleanRut}%`)
          .ilike('persona.nombre', `%${cleanNombre}%`);
      } else if (cleanRut) {
        query = query.ilike('persona.identificacion', `%${cleanRut}%`);
      } else {
        query = query.ilike('persona.nombre', `%${cleanNombre}%`);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      const isRegistered = Boolean(data && data.length > 0);
      setSearchState({ loading: false, checked: true, isRegistered, error: '' });

    } catch (err) {
      console.error('Error al consultar beneficiario en Supabase:', err);
      setSearchState({
        loading: false,
        checked: false,
        isRegistered: false,
        error: 'No se pudo realizar la consulta en la base de datos. Intenta nuevamente.'
      });
    }
  };

  return (
    <div className="container position-relative" style={{ marginTop: '-40px', zIndex: 10 }}>
      <div
        className="p-4 p-md-5 rounded-4 shadow"
        style={{ background: 'linear-gradient(135deg, #a80000 0%, #680000 100%)', color: 'white' }}
      >
        <div className="text-center text-md-start mb-4">
          <h2 className="fw-bold mb-1">Buscador Oficial de Inscripción</h2>
          <p className="mb-0 opacity-75">Consulta el estado de inscripción de un niño/a ingresando su RUT o IPE y Nombre.</p>
        </div>

        <form onSubmit={handleSearch}>
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label className="form-label fw-bold small text-white-50">RUT O IPE DEL NIÑO/A</label>
              <input
                type="text"
                className="form-control form-control-lg rounded-pill px-4 border-0"
                placeholder="Ej. 24.567.890-K o 100.123.456-7"
                value={rut}
                onChange={(e) => setRut(e.target.value)}
              />
            </div>

            <div className="col-md-5">
              <label className="form-label fw-bold small text-white-50">NOMBRE DEL NIÑO/A</label>
              <input
                type="text"
                className="form-control form-control-lg rounded-pill px-4 border-0"
                placeholder="Ej. Juan Pérez"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>

            <div className="col-md-2">
              <button
                type="submit"
                className="btn btn-dark btn-lg rounded-pill w-100 fw-bold shadow-sm"
                disabled={searchState.loading}
              >
                {searchState.loading ? 'Consultando...' : 'Consultar'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="mt-3">
        {searchState.error && (
          <div className="alert alert-danger rounded-4 shadow-sm border-0 fw-medium">
            {searchState.error}
          </div>
        )}

        {searchState.checked && (
          searchState.isRegistered ? (
            <div className="alert alert-success d-flex align-items-center gap-3 p-4 rounded-4 shadow-sm border-0 bg-success bg-opacity-10 text-success-emphasis">
              <div>
                <h5 className="fw-bold mb-1">REGISTRADO/A EN LA NÓMINA</h5>
                <p className="mb-0">
                  El beneficiario/a ingresado/a <strong>SÍ se encuentra inscrito/a</strong> en el sistema de regalos de la Municipalidad San Joaquín para la campaña vigente.
                </p>
              </div>
            </div>
          ) : (
            <div className="alert alert-warning d-flex align-items-center gap-3 p-4 rounded-4 shadow-sm border-0 bg-warning bg-opacity-10 text-warning-emphasis">
              <div>
                <h5 className="fw-bold mb-1">NO SE ENCUENTRA REGISTRADO/A</h5>
                <p className="mb-0">
                  El niño/a <strong>NO se encuentra inscrito/a</strong> en la nómina actual. Para más información o solicitar la inscripción, acércate a la Junta Vecinal de tu sector.
                </p>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
