import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { NotificationProvider } from './context/NotificationContext';
import { installSovereignFetchInterceptor } from './lib/sovereignSecurity';
import './index.css';

installSovereignFetchInterceptor();

// Prevent ResizeObserver loop limit errors from crashing or showing generic Script errors in iframe runtimes.
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    if (
      e.message &&
      (e.message.includes('ResizeObserver') ||
       e.message.includes('ResizeObserver loop limit exceeded') ||
       e.message.includes('ResizeObserver loop completed with undelivered notifications.'))
    ) {
      e.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NotificationProvider>
      <App />
    </NotificationProvider>
  </StrictMode>,
);

