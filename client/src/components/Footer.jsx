import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

const Footer = () => (
  <footer className="mt-20 border-t border-vellum-300 bg-vellum-100/80">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <BrandLogo size="sm" showSubtitle={false} />
          <p className="mt-1 text-xs text-ink-500">
            MERN Stack Interactive Reading Atelier • 10+ Pages Per Volume
          </p>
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
