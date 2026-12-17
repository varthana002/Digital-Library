import { Link } from 'react-router-dom';
import { Eye, Star, BookOpen, Heart, Lock, CheckCircle2 } from 'lucide-react';
import BookCover3D from './BookCover3D';
import DownloadPdfButton from './DownloadPdfButton';

const formatViews = (num = 0) => {
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
};

const AccessBadge = ({ book, isPurchased }) => {
  if (!book.isPaid) {
    return (
      <span className="inline-flex items-center rounded-full bg-sage-100 px-2.5 py-0.5 text-[11px] font-bold text-sage-700">
        FREE
      </span>
    );
  }
  if (isPurchased) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" /> OWNED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
      <Lock className="h-3 w-3" /> ₹{book.price}
    </span>
  );
};

const BookCard = ({
  book,
  isFavorite = false,
  isPurchased = false,
  onToggleFavorite,
  onRequestBook,
  viewMode = 'grid',
}) => {
  const needsPurchase = Boolean(book.isPaid && !isPurchased);
  if (viewMode === 'list') {
    return (
      <div className="group flex flex-col sm:flex-row gap-5 rounded-2xl border border-vellum-300/90 bg-white/85 p-4 sm:p-5 hover:border-terracotta-500/50 hover:shadow-md transition-all">
        <Link to={`/read/${book._id}`} className="shrink-0 self-center sm:self-start">
          <BookCover3D book={book} size="sm" />
        </Link>
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <AccessBadge book={book} isPurchased={isPurchased} />
              <span className="rounded-full bg-vellum-200 px-2.5 py-0.5 font-semibold text-ink-800">
                {book.category}
              </span>
              <span className="inline-flex items-center gap-1 text-ink-500">
                <Eye className="h-3.5 w-3.5 text-terracotta-500" />
                {(book.viewCount || 0).toLocaleString()} views
              </span>
              <span className="inline-flex items-center gap-1 text-ink-500">
                <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                {book.rating}
              </span>
              <span className="text-ink-500">• {book.pageCount || 10} pages</span>
            </div>

            <Link to={`/read/${book._id}`}>
              <h3 className="mt-2 font-display text-xl font-semibold text-ink-900 group-hover:text-terracotta-600 transition-colors">
                {book.title}
              </h3>
            </Link>
            <p className="text-sm font-medium text-ink-700">by {book.author}</p>
            <p className="mt-2 text-sm text-ink-500 line-clamp-2">{book.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-vellum-200">
            <div className="flex flex-wrap gap-1.5">
              {(book.tags || []).slice(0, 3).map((tag) => (
                <span key={tag} className="text-[11px] rounded-md bg-vellum-100 px-2 py-0.5 text-ink-600">
                  #{tag}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {onToggleFavorite && (
                <button
                  onClick={() => onToggleFavorite(book._id)}
                  className={`rounded-full p-2 border transition-colors ${
                    isFavorite
                      ? 'border-terracotta-500 bg-terracotta-100 text-terracotta-600'
                      : 'border-vellum-300 text-ink-500 hover:border-terracotta-500 hover:text-terracotta-600'
                  }`}
                  title={isFavorite ? 'Remove from shelf' : 'Save to shelf'}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              )}
              {needsPurchase && onRequestBook ? (
                <button
                  onClick={() => onRequestBook(book)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Buy ₹{book.price} (GPay)
                </button>
              ) : (
                <>
                  <DownloadPdfButton
                    bookId={book._id}
                    label="PDF"
                    title="Download book PDF"
                    onPaymentRequired={onRequestBook}
                    className="rounded-full border border-vellum-300 bg-white px-3.5 py-2 text-xs font-semibold text-ink-800 hover:border-terracotta-500 hover:text-terracotta-600"
                  />
                  <Link
                    to={`/read/${book._id}`}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-colors ${
                      !book.isPaid
                        ? 'bg-sage-600 hover:bg-sage-700'
                        : 'bg-ink-900 hover:bg-terracotta-500'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {!book.isPaid ? 'Read Free' : 'Open Reader'}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col rounded-2xl border border-vellum-300/80 bg-white/80 p-4 hover:border-terracotta-500/40 hover:shadow-[0_12px_30px_-12px_rgba(22,22,26,0.18)] transition-all">
      <div className="relative">
        <Link to={`/read/${book._id}`} className="block">
          <BookCover3D book={book} size="md" />
        </Link>
        <div className="absolute top-2.5 left-2.5 z-20 shadow-sm">
          <AccessBadge book={book} isPurchased={isPurchased} />
        </div>
        {onToggleFavorite && (
          <button
            onClick={() => onToggleFavorite(book._id)}
            aria-label={isFavorite ? 'Remove from shelf' : 'Save to shelf'}
            className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md border transition-all ${
              isFavorite
                ? 'bg-terracotta-500 border-terracotta-500 text-white shadow-md'
                : 'bg-black/35 border-white/25 text-white hover:bg-terracotta-500'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span className="font-semibold text-terracotta-600">{book.category}</span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
              <span className="font-semibold text-ink-800">{book.rating}</span>
            </span>
          </div>

          <Link to={`/read/${book._id}`}>
            <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink-900 line-clamp-2 group-hover:text-terracotta-600 transition-colors">
              {book.title}
            </h3>
          </Link>
          <p className="mt-0.5 text-xs font-medium text-ink-500 truncate">{book.author}</p>
        </div>

        <div className="mt-4 pt-3 border-t border-vellum-200 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-600">
            <Eye className="h-3.5 w-3.5 text-sage-600" />
            {formatViews(book.viewCount)} views
          </span>
          {needsPurchase && onRequestBook ? (
            <button
              onClick={() => onRequestBook(book)}
              className="inline-flex items-center gap-1 rounded-full bg-[#1A73E8] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1557B0] transition-colors"
            >
              Buy ₹{book.price}
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <DownloadPdfButton
                bookId={book._id}
                iconOnly
                title="Download book PDF"
                onPaymentRequired={onRequestBook}
                className="rounded-full border border-vellum-300 bg-white p-1.5 text-ink-700 hover:border-terracotta-500 hover:text-terracotta-600"
              />
              <Link
                to={`/read/${book._id}`}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !book.isPaid
                    ? 'bg-sage-600 text-white hover:bg-sage-700'
                    : 'bg-vellum-200 text-ink-900 group-hover:bg-ink-900 group-hover:text-white'
                }`}
              >
                {!book.isPaid ? `Read Free (${book.pageCount || 10}p)` : `Read (${book.pageCount || 10}p)`}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookCard;
