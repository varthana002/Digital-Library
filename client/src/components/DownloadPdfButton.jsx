import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Download, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { downloadBookPdf } from '../utils/downloadBookPdf';

const DownloadPdfButton = ({
  book = null,
  bookId = null,
  targetLang = 'en',
  translatedPages = {},
  label = 'PDF',
  title = 'Download full book as PDF',
  className = '',
  iconOnly = false,
  onPaymentRequired = null,
}) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [downloading, setDownloading] = useState(false);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    if (downloading) return;

    setDownloading(true);
    try {
      await downloadBookPdf({ book, bookId, targetLang, translatedPages });
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      } else if (err.code === 'PAYMENT_REQUIRED' && onPaymentRequired) {
        onPaymentRequired(err.book || book);
      } else {
        console.error('PDF download failed:', err);
      }
    } finally {
      setDownloading(false);
    }
  };

  const resolvedTitle = isAuthenticated ? title : 'Sign in to download PDF';

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={downloading}
      title={resolvedTitle}
      aria-label={resolvedTitle}
      className={`inline-flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors ${className}`}
    >
      {downloading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : (
        <Download className="h-3.5 w-3.5 shrink-0" />
      )}
      {!iconOnly && <span>{downloading ? 'Preparing...' : label}</span>}
    </button>
  );
};

export default DownloadPdfButton;
