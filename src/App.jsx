import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './context/AppContext';
import { LocationProvider } from './context/LocationContext';
import { pageView } from './services/metrics';

// --- BİLEŞENLER ---
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { AuthModal, OfficeRequestModal, LegalModal, FeedbackModal } from './components/Modals';

// --- SAYFALAR ---
import Home from './pages/Home';
import MenuPage from './pages/MenuPage';
import LocationsPage from './pages/LocationsPage';
import AppPage from './pages/AppPage';
import Profile from './pages/Profile';

// 👇 DİKKAT: Süslü parantez YOK. Çünkü AdminPage.jsx "export default" kullanıyor.
import AdminPage from './pages/AdminPage';

const SeoAndAnalytics = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    const id = window.setTimeout(pageView, 0);
    return () => clearTimeout(id);
  }, [location.pathname]);

  return (
    <Helmet>
      <title>BeeCup | Şehrin En Taze Molası</title>
    </Helmet>
  );
};

import ChatWidget from './components/ChatWidget';

const MainLayout = () => {
  const admin = useLocation().pathname === '/admin';
  return (
    <div className="min-h-screen bg-[#F7F9F4] text-[#132A13] font-sans">
      {!admin && <Navbar />}
      <SeoAndAnalytics />

      <AuthModal />
      <OfficeRequestModal />
      <FeedbackModal />
      <LegalModal />
      {!admin && <ChatWidget />}

      <main className="flex-grow pt-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/uygulama" element={<AppPage />} />
          <Route path="/beebul" element={<LocationsPage />} />
          <Route path="/profil" element={<Profile />} />

          {/* Admin Rotası */}
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>

      {!admin && <Footer />}
    </div>
  );
};



const App = () => (
  <HelmetProvider>
    <AppProvider>
      <LocationProvider>
        <MainLayout />
      </LocationProvider>
    </AppProvider>
  </HelmetProvider>
);

export default App;
