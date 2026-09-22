import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function SearchBox() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Por favor ingresa un RUT o nombre válido.');
      return;
    }
    setError('');
    setLoading(true);
    setResults(null);

    try {
      // Usamos el cliente de Supabase para consultar la tabla
      const { data, error } = await supabase
        .from('beneficiario')
        .select('*')
        .or(`rut.ilike.%${query}%,nombre.ilike.%${query}%`);

      if (error) throw error;
      setResults(data);
    } catch (err) {
      console.error(err);
      setError('Ocurrió un error al buscar en Supabase. Revisa tus credenciales.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container position-relative" style={{ marginTop: '-40px', zIndex: 10 }}>
      <div 
        className="p-4 p-md-5 rounded-4 shadow" 
        style={{ background: 'linear-gradient(to right, var(--primary-red), var(--dark-red))', color: 'white' }}
      >
        <div className="d-flex flex-column flex-lg-row align-items-center justify-content-between gap-4">
          <div className="text-center text-lg-start">
            <h2 className="fw-bold mb-2">Buscador de Beneficiarios</h2>
            <p className="mb-0 opacity-75">Verifica si tu niño está inscrito en la lista de regalos.</p>
          </div>
          
          <div className="d-flex flex-column flex-sm-row w-100" style={{ maxWidth: '500px' }}>
            <input 
              type="text" 
              className="form-control form-control-lg rounded-pill px-4 mb-2 mb-sm-0 me-sm-2 border-0" 
              placeholder="Ej. 12345678-9 o Nombre"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button className="btn btn-dark rounded-pill px-4 fw-bold" onClick={handleSearch}>
              Consultar
            </button>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {(loading || results || error) && (
        <div className="mt-4 p-4 glass">
          <h4 className="mb-3 text-dark">Resultados:</h4>
          {loading && <div className="text-center"><div className="spinner-border text-danger" role="status"><span className="visually-hidden">Buscando...</span></div> <p>Buscando...</p></div>}
          {error && <p className="text-danger fw-bold">{error}</p>}
          {results && results.length === 0 && <p className="text-muted fst-italic">No se encontraron niños con ese RUT o nombre.</p>}
          {results && results.length > 0 && (
            <ul className="list-unstyled">
              {results.map((child, idx) => (
                <li key={idx} className="bg-white p-3 rounded shadow-sm mb-2 d-flex justify-content-between align-items-center border-start border-4 border-success">
                  <div>
                    <strong style={{ fontSize: '1.1rem' }}>{child.nombre}</strong><br />
                    <span className="text-muted small">RUT: {child.rut}</span>
                  </div>
                  <span className="badge rounded-pill bg-success px-3 py-2 fs-6">✔️ Inscrito</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
