import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  X,
  Lock,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Copy,
  Check,
  Loader2,
  Smartphone,
  Sparkles,
  QrCode,
  ScanLine,
  Upload,
  Camera,
  Download,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookCover3D from './BookCover3D';
import DownloadPdfButton from './DownloadPdfButton';

const GooglePayLogo = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 shadow-sm border border-slate-200">
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
    <span className="text-xs font-bold tracking-tight text-slate-800">GPay</span>
  </span>
);

const UPI_HANDLES = ['@okaxis', '@okicici', '@oksbi', '@okhdfcbank'];

const parseUpiPayload = (rawText) => {
  if (!rawText) return null;
  if (rawText.startsWith('upi://') || rawText.startsWith('tez://')) {
    try {
      const queryPart = rawText.split('?')[1] || '';
      const params = new URLSearchParams(queryPart);
      return {
        raw: rawText,
        pa: params.get('pa') || '',
        pn: params.get('pn') || 'Google Pay Merchant',
        am: params.get('am') || '',
        tr: params.get('tr') || '',
      };
    } catch {
      return { raw: rawText, pa: '', pn: 'UPI QR', am: '', tr: '' };
    }
  }
  return { raw: rawText, pa: rawText, pn: 'Scanned QR', am: '', tr: '' };
};

const CUSTOM_QR_IMAGE = '/gpay-qr.png';

const buildLocalUpiLink = (book, orderRef = 'RZPUAo3YB5r6SZ2pGqrv2') => {
  const params = new URLSearchParams({
    ver: '01',
    mode: '19',
    pa: 'random@razorpay',
    pn: 'JAYAVARTHANAJ',
    tr: orderRef,
    cu: 'INR',
    mc: '8220',
    qrMedium: '04',
    tn: `PaymenttoJAYAVARTHANAJ - ${(book?.title || 'Digital Library').slice(0, 28)}`,
    am: Number(book?.price || 149).toFixed(2),
  });
  return `upi://pay?${params.toString()}`;
};

const BookRequestPayModal = ({
  book,
  isOpen,
  onClose,
  onPurchased,
  initialStep = 'decision',
  hidePreviewButton = false,
}) => {
  const { isAuthenticated, user, login, register, markBookPurchasedLocal } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(initialStep); // 'decision' | 'gpay' | 'success'
  const [gpayTab, setGpayTab] = useState('qr'); // 'qr' | 'camera' | 'image'
  const [orderData, setOrderData] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [upiId, setUpiId] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [quickName, setQuickName] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickPassword, setQuickPassword] = useState('');

  // Scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scannedInfo, setScannedInfo] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const scanRafRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (scanRafRef.current) {
      cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setError('');
    setCameraError('');
    setScannedInfo(null);
    setOrderData(null);
    setReceipt(null);
    setQrDataUrl('');
    setCopiedUpi(false);
    setGpayTab('qr');
    setStep(initialStep);

    const handleName = (user?.email?.split('@')[0] || 'reader').replace(/[^a-zA-Z0-9._-]/g, '');
    setUpiId(handleName ? `${handleName}@okaxis` : 'reader@okaxis');

    // Immediately display the custom Razorpay / GPay UPI QR image
    if (book?._id) {
      const previewRef = `VLM${String(book._id).slice(-6).toUpperCase()}`;
      const fallbackUpi = buildLocalUpiLink(book, previewRef);
      setQrDataUrl(CUSTOM_QR_IMAGE);

      setOrderData({
        order: {
          orderRef: previewRef,
          amount: book.price,
          currency: 'INR',
          merchantUpi: 'random@razorpay',
          merchantName: 'JAYA VARTHANA J • Digital Library',
        },
        upiDeepLink: fallbackUpi,
      });
    }

    if (initialStep === 'gpay' && book?._id) {
      initiateGPayOrder();
    }

    return () => stopCamera();
  }, [isOpen, initialStep, book?._id, stopCamera]);

  useEffect(() => {
    if (gpayTab !== 'camera' || step !== 'gpay') {
      stopCamera();
    }
  }, [gpayTab, step, stopCamera]);

  if (!isOpen || !book) return null;

  async function initiateGPayOrder() {
    setStep('gpay');
    setError('');

    if (!isAuthenticated) {
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/payments/create-order', { bookId: book._id });
      setOrderData(data);
      setQrDataUrl(CUSTOM_QR_IMAGE);
    } catch (err) {
      if (err.response?.data?.alreadyOwned) {
        markBookPurchasedLocal(book._id);
        onPurchased?.(book);
        onClose();
        return;
      }
      setError(err.response?.data?.message || 'Unable to start Google Pay checkout.');
    } finally {
      setLoading(false);
    }
  }

  const ensureOrderAndConfirm = async (customUpi) => {
    setLoading(true);
    setError('');
    try {
      let activeOrderId = orderData?.order?._id;
      if (!activeOrderId) {
        const { data: created } = await api.post('/payments/create-order', { bookId: book._id });
        setOrderData(created);
        activeOrderId = created.order._id;
      }
      const { data } = await api.post('/payments/confirm', {
        orderId: activeOrderId,
        upiId: (customUpi ?? upiId).trim(),
      });
      stopCamera();
      markBookPurchasedLocal(book._id, data.purchasedBooks);
      setReceipt(data.order);
      setStep('success');
      onPurchased?.(book, data.order);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm GPay payment.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRegisterAndLoadOrder = async (e) => {
    e.preventDefault();
    if (!quickName.trim() || !quickEmail.trim() || quickPassword.length < 6) {
      setError('Enter your name, email, and a password (min 6 characters).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register({ name: quickName.trim(), email: quickEmail.trim(), password: quickPassword });
      const { data } = await api.post('/payments/create-order', { bookId: book._id });
      setOrderData(data);
      setQrDataUrl(CUSTOM_QR_IMAGE);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create reader account right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignInAndLoadOrder = async () => {
    setLoading(true);
    setError('');
    try {
      await login('reader@vellum.io', 'Reader@123');
      const { data } = await api.post('/payments/create-order', { bookId: book._id });
      setOrderData(data);
      setQrDataUrl(CUSTOM_QR_IMAGE);
    } catch (err) {
      if (err.response?.data?.alreadyOwned) {
        markBookPurchasedLocal(book._id);
        onPurchased?.(book);
        onClose();
        return;
      }
      setError(err.response?.data?.message || 'Could not sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  const confirmOrderPayment = async (customUpi) => {
    if (!isAuthenticated) {
      setError('Please sign in (or click 1-Click Demo Reader below) to complete & save your purchase.');
      return;
    }
    await ensureOrderAndConfirm(customUpi);
  };

  const handleConfirmGPay = async (e) => {
    e.preventDefault();
    await confirmOrderPayment(upiId);
  };

  const handleDecodedQR = (rawText) => {
    const parsed = parseUpiPayload(rawText);
    if (!parsed) return;
    stopCamera();
    setScannedInfo(parsed);
    setError('');
  };

  const startCameraScanner = async () => {
    setCameraError('');
    setScannedInfo(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is unavailable in this browser. Try "Scan QR Image" tab instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play().catch(() => {});

        const scanFrame = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || !streamRef.current) return;

          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              handleDecodedQR(code.data);
              return;
            }
          }
          scanRafRef.current = requestAnimationFrame(scanFrame);
        };

        scanRafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setCameraError(
        'Camera permission was denied or no webcam was detected. You can use the "Scan QR Image" tab below.'
      );
      stopCamera();
    }
  };

  const decodeQrFromImageSrc = (src) => {
    setError('');
    setScannedInfo(null);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        handleDecodedQR(code.data);
      } else {
        setError('No readable GPay / UPI QR code found in that image.');
      }
    };
    img.onerror = () => setError('Could not read the selected image file.');
    img.src = src;
  };

  const handleUploadQrImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        decodeQrFromImageSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeclineOrCancel = async () => {
    stopCamera();
    if (orderData?.order?._id && step === 'gpay') {
      api.post('/payments/cancel', { orderId: orderData.order._id }).catch(() => {});
    }
    onClose();
  };

  const handleCopyUpi = () => {
    if (!orderData?.order?.merchantUpi) return;
    navigator.clipboard?.writeText(orderData.order.merchantUpi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleDownloadQr = () => {
    const link = document.createElement('a');
    link.href = CUSTOM_QR_IMAGE;
    link.download = `BHIM-UPI-GPay-QR.png`;
    link.click();
  };

  const handleOpenPreview = () => {
    onClose();
    navigate(`/read/${book._id}`);
  };

  const handleOpenUnlockedBook = () => {
    onClose();
    navigate(`/read/${book._id}`);
  };

  const applyUpiHandle = (suffix) => {
    const prefix = (upiId.split('@')[0] || 'reader').trim();
    setUpiId(`${prefix}${suffix}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/65 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-vellum-300 bg-vellum-50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-vellum-300 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'gpay' ? (
              <GooglePayLogo />
            ) : step === 'success' ? (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Lock className="h-4 w-4" />
              </span>
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">
                {step === 'decision' && 'Book Request & Purchase'}
                {step === 'gpay' && 'Google Pay (GPay) & QR Scanner'}
                {step === 'success' && 'Payment Complete • Book Unlocked'}
              </h2>
              <p className="text-[11px] text-ink-500">
                {step === 'decision' && 'Choose whether to buy full access or skip'}
                {step === 'gpay' && `Order ${orderData?.order?.orderRef || ''} • Instant UPI Unlock`}
                {step === 'success' && `Transaction ${receipt?.gpayTransactionId || ''}`}
              </p>
            </div>
          </div>

          <button
            onClick={handleDeclineOrCancel}
            className="rounded-full p-2 text-ink-500 hover:bg-vellum-200 transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* STEP 1: Decision — Buy or Don't Buy */}
          {step === 'decision' && (
            <>
              <div className="flex items-start gap-4 rounded-2xl border border-vellum-300 bg-white p-4">
                <div className="shrink-0">
                  <BookCover3D book={book} size="sm" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    Paid Edition • ₹{book.price}
                  </span>
                  <h3 className="font-display text-xl font-bold text-ink-900 leading-snug">
                    {book.title}
                  </h3>
                  <p className="text-xs font-medium text-ink-600">by {book.author}</p>
                  <p className="text-xs text-ink-500 line-clamp-2 pt-1">{book.description}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-vellum-300 bg-vellum-100/80 p-4 space-y-2">
                <p className="text-xs font-bold text-ink-900">
                  Would you like to purchase this book now?
                </p>
                <p className="text-xs text-ink-600 leading-relaxed">
                  Purchasing unlocks all <strong>{book.pageCount || 10} pages</strong> permanently on your
                  personal shelf, including bookmarks and margin notes. Or you can read{' '}
                  <strong>Page 1</strong> as a free sample first.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={initiateGPayOrder}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#1A73E8] px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#1557B0] disabled:opacity-60 transition-colors"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <GooglePayLogo />
                  )}
                  <span>Yes, Buy & Pay ₹{book.price} via GPay</span>
                </button>

                {!hidePreviewButton && (
                  <button
                    onClick={handleOpenPreview}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-vellum-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink-800 hover:bg-vellum-200 transition-colors"
                  >
                    <BookOpen className="h-4 w-4 text-sage-600" />
                    Read Page 1 Free Preview First
                  </button>
                )}

                <button
                  onClick={handleDeclineOrCancel}
                  className="flex w-full items-center justify-center rounded-full px-5 py-2 text-xs font-semibold text-ink-500 hover:text-ink-900 transition-colors"
                >
                  No Thanks, Cancel Request
                </button>
              </div>
            </>
          )}

          {/* STEP 2: Google Pay (GPay) QR + QR Scanner Checkout */}
          {step === 'gpay' && orderData && (
            <>
              <div className="flex items-center justify-between rounded-2xl bg-ink-900 px-5 py-4 text-white">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-vellum-400">
                    Paying to {orderData.order.merchantName}
                  </span>
                  <p className="font-display text-base font-semibold truncate max-w-[240px]">
                    {book.title}
                  </p>
                  {isAuthenticated && user?.name && (
                    <p className="mt-0.5 text-[11px] text-emerald-300 font-semibold">
                      Ordering as: {user.name} ({user.email})
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-vellum-400">Total</span>
                  <span className="font-display text-2xl font-bold text-gold-500">
                    ₹{orderData.order.amount}
                  </span>
                </div>
              </div>

              {/* Mode Tabs: GPay QR | Camera Scanner | Scan QR Image */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-vellum-300 bg-white p-1.5">
                <button
                  type="button"
                  onClick={() => setGpayTab('qr')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                    gpayTab === 'qr'
                      ? 'bg-[#1A73E8] text-white shadow-sm'
                      : 'text-ink-600 hover:bg-vellum-100'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  GPay QR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGpayTab('camera');
                    startCameraScanner();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                    gpayTab === 'camera'
                      ? 'bg-[#1A73E8] text-white shadow-sm'
                      : 'text-ink-600 hover:bg-vellum-100'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  QR Scanner
                </button>
                <button
                  type="button"
                  onClick={() => setGpayTab('image')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                    gpayTab === 'image'
                      ? 'bg-[#1A73E8] text-white shadow-sm'
                      : 'text-ink-600 hover:bg-vellum-100'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Scan Image
                </button>
              </div>

              {/* TAB 1: Display GPay QR + UPI ID Pay */}
              {gpayTab === 'qr' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 items-center rounded-2xl border border-vellum-300 bg-white p-4">
                    <div className="flex flex-col items-center justify-center text-center">
                      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
                        <img
                          src={qrDataUrl || CUSTOM_QR_IMAGE}
                          alt="BHIM UPI / GPay QR Code"
                          className="w-44 sm:w-48 h-auto object-contain"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600">
                          <Smartphone className="h-3.5 w-3.5 text-[#1A73E8]" />
                          GPay / PhonePe / Paytm
                        </span>
                        <button
                          type="button"
                          onClick={handleDownloadQr}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1A73E8] hover:underline"
                        >
                          <Download className="h-3 w-3" /> Save QR
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
                          Merchant UPI ID
                        </span>
                        <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-vellum-300 bg-vellum-50 px-3 py-2">
                          <code className="text-xs font-semibold text-ink-900 truncate">
                            {orderData.order.merchantUpi}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="text-xs font-semibold text-[#1A73E8] hover:underline shrink-0 inline-flex items-center gap-1"
                          >
                            {copiedUpi ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedUpi ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      <a
                        href={orderData.upiDeepLink}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1A73E8]/30 bg-[#E8F0FE] px-3 py-2.5 text-xs font-bold text-[#1A73E8] hover:bg-[#D2E3FC] transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open GPay / UPI App
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          setGpayTab('image');
                          if (qrDataUrl) decodeQrFromImageSrc(qrDataUrl);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <ScanLine className="h-3.5 w-3.5" />
                        Verify via QR Scanner
                      </button>
                    </div>
                  </div>

                  {/* Confirm GPay UPI Payment */}
                  {!isAuthenticated && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                      <p className="text-xs font-semibold text-amber-900">
                        Enter your name & details so this book order is saved under your name:
                      </p>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={quickName}
                          onChange={(e) => setQuickName(e.target.value)}
                          placeholder="Your Name"
                          className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-ink-900 focus:outline-none"
                        />
                        <input
                          type="email"
                          value={quickEmail}
                          onChange={(e) => setQuickEmail(e.target.value)}
                          placeholder="Email"
                          className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-ink-900 focus:outline-none"
                        />
                        <input
                          type="password"
                          value={quickPassword}
                          onChange={(e) => setQuickPassword(e.target.value)}
                          placeholder="Password (6+)"
                          className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs text-ink-900 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleQuickRegisterAndLoadOrder}
                          disabled={loading}
                          className="rounded-full bg-terracotta-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-terracotta-600 transition-colors"
                        >
                          Sign In With My Name & Order
                        </button>
                        <button
                          type="button"
                          onClick={handleDemoSignInAndLoadOrder}
                          disabled={loading}
                          className="rounded-full bg-ink-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-ink-700 transition-colors"
                        >
                          Demo Reader
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate('/login');
                          }}
                          className="rounded-full border border-vellum-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink-800"
                        >
                          Existing User Login
                        </button>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleConfirmGPay} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                        Your Google Pay UPI ID
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@okaxis"
                        className="w-full rounded-xl border border-vellum-300 bg-white px-3.5 py-2.5 text-sm text-ink-900 focus:border-[#1A73E8] focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {UPI_HANDLES.map((handle) => (
                          <button
                            key={handle}
                            type="button"
                            onClick={() => applyUpiHandle(handle)}
                            className="rounded-full border border-vellum-300 bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-700 hover:border-[#1A73E8] hover:text-[#1A73E8]"
                          >
                            {handle}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1A73E8] px-5 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#1557B0] disabled:opacity-60 transition-colors"
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-4 w-4" />
                        )}
                        Pay ₹{orderData.order.amount} via GPay
                      </button>
                      <button
                        type="button"
                        onClick={handleDeclineOrCancel}
                        className="rounded-full border border-vellum-300 bg-white px-5 py-3 text-xs font-semibold text-ink-700 hover:bg-vellum-200 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* TAB 2: Live Camera GPay QR Scanner */}
              {gpayTab === 'camera' && (
                <div className="rounded-2xl border border-vellum-300 bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <ScanLine className="h-4 w-4 text-[#1A73E8]" />
                        Live GPay QR Code Scanner
                      </h3>
                      <p className="text-[11px] text-ink-500">
                        Point any Google Pay / UPI QR code at your webcam to scan automatically
                      </p>
                    </div>
                    {!cameraActive && !scannedInfo && (
                      <button
                        type="button"
                        onClick={startCameraScanner}
                        className="rounded-full bg-[#1A73E8] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Start Camera
                      </button>
                    )}
                  </div>

                  {cameraError ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center space-y-3">
                      <p className="text-xs text-amber-900">{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => setGpayTab('image')}
                        className="rounded-full bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Switch to Scan QR Image
                      </button>
                    </div>
                  ) : scannedInfo ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                        <CheckCircle2 className="h-4 w-4" />
                        GPay QR Code Scanned & Decoded!
                      </div>
                      <div className="text-xs space-y-1 text-ink-800">
                        <p>
                          <strong>Payee UPI:</strong> {scannedInfo.pa || orderData.order.merchantUpi}
                        </p>
                        <p>
                          <strong>Amount:</strong> ₹{scannedInfo.am || orderData.order.amount}
                        </p>
                        {scannedInfo.tr && (
                          <p>
                            <strong>Ref:</strong> <code>{scannedInfo.tr}</code>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => confirmOrderPayment(upiId)}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] py-2.5 text-xs font-bold text-white hover:bg-[#1557B0]"
                      >
                        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Complete GPay Payment (₹{orderData.order.amount})
                      </button>
                    </div>
                  ) : (
                    <div className="relative overflow-hidden rounded-2xl bg-black aspect-video flex items-center justify-center">
                      <video ref={videoRef} className="h-full w-full object-cover" muted />
                      <canvas ref={canvasRef} className="hidden" />
                      {/* GPay Scanning Reticle */}
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <div className="relative h-44 w-44 rounded-2xl border-2 border-[#4285F4]/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                          <span className="absolute -top-1 -left-1 h-5 w-5 border-t-4 border-l-4 border-[#34A853] rounded-tl-lg" />
                          <span className="absolute -top-1 -right-1 h-5 w-5 border-t-4 border-r-4 border-[#FBBC05] rounded-tr-lg" />
                          <span className="absolute -bottom-1 -left-1 h-5 w-5 border-b-4 border-l-4 border-[#EA4335] rounded-bl-lg" />
                          <span className="absolute -bottom-1 -right-1 h-5 w-5 border-b-4 border-r-4 border-[#4285F4] rounded-br-lg" />
                          <div className="absolute inset-x-2 top-1/2 h-0.5 bg-[#4285F4] animate-pulse" />
                        </div>
                      </div>
                      <span className="absolute bottom-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold text-white">
                        {cameraActive ? 'Scanning for GPay UPI QR...' : 'Initializing camera...'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Scan QR Image / Instant QR Decoder */}
              {gpayTab === 'image' && (
                <div className="rounded-2xl border border-vellum-300 bg-white p-4 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                      <ScanLine className="h-4 w-4 text-[#1A73E8]" />
                      Scan GPay QR Code Image
                    </h3>
                    <p className="text-[11px] text-ink-500">
                      Upload a saved GPay UPI QR PNG/JPG or scan this order’s QR directly using jsQR
                    </p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-vellum-400 bg-vellum-50 p-4 text-center hover:border-[#1A73E8] transition-colors">
                      <Upload className="h-5 w-5 text-[#1A73E8]" />
                      <span className="text-xs font-bold text-ink-900">Upload QR Image</span>
                      <span className="text-[11px] text-ink-500">PNG, JPG, WEBP</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadQrImage}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => qrDataUrl && decodeQrFromImageSrc(qrDataUrl)}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#1A73E8]/30 bg-[#E8F0FE]/70 p-4 text-center hover:bg-[#D2E3FC] transition-colors"
                    >
                      <ScanLine className="h-5 w-5 text-[#1A73E8]" />
                      <span className="text-xs font-bold text-[#1A73E8]">
                        Scan This Order’s QR
                      </span>
                      <span className="text-[11px] text-ink-600">Decodes UPI QR payload</span>
                    </button>
                  </div>

                  {scannedInfo && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                        <CheckCircle2 className="h-4 w-4" />
                        QR Code Decoded Successfully
                      </div>
                      <div className="text-xs space-y-1 text-ink-800">
                        <p>
                          <strong>Merchant UPI:</strong> {scannedInfo.pa || orderData.order.merchantUpi}
                        </p>
                        <p>
                          <strong>Amount:</strong> ₹{scannedInfo.am || orderData.order.amount}
                        </p>
                        <p className="truncate">
                          <strong>UPI URI:</strong> <code>{scannedInfo.raw}</code>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => confirmOrderPayment(upiId)}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A73E8] py-2.5 text-xs font-bold text-white hover:bg-[#1557B0]"
                      >
                        {loading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        Pay ₹{orderData.order.amount} & Unlock Book
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* STEP 3: Payment Success */}
          {step === 'success' && (
            <div className="text-center space-y-5 py-2">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Google Pay Payment Confirmed
                </div>
                <h3 className="font-display text-2xl font-bold text-ink-900 pt-1">
                  {book.title} Unlocked!
                </h3>
                <p className="text-xs text-ink-600">
                  All {book.pageCount || 10} pages are now available in your digital library.
                </p>
              </div>

              <div className="rounded-2xl border border-vellum-300 bg-white p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-ink-500">Ordered By</span>
                  <span className="font-bold text-ink-900">
                    {receipt?.userName || user?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Book Title</span>
                  <span className="font-semibold text-ink-900 truncate max-w-[220px]">
                    {receipt?.bookTitle || book.title}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Amount Paid</span>
                  <span className="font-bold text-ink-900">₹{receipt?.amount || book.price}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Payment Method</span>
                  <span className="font-semibold text-[#1A73E8]">Google Pay ({receipt?.upiId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">GPay Transaction ID</span>
                  <code className="font-semibold text-ink-800">{receipt?.gpayTransactionId}</code>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Order Reference</span>
                  <code className="font-semibold text-ink-800">{receipt?.orderRef}</code>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={handleOpenUnlockedBook}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink-900 px-6 py-3 text-sm font-semibold text-white hover:bg-terracotta-500 transition-colors"
                >
                  <BookOpen className="h-4 w-4" />
                  Open All {book.pageCount || 10} Pages Now
                </button>
                <DownloadPdfButton
                  bookId={book._id}
                  label="Download PDF"
                  title="Download unlocked book as PDF"
                  className="rounded-full border border-vellum-300 bg-white px-5 py-3 text-sm font-semibold text-ink-900 hover:border-terracotta-500 hover:text-terracotta-600"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookRequestPayModal;
