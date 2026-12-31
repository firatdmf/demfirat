import type jsPDF from 'jspdf';
import { BRAND_MEDIA } from '@/lib/brandMedia';
import { contactLines, drawFooter, footerTop, loadImageAsBase64, loadLogo, startPdf } from '@/lib/catalogPdf';
import { featureValueLabel } from '@/lib/featureLabels';
import { htmlToText } from '@/lib/htmlToText';
import { getLocalizedProductField } from '@/lib/productUtils';
import { translateTextSync } from '@/lib/translate';

const MARGIN = 15;
const CONTENT_WIDTH = 210 - MARGIN * 2;
const GAP = 4;
const PHOTOS_HEIGHT = 116;
const LINE = 4.4;
const SWATCH = 28;
const HEADER_BOTTOM = 44;

type Photo = { data: string; ratio: number };
type Box = { x: number; y: number; width: number; height: number };

const isVideo = (file: any) =>
    file.file_type === 'video' || /\.(mp4|webm|mov|avi|mkv)(\?.*)?$/i.test(file.file || '');

const CATEGORY: Record<string, string> = { en: 'Category', tr: 'Kategori', ru: 'Категория', pl: 'Kategoria' };

/** The open photo, then two more of the same variant, else of the product as a whole. */
function choosePhotos(data: any, variant: any, imageId: string | null): string[] {
    const files = (data.product_files || [])
        .filter((f: any) => f.file && !isVideo(f))
        .sort((a: any, b: any) => (a.sequence ?? Infinity) - (b.sequence ?? Infinity));
    const own = variant ? files.filter((f: any) => String(f.product_variant_id) === String(variant.id)) : [];
    const shared = files.filter((f: any) => !f.product_variant_id);
    const gallery = variant ? [...own, ...shared] : [...shared, ...files];
    const open = files.find((f: any) => String(f.id) === imageId)?.file
        || (variant ? own[0]?.file || variant.primary_image : null)
        || data.product.primary_image
        || gallery[0]?.file;
    return Array.from(new Set<string>([open, ...gallery.map((f: any) => f.file)].filter(Boolean))).slice(0, 3);
}

/** The details as name and value: the variant's own, or for the product all that its variants on sale come in. */
function details(data: any, variant: any, locale: string): [string, string][] {
    const attributes = data.product_variant_attributes || [];
    const valuesById = new Map<unknown, any>((data.product_variant_attribute_values || []).map((v: any) => [v.id, v]));
    const variants = variant ? [variant] : (data.product_variants || []).filter((v: any) =>
        v.variant_featured !== false && !(v.variant_quantity != null && Number(v.variant_quantity) <= 0));

    const rows: [string, string][] = [
        ['SKU', variant?.variant_sku || data.product.sku],
        [CATEGORY[locale] || CATEGORY.en, translateTextSync(data.product_category || '', locale)],
    ];
    const shown = new Set<string>();
    for (const attribute of attributes) {
        const values: string[] = Array.from(new Set<string>(variants
            .flatMap((v: any) => v.product_variant_attribute_values || [])
            .map((id: any) => valuesById.get(id))
            .filter((v: any) => v?.product_variant_attribute_id === attribute.id)
            .map((v: any) => v.product_variant_attribute_value)
            .filter(Boolean)));
        if (!values.length) continue;
        const name = String(attribute.name).toLowerCase();
        shown.add(name);
        const isWidth = name === 'width' || name === 'genişlik';
        rows.push([translateTextSync(attribute.name, locale), values.map((value) => {
            const cm = parseFloat(value);
            return isWidth && !isNaN(cm)
                ? `${cm} cm (${Math.round(cm / 2.54)} in)`
                : featureValueLabel(attribute.name, value, locale);
        }).join(', ')]);
    }
    for (const { name, value } of data.product_attributes || []) {
        if (!name || !value || name.toLowerCase() === 'discount_rate' || shown.has(name.toLowerCase())) continue;
        rows.push([translateTextSync(name, locale), featureValueLabel(name, value, locale)]);
    }
    return rows.filter(([, value]) => value);
}

const fit = (photo: Photo, width: number, height: number) => {
    const w = Math.min(width, height * photo.ratio);
    return { width: w, height: w / photo.ratio };
};

/** The first photo large at the left; the others beside it, stacked or in a row, whichever shows them larger. */
function layOut([main, ...side]: Photo[], top: number): Box[] {
    if (!side.length) {
        const size = fit(main, CONTENT_WIDTH, PHOTOS_HEIGHT);
        return [{ x: MARGIN + (CONTENT_WIDTH - size.width) / 2, y: top, ...size }];
    }
    const mainSize = fit(main, CONTENT_WIDTH * 0.65, PHOTOS_HEIGHT);
    const left = MARGIN + mainSize.width + GAP;
    const room = MARGIN + CONTENT_WIDTH - left;
    const n = side.length;

    const stacked: Box[] = [];
    let y = top;
    for (const photo of side) {
        const size = fit(photo, room, (mainSize.height - GAP * (n - 1)) / n);
        stacked.push({ x: left, y, ...size });
        y += size.height + GAP;
    }
    const inRow: Box[] = [];
    let x = left;
    for (const photo of side) {
        const size = fit(photo, (room - GAP * (n - 1)) / n, mainSize.height);
        inRow.push({ x, y: top, ...size });
        x += size.width + GAP;
    }
    const area = (boxes: Box[]) => boxes.reduce((sum, b) => sum + b.width * b.height, 0);
    return [{ x: MARGIN, y: top, ...mainSize }, ...(area(inRow) > area(stacked) ? inRow : stacked)];
}

/** One product on a page: photos, description, details in two columns. `data` is the ERP's get_product answer. */
export async function buildProductPdf(data: any, variant: any, imageId: string | null, locale: string): Promise<Buffer> {
    const [doc, swatch, images] = await Promise.all([
        startPdf(),
        loadLogo(BRAND_MEDIA.swatch, BRAND_MEDIA.swatch.width),
        Promise.all(choosePhotos(data, variant, imageId).map(loadImageAsBase64)),
    ]);
    const photos: Photo[] = images.filter((image): image is string => !!image).map((image) => {
        const { width, height } = doc.getImageProperties(image);
        return { data: image, ratio: width / height };
    });

    const footer = contactLines(data.books || [], locale);
    const bottom = footerTop(doc, footer) - 6;
    const drawHeader = () => {
        if (swatch) doc.addImage(swatch, 'PNG', MARGIN + CONTENT_WIDTH - SWATCH, 10, SWATCH, SWATCH, 'swatch', 'FAST');
    };
    drawHeader();
    let y = 21;
    /** Moves to a new page when `height` more does not fit on this one. */
    const makeRoom = (height: number) => {
        if (y + height <= bottom) return;
        doc.addPage();
        drawHeader();
        y = HEADER_BOTTOM + 3;
    };

    doc.setTextColor(44, 44, 44);
    doc.setFont('Roboto', 'bold');
    doc.setFontSize(15);
    const title: string[] = doc.splitTextToSize(getLocalizedProductField(data.product, 'title', locale) || data.product.sku, CONTENT_WIDTH - SWATCH - 6);
    doc.text(title, MARGIN, y);
    y += title.length * 6.2;
    doc.setFont('Roboto', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(`SKU: ${variant?.variant_sku || data.product.sku}`, MARGIN, y);
    y = Math.max(y + 6, HEADER_BOTTOM);

    if (photos.length) {
        const boxes = layOut(photos, y);
        boxes.forEach((box, i) => doc.addImage(photos[i].data, 'JPEG', box.x, box.y, box.width, box.height, undefined, 'FAST'));
        y = Math.max(...boxes.map((box) => box.y + box.height)) + 9;
    } else {
        y += 4;
    }

    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    const description = htmlToText(getLocalizedProductField(data.product, 'description', locale));
    if (description) {
        for (const line of doc.splitTextToSize(description, CONTENT_WIDTH) as string[]) {
            makeRoom(LINE);
            setBody(doc);
            doc.text(line, MARGIN, y);
            y += LINE;
        }
        y += 4;
    }

    const rows = details(data, variant, locale);
    const columnWidth = (CONTENT_WIDTH - 8) / 2;
    // Names in light gray, values dark and lined up past the longest name of their column.
    setBody(doc);
    const valueAt = [0, 1].map((column) => Math.min(columnWidth / 2, 5 + Math.max(0, ...rows
        .filter((_, i) => i % 2 === column)
        .map(([name]) => doc.getTextWidth(name)))));
    const lineHeightFactor = LINE / (9 * 0.3528);
    for (let i = 0; i < rows.length; i += 2) {
        const cells = rows.slice(i, i + 2).map(([name, value], column) => {
            setBody(doc);
            const names: string[] = doc.splitTextToSize(name, valueAt[column] - 3);
            doc.setFont('Roboto', 'bold');
            const values: string[] = doc.splitTextToSize(value, columnWidth - valueAt[column]);
            return { names, values };
        });
        const height = Math.max(...cells.flatMap((cell) => [cell.names.length, cell.values.length])) * LINE;
        makeRoom(height);
        cells.forEach((cell, column) => {
            const x = MARGIN + column * (columnWidth + 8);
            setBody(doc);
            doc.setTextColor(140, 140, 140);
            doc.text(cell.names, x, y, { lineHeightFactor });
            doc.setFont('Roboto', 'bold');
            doc.setTextColor(30, 30, 30);
            doc.text(cell.values, x + valueAt[column], y, { lineHeightFactor });
        });
        y += height + 3;
    }

    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        drawFooter(doc, footer, `${page} / ${pages}`, MARGIN, true);
    }
    return Buffer.from(doc.output('arraybuffer'));
}

function setBody(doc: jsPDF) {
    doc.setFont('Roboto', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
}
