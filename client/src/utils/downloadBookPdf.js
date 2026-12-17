import { jsPDF } from 'jspdf';
import api from '../api/client';

const sanitizePdfText = (value = '') =>
  String(value)
    .replace(/\u2014/g, ' -- ')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');

const hexToRgb = (hex, fallback = [30, 58, 52]) => {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return fallback;
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
};

const toSafeFilename = (title = 'vellum-book') => {
  const slug = sanitizePdfText(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${slug || 'vellum-book'}.pdf`;
};

const drawPageChrome = (doc, { chapterTitle, pageNumber, totalBookPages, bookTitle }) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;

  // Warm ivory paper background
  doc.setFillColor(253, 251, 247);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Running header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 110, 98);
  doc.text(sanitizePdfText(chapterTitle).toUpperCase().slice(0, 62), marginX, 18);
  doc.text(`PAGE ${pageNumber} OF ${totalBookPages}`, pageWidth - marginX, 18, { align: 'right' });

  doc.setDrawColor(224, 214, 198);
  doc.setLineWidth(0.3);
  doc.line(marginX, 22, pageWidth - marginX, 22);

  // Running footer
  doc.line(marginX, pageHeight - 18, pageWidth - marginX, pageHeight - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(130, 120, 108);
  doc.text(sanitizePdfText(bookTitle).slice(0, 70), marginX, pageHeight - 12);
  doc.text(`${pageNumber} / ${totalBookPages}`, pageWidth - marginX, pageHeight - 12, {
    align: 'right',
  });
};

export const generateBookPdfDocument = (book) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;
  const maxWidth = pageWidth - marginX * 2;

  const coverBg = hexToRgb(book?.coverTheme?.bgFrom, [30, 58, 52]);
  const accentColor = hexToRgb(book?.coverTheme?.accent, [224, 181, 107]);

  // --- Cover Page ---
  doc.setFillColor(250, 246, 238);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top editorial cover band
  doc.setFillColor(...coverBg);
  doc.rect(0, 0, pageWidth, 108, 'F');

  doc.setFillColor(...accentColor);
  doc.rect(marginX, 24, 18, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...accentColor);
  doc.text(sanitizePdfText(book.category || 'Digital Edition').toUpperCase(), marginX, 34);

  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(sanitizePdfText(book.title), maxWidth);
  doc.text(titleLines, marginX, 48);

  const afterTitleY = 48 + titleLines.length * 10.5;
  if (book.subtitle) {
    doc.setFont('times', 'italic');
    doc.setFontSize(13);
    doc.setTextColor(232, 232, 232);
    const subLines = doc.splitTextToSize(sanitizePdfText(book.subtitle), maxWidth);
    doc.text(subLines, marginX, Math.min(afterTitleY + 2, 92));
  }

  // Author & edition details
  let cursorY = 126;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(200, 90, 50);
  doc.text('AUTHOR', marginX, cursorY);

  cursorY += 7;
  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(28, 26, 24);
  doc.text(sanitizePdfText(book.author), marginX, cursorY);

  cursorY += 14;
  doc.setDrawColor(224, 214, 198);
  doc.setLineWidth(0.4);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);

  cursorY += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(110, 100, 90);
  doc.text('ABOUT THIS EDITION', marginX, cursorY);

  cursorY += 7;
  doc.setFont('times', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(55, 50, 45);
  const descLines = doc.splitTextToSize(sanitizePdfText(book.description || ''), maxWidth);
  doc.text(descLines, marginX, cursorY);
  cursorY += descLines.length * 6.2 + 12;

  // Metadata card
  const totalBookPages = book.pages?.length || book.pageCount || 10;
  doc.setFillColor(242, 235, 223);
  doc.roundedRect(marginX, cursorY, maxWidth, 34, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(110, 100, 90);
  doc.text('EDITION DETAILS', marginX + 6, cursorY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(35, 32, 28);
  doc.text(
    `Pages: ${totalBookPages}   |   Language: ${sanitizePdfText(book.language || 'English')}   |   Year: ${book.publishedYear || 2024}`,
    marginX + 6,
    cursorY + 17
  );
  doc.text(
    `ISBN: ${sanitizePdfText(book.isbn || 'Vellum Digital')}   |   Access: ${book.isPaid ? `Purchased Edition (Rs. ${book.price})` : 'Free Open Edition'}`,
    marginX + 6,
    cursorY + 25
  );

  // Cover footer
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120, 110, 98);
  doc.text('Vellum Digital Library • Printable Reader Edition', marginX, pageHeight - 16);

  // --- Content Pages ---
  const pages = Array.isArray(book.pages) ? book.pages : [];
  pages.forEach((page, index) => {
    doc.addPage();
    const pageNum = page.pageNumber || index + 1;
    const chapterTitle = page.chapterTitle || `Chapter ${pageNum}`;

    drawPageChrome(doc, {
      chapterTitle,
      pageNumber: pageNum,
      totalBookPages: pages.length,
      bookTitle: book.title,
    });

    let y = 34;
    const bottomLimit = pageHeight - 28;

    // Heading
    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(25, 24, 22);
    const headingLines = doc.splitTextToSize(sanitizePdfText(page.heading || chapterTitle), maxWidth);
    doc.text(headingLines, marginX, y);
    y += headingLines.length * 7.5 + 5;

    // Paragraphs
    doc.setFont('times', 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(42, 40, 36);

    const paragraphs = Array.isArray(page.content) ? page.content : [];
    paragraphs.forEach((para) => {
      const lines = doc.splitTextToSize(sanitizePdfText(para), maxWidth);
      const blockHeight = lines.length * 5.8 + 4;

      if (y + blockHeight > bottomLimit) {
        doc.addPage();
        drawPageChrome(doc, {
          chapterTitle,
          pageNumber: pageNum,
          totalBookPages: pages.length,
          bookTitle: book.title,
        });
        y = 34;
        doc.setFont('times', 'normal');
        doc.setFontSize(11.5);
        doc.setTextColor(42, 40, 36);
      }

      doc.text(lines, marginX, y);
      y += blockHeight;
    });

    // Optional Quote
    if (page.quote) {
      const quoteLines = doc.splitTextToSize(`"${sanitizePdfText(page.quote)}"`, maxWidth - 10);
      const quoteHeight = quoteLines.length * 5.6 + 6;
      if (y + quoteHeight > bottomLimit) {
        doc.addPage();
        drawPageChrome(doc, {
          chapterTitle,
          pageNumber: pageNum,
          totalBookPages: pages.length,
          bookTitle: book.title,
        });
        y = 34;
      }

      y += 2;
      doc.setFillColor(200, 90, 50);
      doc.rect(marginX, y - 3, 1.4, quoteHeight - 2, 'F');
      doc.setFont('times', 'italic');
      doc.setFontSize(11);
      doc.setTextColor(80, 70, 60);
      doc.text(quoteLines, marginX + 6, y + 1);
    }
  });

  return doc;
};

/**
 * Fetches full book pages if needed, verifies access, and downloads a formatted PDF.
 */
export const downloadBookPdf = async ({ book = null, bookId = null } = {}) => {
  const token = localStorage.getItem('vellum_token');
  if (!token) {
    const authErr = new Error('Please sign in to download books as PDF.');
    authErr.code = 'AUTH_REQUIRED';
    throw authErr;
  }

  let targetBook = book;
  const id = book?._id || bookId;

  const hasUnlockedPages =
    Array.isArray(targetBook?.pages) &&
    targetBook.pages.length > 0 &&
    targetBook.pages.every((p) => !p.locked);

  if (!hasUnlockedPages) {
    if (!id) {
      throw new Error('Book ID is required to download PDF.');
    }
    const { data } = await api.get(`/books/${id}`);
    targetBook = data.book;
    if (data.readerState?.hasAccess === false || targetBook.pages?.some((p) => p.locked)) {
      const err = new Error(
        `Unlock "${targetBook.title}" via Google Pay to download the full PDF.`
      );
      err.code = 'PAYMENT_REQUIRED';
      err.book = targetBook;
      throw err;
    }
  }

  const doc = generateBookPdfDocument(targetBook);
  doc.save(toSafeFilename(targetBook.title));
  return targetBook;
};
