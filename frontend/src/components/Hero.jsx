import React from 'react';

export default function Hero() {
  const images = [
    'https://images.unsplash.com/photo-1543330089-ca2ce8348b0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1482517967863-00e15c9b44be?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512389142860-9c449e58a543?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  ];

  return (
    <div style={{ position: 'relative', width: '100%', height: '500px', backgroundColor: '#000', overflow: 'hidden' }}>
      
      {/* Background Grid */}
      <div className="d-flex w-100 h-100">
        <div style={{ flex: 1, backgroundImage: `url(${images[0]})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.6 }}></div>
        <div className="d-none d-md-block" style={{ flex: 1, backgroundImage: `url(${images[1]})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.6 }}></div>
        <div className="d-none d-lg-block" style={{ flex: 1, backgroundImage: `url(${images[2]})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.6 }}></div>
      </div>

      {/* Overlay Content */}
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', color: 'white', width: '90%', maxWidth: '800px', zIndex: 10 }}>
        <h1 className="display-4 fw-bold mb-3" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.8)' }}>
          Campaña Navideña<br />Municipalidad San Joaquín
        </h1>
        <p className="lead mb-4" style={{ textShadow: '1px 1px 5px rgba(0,0,0,0.8)' }}>
          Unidos para entregar alegría y regalos a todos los niños de nuestro sector.
        </p>
        <button className="btn btn-light btn-lg rounded-pill px-5 text-danger fw-bold shadow">
          Descubrir más
        </button>
      </div>
    </div>
  );
}
