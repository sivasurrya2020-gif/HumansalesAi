import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './utils/authContext';
import { ThemeProvider } from './utils/themeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PerformanceTierProvider } from './components/three/PerformanceTierContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary fallbackTitle="HumanSales AI encountered an unexpected error">
    <ThemeProvider>
      <PerformanceTierProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PerformanceTierProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
