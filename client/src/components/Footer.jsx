import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

const Footer = () => (
  <footer className="mt-20 border-t border-vellum-300 bg-vellum-100/80">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-gold-500">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-base font-bold text-ink-900">Vellum Digital Library</p>
            <p className="text-xs text-ink-500">
              MERN Stack Interactive Reading Atelier • 10+ Pages Per Volume
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-sm font-medium text-ink-700">
          <Link to="/" className="hover:text-terracotta-600">
            Discover
          </Link>
          <Link to="/books" className="hover:text-terracotta-600">
            Books Catalog
          </Link>
          <Link to="/top-10" className="hover:text-terracotta-600">
            Top 10 Most Viewed
          </Link>
          <Link to="/login" className="hover:text-terracotta-600">
            Reader Login
          </Link>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
