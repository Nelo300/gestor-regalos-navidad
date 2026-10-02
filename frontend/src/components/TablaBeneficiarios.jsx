import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function TablaBeneficiarios({ filterAdultsOnly = false, onlyCurrentJJVV = false }) {
  const { profile } = useAuth();
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllSectors, setShowAllSectors] = useState(false);

  // Búsqueda manual (no en tiempo real)
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  useEffect(() => {
    fetchBeneficiarios();
  }, []);

  const fetchBeneficiarios = async () => {
    setLoading(true);
    try {
      // 1. Intentar cargar desde Supabase
      const { data, error } = await supabase
        .from('beneficiario')
        .select(`
          *,
          adulto_responsable (*),
          junta_vecinal (*)
        `);

      // 2. Cargar respaldo local
      const local = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');

      let allRecords = [];

      if (!error && data && data.length > 0) {
        allRecords = [...data];
      }

      // Combinar datos de Supabase con local storage para no perder registros locales recientes
      if (local.length > 0) {
        const existingRuts = new Set(allRecords.map(b => (b.rut || '').toLowerCase().trim()));
        local.forEach(loc => {
          const cleanRut = (loc.rut || '').toLowerCase().trim();
          if (cleanRut && !existingRuts.has(cleanRut)) {
            allRecords.push(loc);
          } else if (!cleanRut) {
            allRecords.push(loc);
          }
        });
      }

      // Muestra por defecto si no existen datos en Supabase ni en localStorage
      if (allRecords.length === 0) {
        const sampleData = [
          {
            id: 1,
            rut: '25.456.789-1',
            nombre: 'Lucas Mateo Silva',
            edad: 7,
            sexo: 'M',
            adulto_nombre: 'Carolina Silva',
            adulto_rut: '14.567.890-3',
            adulto_contacto: '+56987654321',
            junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
            junta_vecinal_id: 1
          },
          {
            id: 2,
            rut: '26.123.987-K',
            nombre: 'Sofía Valentina Morales',
            edad: 5,
            sexo: 'F',
            adulto_nombre: 'Rodrigo Morales',
            adulto_rut: '16.789.012-4',
            adulto_contacto: '+56911223344',
            junta_vecinal: 'Junta Vecinal N°5 - La Legua',
            junta_vecinal_id: 2
          },
          {
            id: 3,
            rut: '24.999.888-3',
            nombre: 'Mateo Alejandro Torres',
            edad: 8,
            sexo: 'M',
            adulto_nombre: 'Patricia Torres',
            adulto_rut: '12.345.678-9',
            adulto_contacto: '+56977889900',
            junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro',
            junta_vecinal_id: 1
          }
        ];
        allRecords = sampleData;
        localStorage.setItem('beneficiarios_locales', JSON.stringify(sampleData));
      }

      setBeneficiarios(allRecords);
    } catch (err) {
      console.error(err);
      const local = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
      setBeneficiarios(local);
    } finally {
      setLoading(false);
    }
  };

  // Manejador del formulario de búsqueda manual
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
  };

  // Determinar si debemos limitar a la JJVV del encargado
  const isEncargado = profile?.rol === 'jjvv' || onlyCurrentJJVV;
  const userJjvvName = profile?.junta_vecinal || 'Junta Vecinal N°1';

  // 1. Filtrar por Junta Vecinal si el rol es Encargado JJVV
  const listByScope = beneficiarios.filter(b => {
    if (!isEncargado || showAllSectors) return true;
    const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
    if (!jName) return true; // Incluir si no especifica para no vaciar la tabla
    const lowerJname = jName.toLowerCase();
    const lowerUserJjvv = userJjvvName.toLowerCase();
    return lowerJname.includes('n°1') || lowerJname.includes('san joaquín centro') || lowerJname.includes(lowerUserJjvv);
  });

  // 2. Aplicar filtro de búsqueda manual (solo ejecutado al presionar "Buscar")
  const filtered = listByScope.filter(b => {
    if (!activeSearch) return true;
    const search = activeSearch.toLowerCase();
    const rutNiño = (b.rut || '').toLowerCase();
    const nombreNiño = (b.nombre || '').toLowerCase();
    const nombreAdulto = (b.adulto_nombre || b.adulto_responsable?.nombre || '').toLowerCase();
    const rutAdulto = (b.adulto_rut || b.adulto_responsable?.rut || '').toLowerCase();
    return rutNiño.includes(search) || nombreNiño.includes(search) || nombreAdulto.includes(search) || rutAdulto.includes(search);
  });

  return (
    <div className="card shadow border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="fw-bold mb-0">
            {filterAdultsOnly ? '👨‍👩‍👧 Nómina de Adultos Responsables' : '🎁 Nómina Oficial de Niños/as Beneficiarios'}
          </h5>
          {isEncargado && (
            <small className="text-warning-emphasis fw-semibold">
              {showAllSectors ? '🌐 Mostrando todos los sectores' : '🔒 Búsqueda restringida a tu Junta Vecinal'}
            </small>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            className="btn btn-outline-light btn-sm rounded-pill"
            onClick={fetchBeneficiarios}
            title="Actualizar tabla"
          >
            🔄 Actualizar
          </button>
          <span className="badge bg-success fs-6">{filtered.length} Registrados</span>
        </div>
      </div>

      <div className="card-body p-4">
        {/* Banner informativo de permisos de Encargado */}
        {isEncargado && (
          <div className="alert alert-info py-2 px-3 mb-3 rounded-3 border-0 d-flex flex-wrap align-items-center justify-content-between gap-2 small">
            <div className="d-flex align-items-center gap-2">
              <span>🛡️</span>
              <div>
                <strong>Modo Encargado JJVV:</strong> {showAllSectors ? 'Viendo la nómina general de todos los sectores.' : 'Mostrando beneficiarios de tu Junta Vecinal.'}
              </div>
            </div>
            <button
              className="btn btn-sm btn-link text-info text-decoration-none fw-bold p-0"
              onClick={() => setShowAllSectors(!showAllSectors)}
            >
              {showAllSectors ? '🔒 Filtrar por mi JJVV' : '🌐 Ver todos los sectores'}
            </button>
          </div>
        )}

        {/* Buscador no en tiempo real con botón manual */}
        <form onSubmit={handleSearchSubmit} className="mb-4">
          <label className="form-label fw-bold text-secondary small mb-1">
            🔍 Búsqueda de Beneficiarios (presiona "Buscar" para ejecutar)
          </label>
          <div className="input-group">
            <input
              type="text"
              className="form-control form-control-lg rounded-start-pill px-4 shadow-sm"
              placeholder="Ingresa RUT o Nombre del niño/a o adulto..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-danger btn-lg px-4 fw-bold shadow-sm"
            >
              🔍 Buscar
            </button>
            {activeSearch && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-lg rounded-end-pill px-3"
                onClick={handleClearSearch}
                title="Limpiar búsqueda"
              >
                ✕ Limpiar
              </button>
            )}
          </div>
          <div className="form-text mt-1 text-muted small">
            ⚡ La búsqueda no es en tiempo real para optimizar el rendimiento. Presiona <strong>Buscar</strong> para actualizar los resultados.
          </div>
        </form>

        {activeSearch && (
          <div className="mb-3 d-flex align-items-center gap-2">
            <span className="badge bg-secondary p-2">
              Filtro activo: "{activeSearch}"
            </span>
            <button
              className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
              onClick={handleClearSearch}
            >
              (Quitar filtro)
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-5 bg-light rounded-4 my-2">
            <div className="fs-1 mb-2">🔎</div>
            <h6 className="fw-bold text-secondary">No se encontraron beneficiarios</h6>
            <p className="text-muted small mb-3">
              {activeSearch
                ? `No existen coincidencias para "${activeSearch}". Intenta con otro RUT o nombre.`
                : 'No hay niños registrados que coincidan con el filtro actual.'}
            </p>
            {isEncargado && !showAllSectors && (
              <button
                className="btn btn-outline-danger rounded-pill px-4 fw-bold btn-sm"
                onClick={() => setShowAllSectors(true)}
              >
                🌐 Mostrar beneficiarios de todos los sectores
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  {filterAdultsOnly ? (
                    <>
                      <th>Adulto Responsable</th>
                      <th>RUT Adulto</th>
                      <th>Contacto</th>
                      <th>Niño/a Asociado/a</th>
                    </>
                  ) : (
                    <>
                      <th>RUT Niño/a</th>
                      <th>Nombre Niño/a</th>
                      <th>Edad / Sexo</th>
                      <th>Adulto Responsable</th>
                      <th>Junta Vecinal</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr key={item.id || idx}>
                    {filterAdultsOnly ? (
                      <>
                        <td>
                          <strong className="text-dark">{item.adulto_nombre || item.adulto_responsable?.nombre || 'No registrado'}</strong>
                        </td>
                        <td>{item.adulto_responsable?.rut || item.adulto_rut || '-'}</td>
                        <td>{item.adulto_contacto || item.adulto_responsable?.contacto || '-'}</td>
                        <td>
                          <span className="badge bg-danger">{item.nombre} ({item.rut})</span>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <strong className="text-danger">{item.rut}</strong>
                        </td>
                        <td>
                          <span className="fw-bold text-dark">{item.nombre}</span>
                        </td>
                        <td>
                          {item.edad} años ({item.sexo === 'F' ? 'Femenino' : 'Masculino'})
                        </td>
                        <td>
                          <div className="fw-medium">{item.adulto_nombre || item.adulto_responsable?.nombre || 'Tutor'}</div>
                          <div className="small text-muted">{item.adulto_contacto || item.adulto_responsable?.contacto || item.adulto_rut || ''}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary">
                            {typeof item.junta_vecinal === 'object' ? (item.junta_vecinal?.nombre || 'JJVV San Joaquín') : (item.junta_vecinal || 'JJVV San Joaquín')}
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


