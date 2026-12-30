import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/lib/brandColors';
import { PDFDocument, PDFFont, rgb, StandardFonts } from 'pdf-lib';
import { getLocalizedProductField } from '@/lib/productUtils';

/** A "#rrggbb" color as pdf-lib wants it: three numbers from 0 to 1. */
function hexToRgb(hex: string) {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255;
  return rgb(channel(1), channel(3), channel(5));
}

// Türkçe karakterleri ASCII'ye çevir
function replaceTurkishChars(text: string): string {
  return text
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C');
}

// The standard fonts only draw WinAnsi, and drawText throws on anything
// else, so one Polish or Cyrillic letter in a description failed the whole
// PDF. Letters lose their accents (ą → a), the rest the font can't draw goes.
function toPdfText(text: string, font: PDFFont): string {
  const drawable = new Set(font.getCharacterSet());
  return replaceTurkishChars(text)
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split('')
    .filter(c => c === '\n' || drawable.has(c.codePointAt(0)!))
    .join('');
}

// Descriptions are typed as HTML in the ERP.
function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sku = searchParams.get('sku');
    const title = searchParams.get('title');
    const image = searchParams.get('image');

    if (!sku) {
      return new NextResponse('SKU is required', { status: 400 });
    }

    // API'den ürün bilgilerini çek
    let productData: any = null;
    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/marketing/api/get_product?product_sku=${sku}`;
      const apiResponse = await fetch(apiUrl);
      if (apiResponse.ok) {
        productData = await apiResponse.json();
      }
    } catch (error) {
      console.log('API\'den ürün bilgisi alınamadı:', error);
    }

    // Yeni PDF dokümanı oluştur
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([595, 842]); // A4 boyutu

    // Fontları yükle
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Renkler
    const brandColor = hexToRgb(BRAND.dark);
    const darkColor = hexToRgb(BRAND.text);
    const grayColor = rgb(0.4, 0.4, 0.4); // #666666

    const { width, height } = page.getSize();
    let yPosition = height - 80;

    // Header - Logo
    page.drawText('KARVEN', {
      x: width / 2 - 70,
      y: yPosition,
      size: 32,
      font: helveticaBold,
      color: brandColor,
    });

    yPosition -= 40;

    // Başlık
    page.drawText('Product Information', {
      x: width / 2 - 80,
      y: yPosition,
      size: 20,
      font: helvetica,
      color: darkColor,
    });

    yPosition -= 25;

    // Alt başlık
    page.drawText('Premium Textile Collection', {
      x: width / 2 - 85,
      y: yPosition,
      size: 12,
      font: helvetica,
      color: brandColor,
    });

    yPosition -= 30;

    // Alt çizgi
    page.drawLine({
      start: { x: 50, y: yPosition },
      end: { x: width - 50, y: yPosition },
      thickness: 2,
      color: brandColor,
    });

    yPosition -= 40;

    // Resim varsa ekle - büyük ve ortalanmış
    if (image) {
      try {
        const imageResponse = await fetch(image);
        if (imageResponse.ok) {
          const imageBytes = await imageResponse.arrayBuffer();
          let embeddedImage;

          if (image.toLowerCase().includes('.png')) {
            embeddedImage = await pdfDoc.embedPng(imageBytes);
          } else {
            embeddedImage = await pdfDoc.embedJpg(imageBytes);
          }

          // Resmi sayfa genişliğine göre maksimum boyutta göster
          const imgWidth = embeddedImage.width;
          const imgHeight = embeddedImage.height;
          const maxWidth = width - 60; // Sayfa genişliği - minimal kenar boşlukları (30+30)
          const maxHeight = 450; // Maksimum yükseklik

          // En-boy oranını koruyarak ölçekle - resmi büyüt/küçült
          const widthRatio = maxWidth / imgWidth;
          const heightRatio = maxHeight / imgHeight;
          const ratio = Math.min(widthRatio, heightRatio); // Resmi büyütmeye de izin ver

          const scaledWidth = imgWidth * ratio;
          const scaledHeight = imgHeight * ratio;

          // Resmi ortala
          const imageX = (width - scaledWidth) / 2;

          page.drawImage(embeddedImage, {
            x: imageX,
            y: yPosition - scaledHeight,
            width: scaledWidth,
            height: scaledHeight,
          });

          yPosition -= scaledHeight + 40;
        }
      } catch (error) {
        console.log('Resim yüklenemedi:', error);
        yPosition -= 20;
      }
    }

    // Ürün bilgileri - basit tablo formatı
    const addInfoRow = (label: string, value: string) => {
      // Sayfa kontrolü
      if (yPosition < 100) {
        const newPage = pdfDoc.addPage([595, 842]);
        page = newPage as any;
        yPosition = height - 80;
      }

      page.drawText(label + ':', {
        x: 70,
        y: yPosition,
        size: 12,
        font: helveticaBold,
        color: brandColor,
      });

      page.drawText(toPdfText(value, helvetica), {
        x: 200,
        y: yPosition,
        size: 11,
        font: helvetica,
        color: darkColor,
      });

      yPosition -= 25;
    };

    // Ürün bilgileri - API'den gelen data varsa onu kullan
    const product = productData?.product;
    // The description may be the ERP's JSON of translations; the PDF is in English.
    const productTitle = (product && getLocalizedProductField(product, 'title', 'en')) || title || 'N/A';
    const productCategory = productData?.product_category || 'Premium Fabric';
    const productDescription = (product && htmlToText(getLocalizedProductField(product, 'description', 'en')))
      || 'High-quality textile product crafted with precision and care.';
    const productVariants = productData?.product_variants || [];
    const productVariantAttributes = productData?.product_variant_attributes || [];
    const productVariantAttributeValues = productData?.product_variant_attribute_values || [];
    const productAttributes = productData?.product_attributes || [];

    // Temel bilgiler
    addInfoRow('Product Title', productTitle);
    addInfoRow('SKU', sku);
    addInfoRow('Category', productCategory);

    // Width lives on the variants, never on the product: list what the
    // variants on sale come in, the way ProductCard does ("320 cm", or a
    // range "300-320 cm" when they differ).
    const widthAttributeIds = new Set(
      productVariantAttributes
        .filter((attr: any) => attr.name?.toLowerCase() === 'width' || attr.name?.toLowerCase() === 'genişlik')
        .map((attr: any) => attr.id)
    );
    const valuesById = new Map(productVariantAttributeValues.map((val: any) => [val.id, val]));
    const widths = Array.from(new Set<number>(
      productVariants
        .filter((v: any) =>
          v.variant_featured !== false &&
          !(v.variant_quantity != null && Number(v.variant_quantity) <= 0)
        )
        .flatMap((v: any) => v.product_variant_attribute_values || [])
        .map((id: number) => valuesById.get(id) as any)
        .filter((val: any) => val && widthAttributeIds.has(val.product_variant_attribute_id))
        .map((val: any) => parseFloat(val.product_variant_attribute_value))
        .filter((n: number) => !isNaN(n))
    )).sort((a, b) => a - b);
    const heightAttr = productAttributes.find((attr: any) =>
      attr.name?.toLowerCase() === 'height' || attr.name?.toLowerCase() === 'uzunluk' || attr.name?.toLowerCase() === 'boy'
    );

    if (widths.length) {
      const inches = (cm: number) => Math.round(cm / 2.54);
      const lo = widths[0];
      const hi = widths[widths.length - 1];
      addInfoRow('Width', lo === hi
        ? `${lo} cm (${inches(lo)} in)`
        : `${lo}-${hi} cm (${inches(lo)}-${inches(hi)} in)`);
    }
    if (heightAttr?.value) {
      addInfoRow('Height', heightAttr.value);
    }

    yPosition -= 20;

    // Açıklama - metnin uzunluğuna göre satırlara böl
    page.drawText('Description:', {
      x: 70,
      y: yPosition,
      size: 13,
      font: helveticaBold,
      color: brandColor,
    });

    yPosition -= 30;

    // Açıklamayı satırlara böl - newline karakterlerini de işle
    const descText = toPdfText(productDescription, helvetica);
    const maxCharsPerLine = 70;
    const paragraphs = descText.split('\n'); // Paragrafları ayır
    const lines: string[] = [];

    // Her paragrafı işle
    for (const paragraph of paragraphs) {
      if (!paragraph.trim()) {
        lines.push(''); // Boş satır ekle
        continue;
      }

      const words = paragraph.trim().split(' ');
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? currentLine + ' ' + word : word;
        if (testLine.length <= maxCharsPerLine) {
          currentLine = testLine;
        } else {
          if (currentLine) lines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) lines.push(currentLine);
    }

    // Tüm satırları çiz - sayfa biterse yeni sayfa ekle
    const lineHeight = 20; // Satır yüksekliği

    for (let i = 0; i < lines.length; i++) {
      // Eğer sayfa bitti ise yeni sayfa ekle
      if (yPosition < 100) {
        const newPage = pdfDoc.addPage([595, 842]);
        page = newPage as any;
        yPosition = height - 80;
      }

      // Boş satırlar için sadece boşluk bırak
      if (lines[i].trim() === '') {
        yPosition -= lineHeight / 2;
      } else {
        page.drawText(lines[i], {
          x: 70,
          y: yPosition,
          size: 10,
          font: helvetica,
          color: darkColor,
        });
        yPosition -= lineHeight;
      }
    }

    yPosition -= 30;

    // Footer - Son sayfanın altına ekle
    const pages = pdfDoc.getPages();
    const lastPage = pages[pages.length - 1];
    const { width: lastWidth } = lastPage.getSize();
    const footerY = 100;

    lastPage.drawText('Karven Tekstil', {
      x: lastWidth / 2 - 50,
      y: footerY,
      size: 10,
      font: helveticaBold,
      color: darkColor,
    });

    lastPage.drawText('Vakiflar OSB Mah D100 Cad No 38, Ergene, Tekirdag 59930, Turkiye', {
      x: lastWidth / 2 - 180,
      y: footerY - 15,
      size: 9,
      font: helvetica,
      color: grayColor,
    });

    lastPage.drawText('Email: hello@demfirat.com | Phone: +90 (282) 675-1552', {
      x: lastWidth / 2 - 150,
      y: footerY - 30,
      size: 9,
      font: helvetica,
      color: grayColor,
    });

    lastPage.drawText('www.karvenhome.com', {
      x: lastWidth / 2 - 60,
      y: footerY - 50,
      size: 9,
      font: helvetica,
      color: brandColor,
    });

    // PDF'i kaydet
    const pdfBytes = await pdfDoc.save();

    // PDF dosyası olarak döndür
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="product-${sku}.pdf"`,
      },
    });

  } catch (error) {
    console.error('PDF generation error:', error);
    return new NextResponse('Error generating PDF', { status: 500 });
  }
}
