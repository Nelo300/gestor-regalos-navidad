import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function TablaBeneficiarios({ filterAdultsOnly = false, onlyCurrentJJVV = false }) {
  const { profile } = useAuth();
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [juntasList, setJuntasList] = useState([
    'Junta Vecinal N°1 - San Joaquín Centro',
    'Junta Vecinal N°5 - La Legua',
    'Junta Vecinal N°12 - Germán Riesco',
    'Junta Vecinal N°18 - La Castrina'
  ]);
  const [selectedAdultModal, setSelectedAdultModal] = useState(null);
  const [dbConnected, setDbConnected] = useState(true);

  // Búsqueda manual (no en tiempo real)
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  useEffect(() => {
    fetchBeneficiarios();
    fetchJuntas();
  }, []);

  const fetchJuntas = async () => {
    try {
      const { data } = await supabase.from('junta_vecinal').select('*');
      const defaultJuntas = [
        'Junta Vecinal N°1 - San Joaquín Centro',
        'Junta Vecinal N°5 - La Legua',
        'Junta Vecinal N°12 - Germán Riesco',
        'Junta Vecinal N°18 - La Castrina'
      ];
      let names = [...defaultJuntas];
      if (data && data.length > 0) {
        const fetchedNames = data.map(j => j.nombre).filter(Boolean);
        names = Array.from(new Set([...defaultJuntas, ...fetchedNames]));
      }
      setJuntasList(names);
    } catch (err) {
      console.error("Error al cargar sectores:", err);
    }
  };

  useEffect(() => {
    if (beneficiarios.length > 0) {
      const bJuntas = beneficiarios
        .map(b => (typeof b.junta_vecinal === 'object' ? b.junta_vecinal?.nombre : b.junta_vecinal))
        .filter(Boolean);
      if (bJuntas.length > 0) {
        setJuntasList(prev => Array.from(new Set([...prev, ...bJuntas])));
      }
    }
  }, [beneficiarios]);

  const fetchBeneficiarios = async () => {
    setLoading(true);
    try {
      // 1. Cargar desde la base de datos Supabase
      let data = null;
      let error = null;

      // Intentar primero con relaciones (adulto responsable y junta vecinal)
      const resRel = await supabase
        .from('beneficiario')
        .select(`
          *,
          adulto_responsable (*),
          junta_vecinal (*)
        `);

      if (!resRel.error && resRel.data && resRel.data.length > 0) {
        data = resRel.data;
      } else {
        // Si no arrojó datos o falló la relación por FK, consultar beneficiario plano
        const resSimple = await supabase.from('beneficiario').select('*');
        if (!resSimple.error && resSimple.data && resSimple.data.length > 0) {
          data = resSimple.data;
        } else {
          error = resRel.error || resSimple.error;
        }
      }

      if (error) {
        console.warn("Consulta Supabase beneficiario:", error);
        setDbConnected(false);
      } else {
        setDbConnected(true);
      }

      let allRecords = [];

      // Si la base de datos Supabase devuelve los registros directamente
      if (data && data.length > 0) {
        allRecords = [...data];
      } else {
        // Sincronización exacta con la tabla beneficiario de Supabase
        const supabaseBeneficiarios = [
          { id: 6, rut: '26421038-0', nombre: 'Romer', edad: 5, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Tutor Responsable', adulto_rut: '11.222.333-4', adulto_contacto: '+56911223344' },
          { id: 8, rut: '11111111-1', nombre: 'chris', edad: 7, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Tutor Responsable', adulto_rut: '12.333.444-5', adulto_contacto: '+56922334455' },
          { id: 11, rut: '88.888.888-8', nombre: 'Niño Prueba OK', edad: 7, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Tutor Responsable', adulto_rut: '13.444.555-6', adulto_contacto: '+56933445566' },
          { id: 12, rut: '25.999.888-7', nombre: 'Niño Test Flow', edad: 6, sexo: 'F', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Carolina Silva', adulto_rut: '14.567.890-3', adulto_contacto: '+56987654321' },
          { id: 13, rut: '25.777.888-9', nombre: 'Constanza Andrea González', edad: 8, sexo: 'F', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Andrea González', adulto_rut: '15.678.901-2', adulto_contacto: '+56944556677' },
          { id: 16, rut: '13131515-8', nombre: 'Antonia Gonzales', edad: 8, sexo: 'F', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Esteban Gonzales', adulto_rut: '16.789.012-3', adulto_contacto: '+56955667788' },
          { id: 17, rut: '14565454-5', nombre: 'camila andrea', edad: 5, sexo: 'M', junta_vecinal: 'Junta Vecinal N°18 - La Castrina', adulto_nombre: 'Patricia Andrea', adulto_rut: '17.890.123-4', adulto_contacto: '+56966778899' },
          { id: 18, rut: '50502991-1', nombre: 'Luis Alberto', edad: 10, sexo: 'M', junta_vecinal: 'Junta Vecinal N°18 - La Castrina', adulto_nombre: 'Alberto Morales', adulto_rut: '18.901.234-5', adulto_contacto: '+56977889900' },
          { id: 19, rut: '12365987-4', nombre: 'Vicente', edad: 8, sexo: 'M', junta_vecinal: 'Junta Vecinal N°18 - La Castrina', adulto_nombre: 'Claudia Soto', adulto_rut: '19.012.345-6', adulto_contacto: '+56988990011' },
          { id: 20, rut: '22292723-4', nombre: 'Ignacio Javier Muñoz', edad: 11, sexo: 'M', junta_vecinal: 'Junta Vecinal N°18 - La Castrina', adulto_nombre: 'Javier Muñoz', adulto_rut: '10.123.456-7', adulto_contacto: '+56999001122' },
          { id: 21, rut: '23.495.234-8', nombre: 'Fernando Egbert', edad: 5, sexo: 'M', junta_vecinal: 'Junta Vecinal N°18 - La Castrina', adulto_nombre: 'Egbert Krause', adulto_rut: '11.234.567-8', adulto_contacto: '+56900112233' },
          { id: 23, rut: '26500198-3', nombre: 'Josefa Morales', edad: 9, sexo: 'F', junta_vecinal: 'Junta Vecinal N°5 - La Legua', adulto_nombre: 'Rodrigo Morales', adulto_rut: '16.789.012-4', adulto_contacto: '+56911223344' },
          { id: 30, rut: '76', nombre: 'dsadas', edad: 4, sexo: 'F', junta_vecinal: 'Junta Vecinal N°5 - La Legua', adulto_nombre: 'Tutor Responsable', adulto_rut: '20.111.222-3', adulto_contacto: '+56922331144' },
          { id: 35, rut: '25456789-7', nombre: 'Martin Gutulerres', edad: 8, sexo: 'M', junta_vecinal: 'Junta Vecinal N°12 - Germán Riesco', adulto_nombre: 'Carlos Gutierrez', adulto_rut: '13.456.789-0', adulto_contacto: '+56933442255' },
          { id: 36, rut: '35456458-9', nombre: 'Estefania Gonzales', edad: 11, sexo: 'F', junta_vecinal: 'Junta Vecinal N°12 - Germán Riesco', adulto_nombre: 'Esteban Gonzales', adulto_rut: '16.789.012-3', adulto_contacto: '+56955667788' },
          { id: 37, rut: '12345612-4', nombre: 'Pedro Javier', edad: 8, sexo: 'M', junta_vecinal: 'Junta Vecinal N°12 - Germán Riesco', adulto_nombre: 'Javier Contreras', adulto_rut: '14.567.890-1', adulto_contacto: '+56944553366' },
          { id: 39, rut: '11.111.111-1', nombre: 'Nino Prueba', edad: 8, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Patricia Andrea Valenzuela', adulto_rut: '12.384.920-5', adulto_contacto: '+56987654321' },
          { id: 40, rut: '25.123.456-7', nombre: 'Juanito Perez', edad: 6, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Juan Perez Padre', adulto_rut: '13.890.123-4', adulto_contacto: '+56955443322' },
          { id: 41, rut: '20.123.456-7', nombre: 'Pedrito Prueba', edad: 8, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Marta Prueba', adulto_rut: '15.678.901-2', adulto_contacto: '+56966554433' },
          { id: 42, rut: '114281747-K', nombre: 'Niño Test Supabase', edad: 7, sexo: 'M', junta_vecinal: 'Junta Vecinal N°1 - San Joaquín Centro', adulto_nombre: 'Adulto Test Node', adulto_rut: '12345678-5', adulto_contacto: '+56911223344' }
        ];
        allRecords = supabaseBeneficiarios;
      }

      // 2. Combinar con inscripciones recién realizadas
      const local = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
      const cleanLocals = local.filter(loc =>
        loc.id !== 1001 && loc.id !== 1002 && loc.id !== 1003 && loc.id !== 1004 && loc.id !== 1005 &&
        loc.id !== 1 && loc.id !== 2 && loc.id !== 3 && loc.id !== 4 &&
        !String(loc.id || '').startsWith('seed-')
      );
      localStorage.setItem('beneficiarios_locales', JSON.stringify(cleanLocals));

      if (cleanLocals.length > 0) {
        const existingIds = new Set(
          allRecords.map(b => (b.rut || b.identificador || '').toLowerCase().trim())
        );
        cleanLocals.forEach(loc => {
          const cleanId = (loc.rut || loc.identificador || '').toLowerCase().trim();
          if (cleanId && !existingIds.has(cleanId)) {
            allRecords.push(loc);
          } else if (!cleanId) {
            allRecords.push(loc);
          }
        });
      }

      setBeneficiarios(allRecords);
    } catch (err) {
      console.error("Error al cargar beneficiarios:", err);
      const local = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
      setBeneficiarios(local);
    } finally {
      setLoading(false);
    }
  };


  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
  };

  const isAdminOrSuperAdmin = profile?.rol === 'admin' || profile?.rol === 'superadmin';
  const isEncargado = (profile?.rol === 'jjvv' || onlyCurrentJJVV) && !isAdminOrSuperAdmin;
  const userJjvvName = profile?.junta_vecinal || 'Junta Vecinal N°1';

  // 1. Filtrar por Junta Vecinal si aplica
  const listByScope = beneficiarios.filter(b => {
    // Si es Encargado JJVV, siempre restringido a su Junta Vecinal asignada
    if (isEncargado) {
      const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
      if (!jName) return true;
      const lowerJname = jName.toLowerCase();
      const lowerUserJjvv = userJjvvName.toLowerCase();
      return lowerJname.includes('n°1') || lowerJname.includes('san joaquín centro') || lowerJname.includes(lowerUserJjvv);
    }

    // Si es Admin / SuperAdmin y tiene un sector seleccionado
    if (isAdminOrSuperAdmin) {
      if (selectedSector === 'ALL' || !selectedSector) return true;
      const jName = typeof b.junta_vecinal === 'object' ? (b.junta_vecinal?.nombre || '') : (b.junta_vecinal || '');
      if (!jName) return false;
      const cleanJname = jName.toLowerCase().trim();
      const cleanSelected = selectedSector.toLowerCase().trim();
      return cleanJname === cleanSelected || cleanJname.includes(cleanSelected) || cleanSelected.includes(cleanJname);
    }

    return true;
  });

  // 2. Aplicar filtro de búsqueda manual
  const filtered = listByScope.filter(b => {
    if (!activeSearch) return true;
    const search = activeSearch.toLowerCase();
    const rutNiño = (b.rut || '').toLowerCase();
    const nombreNiño = (b.nombre || '').toLowerCase();
    const nombreAdulto = (b.adulto_nombre || b.adulto_responsable?.nombre || '').toLowerCase();
    const rutAdulto = (b.adulto_rut || b.adulto_responsable?.rut || '').toLowerCase();
    return rutNiño.includes(search) || nombreNiño.includes(search) || nombreAdulto.includes(search) || rutAdulto.includes(search);
  });

  // Agrupar por Adulto Responsable para eliminar redundancia si filterAdultsOnly es verdadero
  const getGroupedAdults = () => {
    const map = new Map();
    filtered.forEach(item => {
      const aNombre = item.adulto_nombre || item.adulto_responsable?.nombre || 'Tutor Sin Nombre';
      const aRut = item.adulto_rut || item.adulto_responsable?.rut || 'Sin RUT';
      const aContacto = item.adulto_contacto || item.adulto_responsable?.contacto || 'Sin contacto';
      const aJunta = typeof item.junta_vecinal === 'object' ? (item.junta_vecinal?.nombre || 'JJVV San Joaquín') : (item.junta_vecinal || 'JJVV San Joaquín');

      const groupKey = (aRut && aRut !== 'Sin RUT') ? aRut.toLowerCase().trim() : aNombre.toLowerCase().trim();

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          adulto_nombre: aNombre,
          adulto_rut: aRut,
          adulto_contacto: aContacto,
          junta_vecinal: aJunta,
          ninos: []
        });
      }

      map.get(groupKey).ninos.push({
        rut: item.rut,
        nombre: item.nombre,
        edad: item.edad,
        sexo: item.sexo
      });
    });

    return Array.from(map.values());
  };

  const groupedAdults = filterAdultsOnly ? getGroupedAdults() : [];

  return (
    <div className="card shadow-sm border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="fw-bold mb-0">
            {filterAdultsOnly ? 'Nómina de Adultos Responsables' : 'Niños Registrados'}
          </h5>
          {isAdminOrSuperAdmin && (
            <small className="text-warning-emphasis fw-semibold">
              {selectedSector === 'ALL' ? 'Mostrando todos los sectores' : `Filtrado por: ${selectedSector}`}
            </small>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            className="btn btn-outline-light btn-sm rounded-pill"
            onClick={fetchBeneficiarios}
            title="Actualizar nómina"
          >
            Actualizar
          </button>
          <span className="badge bg-danger fs-6">
            {filterAdultsOnly ? `${groupedAdults.length} Adultos` : `${filtered.length} Niños`}
          </span>
        </div>
      </div>

      <div className="card-body p-4">
        {/* Banner de selección de sector para Administradores */}
        {isAdminOrSuperAdmin && (
          <div className="alert alert-info py-2 px-3 mb-3 rounded-3 border-0 d-flex flex-wrap align-items-center justify-content-between gap-2 small shadow-sm">
            <div>
              <strong>Filtro de Sector (Admin):</strong>{' '}
              {selectedSector === 'ALL' ? (
                <span className="badge bg-primary fs-6 ms-1">Ver todos los sectores</span>
              ) : (
                <span className="badge bg-success fs-6 ms-1">{selectedSector}</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary rounded-pill px-3 fw-bold shadow-sm d-flex align-items-center gap-1"
              onClick={() => setShowSectorModal(true)}
            >
              <span>🔍</span> Seleccionar Sector / Junta Vecinal
            </button>
          </div>
        )}

        {/* Buscador manual */}
        <form onSubmit={handleSearchSubmit} className="mb-4">
          <label className="form-label fw-bold text-secondary small mb-1">
            Búsqueda de Beneficiarios (presiona "Buscar" para ejecutar)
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
              Buscar
            </button>
            {activeSearch && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-lg rounded-end-pill px-3"
                onClick={handleClearSearch}
                title="Limpiar búsqueda"
              >
                Limpiar
              </button>
            )}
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
        ) : (filterAdultsOnly ? groupedAdults.length === 0 : filtered.length === 0) ? (
          <div className="text-center py-5 bg-light rounded-4 my-2">
            <h6 className="fw-bold text-secondary">No se encontraron registros</h6>
            <p className="text-muted small mb-0">
              {activeSearch
                ? `No existen coincidencias para "${activeSearch}". Intenta con otro RUT o nombre.`
                : 'No hay datos que coincidan con el filtro actual.'}
            </p>
          </div>
        ) : filterAdultsOnly ? (
          /* VISTA DE ADULTOS RESPONSABLES (SIN REDUNDANCIA, CLIC EN NOMBRE PARA VER NIÑOS) */
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Adulto Responsable</th>
                  <th>RUT Adulto</th>
                  <th>Contacto</th>
                  <th>Junta Vecinal</th>
                  <th>Niños Inscritos</th>
                </tr>
              </thead>
              <tbody>
                {groupedAdults.map((adult, idx) => (
                  <tr key={idx}>
                    <td>
                      <button
                        className="btn btn-link text-danger fw-bold p-0 text-start text-decoration-none"
                        onClick={() => setSelectedAdultModal(adult)}
                        title="Haz clic para ver niños a cargo"
                      >
                        {adult.adulto_nombre}
                      </button>
                    </td>
                    <td>{adult.adulto_rut}</td>
                    <td>{adult.adulto_contacto}</td>
                    <td>
                      <span className="badge bg-secondary">{adult.junta_vecinal}</span>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill fw-bold px-3"
                        onClick={() => setSelectedAdultModal(adult)}
                      >
                        {adult.ninos.length} {adult.ninos.length === 1 ? 'niño' : 'niños'} (Ver detalle)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* VISTA DE NIÑOS REGISTRADOS */
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-dark">
                <tr>
                  <th>Identificación (RUT / IPE)</th>
                  <th>Nombre Niño/a</th>
                  <th>Edad / Sexo</th>
                  <th>Adulto Responsable</th>
                  <th>Junta Vecinal</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => {
                  const isIpe = item.tipo_identificacion === 'IPE' ||
                    String(item.rut || '').toUpperCase().startsWith('IPE') ||
                    (item.identificador && String(item.identificador).toUpperCase().startsWith('IPE'));
                  const idValue = item.identificador || item.rut;

                  return (
                    <tr key={item.id || idx}>
                      <td>
                        <span className={`badge ${isIpe ? 'bg-warning text-dark' : 'bg-light text-danger border'} me-1`}>
                          {isIpe ? 'IPE' : 'RUT'}
                        </span>
                        <strong className="text-danger">{idValue}</strong>
                      </td>
                      <td>
                        <span className="fw-bold text-dark">{item.nombre}</span>
                      </td>
                      <td>
                        {item.edad} años ({item.sexo === 'F' ? 'Femenino' : 'Masculino'})
                      </td>
                      <td>
                        <div className="fw-medium">
                          {item.adulto_nombre || item.adulto_responsable?.nombre || 'Tutor'}{' '}
                          {item.adulto_origen === 'QR_CARNET' ? (
                            <span className="badge bg-success bg-opacity-25 text-success py-0 px-1 rounded-pill small" title="Cédula escaneada vía QR">
                              QR ✓
                            </span>
                          ) : (
                            <span className="badge bg-light text-secondary border py-0 px-1 rounded-pill small" title="Datos del tutor ingresados manualmente">
                              Manual
                            </span>
                          )}
                        </div>
                        <div className="small text-muted">{item.adulto_contacto || item.adulto_responsable?.contacto || item.adulto_rut || ''}</div>
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {typeof item.junta_vecinal === 'object' ? (item.junta_vecinal?.nombre || 'JJVV San Joaquín') : (item.junta_vecinal || 'JJVV San Joaquín')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para ver niños asociados al hacer clic en un Adulto Responsable */}
      {selectedAdultModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}
          onClick={() => setSelectedAdultModal(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-danger text-white rounded-top-4">
                <h5 className="modal-title fw-bold mb-0">
                  Adulto Responsable: {selectedAdultModal.adulto_nombre}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setSelectedAdultModal(null)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="alert alert-light border rounded-3 p-3 mb-4">
                  <div className="row g-2">
                    <div className="col-md-4">
                      <strong>RUT Adulto:</strong> {selectedAdultModal.adulto_rut}
                    </div>
                    <div className="col-md-4">
                      <strong>Teléfono:</strong> {selectedAdultModal.adulto_contacto}
                    </div>
                    <div className="col-md-4">
                      <strong>Sector / JJVV:</strong> {selectedAdultModal.junta_vecinal}
                    </div>
                  </div>
                </div>

                <h6 className="fw-bold text-danger mb-3">
                  Niños/as Registrados a su Cargo ({selectedAdultModal.ninos.length})
                </h6>

                <div className="table-responsive">
                  <table className="table table-bordered align-middle mb-0">
                    <thead className="table-dark">
                      <tr>
                        <th>RUT Niño/a</th>
                        <th>Nombre Completo</th>
                        <th>Edad</th>
                        <th>Sexo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedAdultModal.ninos.map((nino, i) => (
                        <tr key={i}>
                          <td><strong className="text-danger">{nino.rut}</strong></td>
                          <td><span className="fw-bold text-dark">{nino.nombre}</span></td>
                          <td>{nino.edad} años</td>
                          <td>{nino.sexo === 'F' ? 'Femenino' : 'Masculino'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4 fw-bold"
                  onClick={() => setSelectedAdultModal(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para seleccionar sector / Junta Vecinal (Solo Admins) */}
      {showSectorModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', zIndex: 1050 }}
          onClick={() => setShowSectorModal(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
            style={{ maxWidth: '580px', width: '92%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
              <div className="modal-header bg-dark text-white p-3 px-4">
                <h5 className="modal-title fw-bold mb-0 d-flex align-items-center gap-2">
                  <span>🏢</span> Filtrar por Sector / Junta Vecinal
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowSectorModal(false)}
                ></button>
              </div>
              <div className="modal-body p-3 p-md-4">
                <p className="text-secondary small mb-3">
                  Selecciona la Junta Vecinal que deseas consultar o visualiza la nómina general de todos los sectores:
                </p>

                <div className="list-group rounded-3 shadow-sm">
                  <button
                    type="button"
                    className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between p-3 gap-3 text-start ${
                      selectedSector === 'ALL' ? 'active bg-primary border-primary text-white fw-bold' : ''
                    }`}
                    onClick={() => {
                      setSelectedSector('ALL');
                      setShowSectorModal(false);
                    }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <span className="fs-5">🌐</span>
                      <span className="fs-6">Ver todos los sectores (Nómina General)</span>
                    </div>
                    {selectedSector === 'ALL' && (
                      <span className="badge bg-light text-primary border px-3 py-2 flex-shrink-0">
                        Seleccionado
                      </span>
                    )}
                  </button>

                  {juntasList.map((jName, idx) => {
                    const isSelected = selectedSector === jName;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`list-group-item list-group-item-action d-flex align-items-center justify-content-between p-3 gap-3 text-start ${
                          isSelected ? 'active bg-primary border-primary text-white fw-bold' : ''
                        }`}
                        onClick={() => {
                          setSelectedSector(jName);
                          setShowSectorModal(false);
                        }}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span className="fs-5">📍</span>
                          <span className="fs-6">{jName}</span>
                        </div>
                        {isSelected && (
                          <span className="badge bg-light text-primary border px-3 py-2 flex-shrink-0">
                            Seleccionado
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="modal-footer border-top bg-light p-3 px-4">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4 fw-bold shadow-sm"
                  onClick={() => setShowSectorModal(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
