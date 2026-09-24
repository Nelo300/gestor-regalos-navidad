import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function TablaBeneficiarios({ filterAdultsOnly = false }) {
  const [beneficiarios, setBeneficiarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    fetchBeneficiarios();
  }, []);

  const fetchBeneficiarios = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('beneficiario')
        .select(`
          *,
          adulto_responsable (*),
          junta_vecinal (*)
        `);

      if (!error && data && data.length > 0) {
        setBeneficiarios(data);
      } else {
        // Cargar respaldo local
        const local = JSON.parse(localStorage.getItem('beneficiarios_locales') || '[]');
        if (local.length === 0) {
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
              junta_vecinal: 'Junta Vecinal N°1'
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
              junta_vecinal: 'Junta Vecinal N°5'
            }
          ];
          setBeneficiarios(sampleData);
          localStorage.setItem('beneficiarios_locales', JSON.stringify(sampleData));
        } else {
          setBeneficiarios(local);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = beneficiarios.filter(b => {
    const search = filterText.toLowerCase();
    const rutNiño = (b.rut || '').toLowerCase();
    const nombreNiño = (b.nombre || '').toLowerCase();
    const nombreAdulto = (b.adulto_nombre || b.adulto_responsable?.nombre || '').toLowerCase();
    const rutAdulto = (b.adulto_rut || b.adulto_responsable?.rut || '').toLowerCase();

    return rutNiño.includes(search) || nombreNiño.includes(search) || nombreAdulto.includes(search) || rutAdulto.includes(search);
  });

  return (
    <div className="card shadow border-0 rounded-4 glass">
      <div className="card-header bg-dark text-white p-3 rounded-top-4 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0">
          {filterAdultsOnly ? '👨‍👩‍👧 Nómina de Adultos Responsables' : '🎁 Nómina Oficial de Niños/as Beneficiarios'}
        </h5>
        <span className="badge bg-success fs-6">{filtered.length} Registrados</span>
      </div>

      <div className="card-body p-4">
        <div className="mb-4">
          <input
            type="text"
            className="form-control form-control-lg rounded-pill px-4 shadow-sm"
            placeholder="🔎 Buscar por RUT o Nombre de niño o adulto..."
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-4 text-muted fst-italic">
            No se encontraron registros que coincidan con la búsqueda.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle">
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
                        <td>{item.adulto_rut || item.adulto_responsable?.rut || '-'}</td>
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
                            {item.junta_vecinal || item.junta_vecinal?.nombre || 'JJVV San Joaquín'}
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
