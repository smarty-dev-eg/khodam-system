import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './components/Toast';
import { configError } from './lib/firebase';
// ورقة V4.0 أولًا: هي مصدر الرموز والمكوّنات، وبعدها طبقة التطبيق الرقيقة.
import './styles/style.css';
import './styles/app.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {configError ? (
      <App />
    ) : (
      <HashRouter>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </HashRouter>
    )}
  </React.StrictMode>,
);
