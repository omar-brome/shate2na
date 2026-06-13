import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './hooks/useLanguage';
import { ThemeProvider } from './hooks/useTheme';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import BeachList from './pages/BeachList';
import BeachDetail from './pages/BeachDetail';
import SubmitReview from './pages/SubmitReview';
import MapView from './pages/MapView';

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/beaches" element={<BeachList />} />
            <Route path="/top" element={<BeachList topRated />} />
            <Route path="/beaches/:id" element={<BeachDetail />} />
            <Route path="/beaches/:id/review" element={<SubmitReview />} />
            <Route path="/map" element={<MapView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Navbar />
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}
