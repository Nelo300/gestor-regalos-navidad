import React from 'react';

export default function NosotrosGallery() {
  const photos = [
    'https://images.unsplash.com/photo-1543881473-b31c90dc146e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1529156069898-49953eb1b5ce?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1511632765486-a01980e01a18?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80'
  ];

  return (
    <div id="nosotros" className="container my-5 py-5">
      <div className="row align-items-center">
        <div className="col-lg-6 mb-4 mb-lg-0 pe-lg-5">
          <h2 style={{ color: 'var(--primary-red)', fontSize: '2.5rem', marginBottom: '1rem', fontWeight: 'bold' }}>
            Municipalidad San Joaquín
          </h2>
          <p className="fs-5 text-secondary" style={{ lineHeight: '1.6' }}>
            Trabajamos activamente junto a las Juntas Vecinales por el bienestar de todos los sectores de nuestra comuna. Cada año, la Municipalidad de San Joaquín coordina la recolección, ordenamiento y entrega de regalos para los niños y niñas.
          </p>
          <p className="fs-5 text-secondary" style={{ lineHeight: '1.6' }}>
            Nuestro objetivo no es solo entregar un juguete, sino fortalecer los lazos vecinales, crear espacios de encuentro y demostrar que juntos podemos construir un barrio más solidario y unido.
          </p>
          
          <ul className="list-unstyled mt-4 fs-5">
            <li className="mb-2 fw-semibold text-danger">• <span className="ms-2 text-dark">Más de 10 Juntas Vecinales unidas</span></li>
            <li className="mb-2 fw-semibold text-danger">• <span className="ms-2 text-dark">Cientos de voluntarios y vecinos</span></li>
            <li className="mb-2 fw-semibold text-danger">• <span className="ms-2 text-dark">Transparencia total en el proceso</span></li>
          </ul>
        </div>
        <div className="col-lg-6">
          <div className="row g-3">
            {photos.map((src, idx) => (
              <div className="col-6" key={idx}>
                <img 
                  src={src} 
                  alt={`Comunidad ${idx + 1}`} 
                  className="w-100 rounded-4 shadow-sm"
                  style={{ height: '220px', objectFit: 'cover', transition: 'transform 0.3s' }}
                  onMouseOver={e => e.currentTarget.style.transform = 'scale(1.03)'}
                  onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
