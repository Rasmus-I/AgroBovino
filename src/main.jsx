// AgroBovino - Punto de Entrada React en JavaScript
// Reglas: PascalCase estricto, sin guiones bajos, sin tildes

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const ContenedorRaiz = document.getElementById('root');
if (ContenedorRaiz) {
  createRoot(ContenedorRaiz).render(<App />);
}
