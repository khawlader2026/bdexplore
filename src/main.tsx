import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './lib/i18n';
import { SeasonThemeProvider } from './lib/seasonTheme';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LanguageProvider>
      <SeasonThemeProvider>
        <App />
      </SeasonThemeProvider>
    </LanguageProvider>
  </ErrorBoundary>,
);
