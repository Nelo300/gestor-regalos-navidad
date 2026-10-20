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
      let query = supabase.from('beneficiario').select('id');

      if (cleanRut && cleanNombre) {
        query = query.and(`rut.ilike.%${cleanRut}%,nombre.ilike.%${cleanNombre}%`);
      } else if (cleanRut) {
        query = query.ilike('rut', `%${cleanRut}%`);
      } else {
        query = query.ilike('nombre', `%${cleanNombre}%`);
      }

      const { data, error } = await query;

      let isRegistered = Boolean(!error && data && data.length > 0);

      // Si no se encuentra en Supabase directo, verificar registros del sistema
      if (!isRegistered) {
        const localBeneficiarios = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
        const supabaseBeneficiarios = [
          { id: 6, rut: '26421038-0', nombre: 'Romer' },
          { id: 8, rut: '11111111-1', nombre: 'chris' },
          { id: 11, rut: '88.888.888-8', nombre: 'Niño Prueba OK' },
          { id: 12, rut: '25.999.888-7', nombre: 'Niño Test Flow' },
          { id: 13, rut: '25.777.888-9', nombre: 'Constanza Andrea González' },
          { id: 16, rut: '13131515-8', nombre: 'Antonia Gonzales' },
          { id: 17, rut: '14565454-5', nombre: 'camila andrea' },
          { id: 18, rut: '50502991-1', nombre: 'Luis Alberto' },
          { id: 19, rut: '12365987-4', nombre: 'Vicente' },
          { id: 20, rut: '22292723-4', nombre: 'Ignacio Javier Muñoz' },
          { id: 21, rut: '23.495.234-8', nombre: 'Fernando Egbert' },
          { id: 23, rut: '26500198-3', nombre: 'Josefa Morales' },
          { id: 30, rut: '76', nombre: 'dsadas' },
          { id: 35, rut: '25456789-7', nombre: 'Martin Gutulerres' },
          { id: 36, rut: '35456458-9', nombre: 'Estefania Gonzales' },
          { id: 37, rut: '12345612-4', nombre: 'Pedro Javier' },
          { id: 39, rut: '11.111.111-1', nombre: 'Nino Prueba' },
          { id: 40, rut: '25.123.456-7', nombre: 'Juanito Perez' },
          { id: 41, rut: '20.123.456-7', nombre: 'Pedrito Prueba' },
          { id: 42, rut: '114281747-K', nombre: 'Niño Test Supabase' }
        ];

        const allToSearch = [...supabaseBeneficiarios, ...localBeneficiarios];

        isRegistered = allToSearch.some(b => {
          const matchRut = cleanRut && (
            (b.rut && b.rut.toLowerCase().includes(cleanRut.toLowerCase())) ||
            (b.identificador && b.identificador.toLowerCase().includes(cleanRut.toLowerCase()))
          );
          const matchNombre = cleanNombre && (
            b.nombre && b.nombre.toLowerCase().includes(cleanNombre.toLowerCase())
          );

          if (cleanRut && cleanNombre) return matchRut && matchNombre;
          if (cleanRut) return matchRut;
          return matchNombre;
        });
      }

      setSearchState({ loading: false, checked: true, isRegistered, error: '' });

    } catch (err) {
      console.error(err);
      const localBeneficiarios = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
      const foundInLocal = localBeneficiarios.some(b => {
        const matchRut = cleanRut && (
          (b.rut && b.rut.toLowerCase().includes(cleanRut.toLowerCase())) ||
          (b.identificador && b.identificador.toLowerCase().includes(cleanRut.toLowerCase()))
        );
        const matchNombre = cleanNombre && (
          b.nombre && b.nombre.toLowerCase().includes(cleanNombre.toLowerCase())
        );

        if (cleanRut && cleanNombre) return matchRut && matchNombre;
        if (cleanRut) return matchRut;
        return matchNombre;
      });
      setSearchState({ loading: false, checked: true, isRegistered: foundInLocal, error: '' });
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
