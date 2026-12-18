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

const toSafeFilename = (title = 'vellum-book', lang = 'en') => {
  const slug = sanitizePdfText(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  const langSuffix = lang && lang !== 'en' ? `-${lang}` : '';
  return `${slug || 'vellum-book'}${langSuffix}.pdf`;
};

const drawPageChrome = (doc, { chapterTitle, pageNumber, totalBookPages, bookTitle }) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;

  doc.setFillColor(253, 251, 247);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 110, 98);
  doc.text(sanitizePdfText(chapterTitle).toUpperCase().slice(0, 62), marginX, 18);
  doc.text(`PAGE ${pageNumber} OF ${totalBookPages}`, pageWidth - marginX, 18, { align: 'right' });

  doc.setDrawColor(224, 214, 198);
  doc.setLineWidth(0.3);
  doc.line(marginX, 22, pageWidth - marginX, 22);

  doc.line(marginX, pageHeight - 18, pageWidth - marginX, pageHeight - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(130, 120, 108);
  doc.text(sanitizePdfText(bookTitle).slice(0, 70), marginX, pageHeight - 12);
  doc.text(`${pageNumber} / ${totalBookPages}`, pageWidth - marginX, pageHeight - 12, {
    align: 'right',
  });
};

// Fast vector PDF for English editions
export const generateBookPdfDocument = (book) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;
  const maxWidth = pageWidth - marginX * 2;

  const coverBg = hexToRgb(book?.coverTheme?.bgFrom, [30, 58, 52]);
  const accentColor = hexToRgb(book?.coverTheme?.accent, [224, 181, 107]);

  doc.setFillColor(250, 246, 238);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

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

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120, 110, 98);
  doc.text('Vellum Digital Library • Printable Reader Edition', marginX, pageHeight - 16);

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

    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(25, 24, 22);
    const headingLines = doc.splitTextToSize(sanitizePdfText(page.heading || chapterTitle), maxWidth);
    doc.text(headingLines, marginX, y);
    y += headingLines.length * 7.5 + 5;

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

// Unicode-capable Canvas-to-PDF renderer for Indian languages (Hindi, Tamil, Telugu, etc.)
const INDIC_FONT_STACK =
  '"Nirmala UI", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans", "Segoe UI", system-ui, sans-serif';

const wrapCanvasText = (ctx, text, maxWidth) => {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
};

const createA4CanvasPage = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, width: 1240, height: 1754 };
};

const paintCanvasChrome = (ctx, width, height, { chapterTitle, pageNumber, totalPages, bookTitle }) => {
  const marginX = 110;

  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#786E62';
  ctx.font = `600 22px ${INDIC_FONT_STACK}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(String(chapterTitle || '').slice(0, 56), marginX, 95);

  ctx.textAlign = 'right';
  ctx.fillText(`${pageNumber} / ${totalPages}`, width - marginX, 95);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#E0D6C6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, 118);
  ctx.lineTo(width - marginX, 118);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(marginX, height - 110);
  ctx.lineTo(width - marginX, height - 110);
  ctx.stroke();

  ctx.fillStyle = '#82786C';
  ctx.font = `500 21px ${INDIC_FONT_STACK}`;
  ctx.fillText(String(bookTitle || '').slice(0, 60), marginX, height - 70);
  ctx.textAlign = 'right';
  ctx.fillText(`Page ${pageNumber} of ${totalPages}`, width - marginX, height - 70);
  ctx.textAlign = 'left';
};

export const generateUnicodeBookPdfDocument = (book, { targetLang, labels = {} } = {}) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfW = doc.internal.pageSize.getWidth();
  const pdfH = doc.internal.pageSize.getHeight();
  const marginX = 110;

  // --- Cover Canvas ---
  const cover = createA4CanvasPage();
  const { ctx, width, height } = cover;
  const maxWidth = width - marginX * 2;
  const coverBgHex = book?.coverTheme?.bgFrom || '#1E3A34';
  const accentHex = book?.coverTheme?.accent || '#E0B56B';

  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = coverBgHex;
  ctx.fillRect(0, 0, width, 640);

  ctx.fillStyle = accentHex;
  ctx.fillRect(marginX, 130, 110, 8);

  ctx.font = `700 24px ${INDIC_FONT_STACK}`;
  ctx.fillStyle = accentHex;
  ctx.fillText(String(book.category || 'DIGITAL EDITION').toUpperCase(), marginX, 192);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 56px ${INDIC_FONT_STACK}`;
  const titleLines = wrapCanvasText(ctx, book.title, maxWidth);
  let coverY = 278;
  titleLines.slice(0, 4).forEach((line) => {
    ctx.fillText(line, marginX, coverY);
    coverY += 72;
  });

  if (book.subtitle) {
    ctx.fillStyle = '#E8E8E8';
    ctx.font = `italic 30px ${INDIC_FONT_STACK}`;
    const subLines = wrapCanvasText(ctx, book.subtitle, maxWidth);
    coverY += 10;
    subLines.slice(0, 3).forEach((line) => {
      ctx.fillText(line, marginX, coverY);
      coverY += 42;
    });
  }

  let bodyY = 740;
  ctx.fillStyle = '#C85A32';
  ctx.font = `700 24px ${INDIC_FONT_STACK}`;
  ctx.fillText(labels.author || 'AUTHOR', marginX, bodyY);

  bodyY += 48;
  ctx.fillStyle = '#1C1A18';
  ctx.font = `700 38px ${INDIC_FONT_STACK}`;
  const authorLines = wrapCanvasText(ctx, book.author, maxWidth);
  authorLines.slice(0, 2).forEach((line) => {
    ctx.fillText(line, marginX, bodyY);
    bodyY += 48;
  });

  bodyY += 22;
  ctx.strokeStyle = '#E0D6C6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, bodyY);
  ctx.lineTo(width - marginX, bodyY);
  ctx.stroke();

  bodyY += 56;
  ctx.fillStyle = '#6E645A';
  ctx.font = `700 22px ${INDIC_FONT_STACK}`;
  ctx.fillText(labels.about || 'ABOUT THIS EDITION', marginX, bodyY);

  bodyY += 46;
  ctx.fillStyle = '#37322D';
  ctx.font = `400 28px ${INDIC_FONT_STACK}`;
  const descLines = wrapCanvasText(ctx, book.description || '', maxWidth);
  descLines.slice(0, 8).forEach((line) => {
    ctx.fillText(line, marginX, bodyY);
    bodyY += 42;
  });

  bodyY += 36;
  ctx.fillStyle = '#F2EBDF';
  ctx.fillRect(marginX, bodyY, maxWidth, 160);

  ctx.fillStyle = '#6E645A';
  ctx.font = `700 21px ${INDIC_FONT_STACK}`;
  ctx.fillText(labels.details || 'EDITION DETAILS', marginX + 32, bodyY + 46);

  ctx.fillStyle = '#23201C';
  ctx.font = `400 24px ${INDIC_FONT_STACK}`;
  const totalBookPages = book.pages?.length || book.pageCount || 10;
  ctx.fillText(
    `${labels.pages || 'Pages'}: ${totalBookPages}   |   ${labels.language || 'Language'}: ${targetLang.toUpperCase()}`,
    marginX + 32,
    bodyY + 92
  );
  ctx.fillText(
    `Vellum Digital Library • ${book.isPaid ? `Rs. ${book.price}` : labels.free || 'Free Edition'}`,
    marginX + 32,
    bodyY + 132
  );

  doc.addImage(cover.canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pdfW, pdfH);

  // --- Content Pages ---
  const pages = Array.isArray(book.pages) ? book.pages : [];
  const bottomLimit = height - 165;

  pages.forEach((page, index) => {
    const pageNum = page.pageNumber || index + 1;
    const chapterTitle = page.chapterTitle || `Chapter ${pageNum}`;

    let current = createA4CanvasPage();
    paintCanvasChrome(current.ctx, width, height, {
      chapterTitle,
      pageNumber: pageNum,
      totalPages: pages.length,
      bookTitle: book.title,
    });

    let y = 190;

    // Heading
    current.ctx.fillStyle = '#191816';
    current.ctx.font = `700 40px ${INDIC_FONT_STACK}`;
    const headingLines = wrapCanvasText(current.ctx, page.heading || chapterTitle, maxWidth);
    headingLines.forEach((line) => {
      current.ctx.fillText(line, marginX, y);
      y += 54;
    });

    y += 18;
    const paragraphs = Array.isArray(page.content) ? page.content : [];

    paragraphs.forEach((para) => {
      current.ctx.fillStyle = '#2A2824';
      current.ctx.font = `400 28px ${INDIC_FONT_STACK}`;
      const lines = wrapCanvasText(current.ctx, para, maxWidth);

      lines.forEach((line) => {
        if (y + 42 > bottomLimit) {
          doc.addPage();
          doc.addImage(current.canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pdfW, pdfH);

          current = createA4CanvasPage();
          paintCanvasChrome(current.ctx, width, height, {
            chapterTitle,
            pageNumber: pageNum,
            totalPages: pages.length,
            bookTitle: book.title,
          });
          y = 190;
          current.ctx.fillStyle = '#2A2824';
          current.ctx.font = `400 28px ${INDIC_FONT_STACK}`;
        }
        current.ctx.fillText(line, marginX, y);
        y += 42;
      });
      y += 22;
    });

    if (page.quote) {
      current.ctx.font = `italic 26px ${INDIC_FONT_STACK}`;
      const quoteLines = wrapCanvasText(current.ctx, `“${page.quote}”`, maxWidth - 36);
      const quoteH = quoteLines.length * 38 + 16;

      if (y + quoteH > bottomLimit) {
        doc.addPage();
        doc.addImage(current.canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pdfW, pdfH);

        current = createA4CanvasPage();
        paintCanvasChrome(current.ctx, width, height, {
          chapterTitle,
          pageNumber: pageNum,
          totalPages: pages.length,
          bookTitle: book.title,
        });
        y = 190;
      }

      y += 8;
      current.ctx.fillStyle = '#C85A32';
      current.ctx.fillRect(marginX, y - 28, 6, quoteH);
      current.ctx.fillStyle = '#50463C';
      current.ctx.font = `italic 26px ${INDIC_FONT_STACK}`;
      quoteLines.forEach((line) => {
        current.ctx.fillText(line, marginX + 26, y);
        y += 38;
      });
    }

    doc.addPage();
    doc.addImage(current.canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, pdfW, pdfH);
  });

  return doc;
};

const translateBookForPdf = async (book, targetLang, cachedPages = {}) => {
  const metaTexts = [
    book.title || '',
    book.subtitle || '',
    book.description || '',
    book.category || '',
    'Author',
    'About This Edition',
    'Edition Details',
    'Pages',
    'Language',
    'Free Edition',
  ];

  const metaRes = await api.post('/books/translate', { targetLang, texts: metaTexts });
  const m = metaRes.data?.translations || metaTexts;

  const pages = Array.isArray(book.pages) ? book.pages : [];
  const translatedPages = new Array(pages.length);

  // Translate missing pages in batches of 3 for speed and reliability
  for (let i = 0; i < pages.length; i += 3) {
    const batch = pages.slice(i, i + 3);
    const results = await Promise.all(
      batch.map(async (page) => {
        const cached = cachedPages?.[page.pageNumber];
        if (cached && cached.content?.length) {
          return { ...page, ...cached };
        }
        const paraCount = Array.isArray(page.content) ? page.content.length : 0;
        const texts = [
          page.chapterTitle || '',
          page.heading || '',
          ...(page.content || []),
          page.quote || '',
        ];
        const { data } = await api.post('/books/translate', { targetLang, texts });
        const t = data.translations || texts;
        return {
          ...page,
          chapterTitle: t[0] || page.chapterTitle,
          heading: t[1] || page.heading,
          content: t.slice(2, 2 + paraCount),
          quote: page.quote ? t[2 + paraCount] || page.quote : '',
        };
      })
    );
    results.forEach((resPage, offset) => {
      translatedPages[i + offset] = resPage;
    });
  }

  return {
    translatedBook: {
      ...book,
      title: m[0] || book.title,
      subtitle: m[1] || book.subtitle,
      description: m[2] || book.description,
      category: m[3] || book.category,
      pages: translatedPages,
    },
    labels: {
      author: m[4] || 'Author',
      about: m[5] || 'About This Edition',
      details: m[6] || 'Edition Details',
      pages: m[7] || 'Pages',
      language: m[8] || 'Language',
      free: m[9] || 'Free Edition',
    },
  };
};

/**
 * Fetches full book pages if needed, verifies login & access, optionally translates into targetLang,
 * and downloads a formatted PDF.
 */
export const downloadBookPdf = async ({
  book = null,
  bookId = null,
  targetLang = 'en',
  translatedPages = {},
} = {}) => {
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

  if (targetLang && targetLang !== 'en') {
    const { translatedBook, labels } = await translateBookForPdf(
      targetBook,
      targetLang,
      translatedPages
    );
    const doc = generateUnicodeBookPdfDocument(translatedBook, { targetLang, labels });
    doc.save(toSafeFilename(targetBook.title, targetLang));
    return translatedBook;
  }

  const doc = generateBookPdfDocument(targetBook);
  doc.save(toSafeFilename(targetBook.title, 'en'));
  return targetBook;
};
