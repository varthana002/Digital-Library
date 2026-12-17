import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import BooksCatalogPage from './pages/BooksCatalogPage';
import TopTenPage from './pages/TopTenPage';
import ReaderPage from './pages/ReaderPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MyShelfPage from './pages/MyShelfPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

const AppShell = () => {
  const location = useLocation();
  const isReaderRoute = location.pathname.startsWith('/read/');

  return (
    <div className="min-h-screen flex flex-col">
      {!isReaderRoute && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books" element={<BooksCatalogPage />} />
          <Route path="/top-10" element={<TopTenPage />} />
          <Route path="/read/:id" element={<ReaderPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/my-shelf" element={<MyShelfPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Routes>
      </div>
      {!isReaderRoute && <Footer />}
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
);

export default App;
