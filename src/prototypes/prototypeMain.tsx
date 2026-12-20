import React from 'react';
import ReactDOM from 'react-dom/client';

import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/outfit/800.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';

import '../styles/tokens.css';
import '../styles/app.css';
import { PrototypePickerApp } from './PrototypePickerApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PrototypePickerApp />
  </React.StrictMode>
);
