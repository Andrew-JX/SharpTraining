import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'tdesign-react';
import 'tdesign-react/esm/style/index.js';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider globalConfig={{}}>
      <App />
    </ConfigProvider>
  </StrictMode>,
);
