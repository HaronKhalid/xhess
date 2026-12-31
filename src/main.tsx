import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';
import { setUpBack } from './lib/native';
createRoot(document.getElementById('root')!).render(<App />);
void setUpBack();
