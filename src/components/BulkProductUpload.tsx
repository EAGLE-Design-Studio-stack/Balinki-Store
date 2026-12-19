import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import type { Category, Product } from '../types';
import { sanitizeId } from '../lib/storage';
import { formatINR } from '../lib/geo';

interface BulkProductUploadProps {
  categories: Category[];
  vendorCount: number;
  onImportProducts: (products: Product[], syncToAllVendors: boolean) => Promise<void>;
}

interface ParsedRow {
  product: Product;
  valid: boolean;
  error?: string;
}

const SAMPLE_ROWS = [
  {
    Name: 'Deluxe Craft Origami Paper Kit',
    Description: '100 double-sided origami sheets with step-by-step folding guide book for kids.',
    Category: 'stationery,toys',
    Brand: 'PaperMint',
    PackSize: '100 Sheets',
    MRP: 299,
    SellingPrice: 199,
    Stock: 35,
    ImageUrl: '',
    Featured: 'yes',
  },
  {
    Name: 'LED Star Projector Night Lamp',
    Description: 'Rotating galaxy star projector lamp ideal for kids bedrooms and birthday gifts.',
    Category: 'gifts',
    Brand: 'LumiCraft',
    PackSize: '1 Unit · USB',
    MRP: 899,
    SellingPrice: 549,
    Stock: 18,
    ImageUrl: '',
    Featured: 'no',
  },
  {
    Name: 'Mini Party Return Gift Pouch (10)',
    Description: 'Assorted pencil, eraser & sticker pouches packed for birthday return gifts.',
    Category: 'wholesale-packs,birthday-party',
    Brand: 'Balinki Wholesale',
    PackSize: 'Pack of 10',
    MRP: 799,
    SellingPrice: 499,
    Stock: 20,
    ImageUrl: '',
    Featured: 'yes',
  },
];

export const BulkProductUpload: React.FC<BulkProductUploadProps> = ({
  categories,
  vendorCount,
  onImportProducts,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [syncAll, setSyncAll] = useState(true);
  const [importing, setImporting] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');
  const [parseError, setParseError] = useState('');

  const validSlugs = new Set(categories.map((c) => c.slug.toLowerCase()));

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet(SAMPLE_ROWS);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, 'balinki_bulk_products_template.xlsx');
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setDoneMsg('');
    setParseError('');
    setFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) {
        setParseError('No worksheet found inside the uploaded Excel file.');
        return;
      }
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
        defval: '',
      });
      if (rawJson.length === 0) {
        setParseError('The Excel sheet is empty. Add rows below the header row.');
        return;
      }

      const parsed: ParsedRow[] = rawJson.slice(0, 300).map((row, idx) => {
        const pick = (keys: string[]) => {
          for (const k of Object.keys(row)) {
            if (keys.includes(k.trim().toLowerCase())) return row[k];
          }
          return '';
        };

        const name = String(pick(['name', 'product name', 'title'])).trim();
        const description = String(pick(['description', 'details', 'desc'])).trim();
        const brand = String(pick(['brand', 'company'])).trim();
        const packSize = String(pick(['packsize', 'pack size', 'weight', 'size', 'unit'])).trim() || '1 pc';
        const rawCat = String(pick(['category', 'categories', 'cat'])).trim();
        const mrp = Number(pick(['mrp', 'list price', 'original price']));
        const price = Number(pick(['sellingprice', 'selling price', 'price', 'rate']));
        const stock = Number(pick(['stock', 'qty', 'quantity']));
        const imageUrl = String(pick(['imageurl', 'image url', 'image', 'photo'])).trim();
        const featuredRaw = String(pick(['featured', 'home featured'])).trim().toLowerCase();

        const catList = rawCat
          .split(/[,;|]/)
          .map((c) => sanitizeId(c.trim(), 'others'))
          .filter(Boolean);
        const mappedCats = catList.length > 0
          ? catList.map((slug) => (validSlugs.has(slug) ? slug : 'others'))
          : ['others'];

        let error: string | undefined;
        if (name.length < 2) error = 'Missing product name';
        else if (!Number.isFinite(price) || price <= 0) error = 'Invalid selling price';

        const safeMrp = Number.isFinite(mrp) && mrp >= price ? mrp : Math.max(price, 0);
        const safeStock = Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : 20;

        const product: Product = {
          id: `prod-xl-${sanitizeId(name || `row-${idx}`, 'item')}-${Date.now().toString(36).slice(-3)}${idx}`,
          name: name || `Row ${idx + 2}`,
          description: description || `${name} available at Balinki Marketplace.`,
          ...(brand ? { brand } : {}),
          ...(imageUrl && imageUrl.length <= 600 ? { imageUrl } : { artworkKey: 'wrap' }),
          packSize,
          mrp: safeMrp,
          price: Number.isFinite(price) && price > 0 ? price : 0,
          stock: safeStock,
          categories: Array.from(new Set(mappedCats)).slice(0, 10),
          featured: featuredRaw === 'yes' || featuredRaw === 'true' || featuredRaw === '1',
        };

        return { product, valid: !error, error };
      });

      setRows(parsed);
    } catch {
      setParseError('Could not read file. Upload a valid .xlsx, .xls, or .csv spreadsheet.');
    }
  };

  const validRows = rows.filter((r) => r.valid);

  const handleConfirmImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      await onImportProducts(
        validRows.map((r) => r.product),
        syncAll
      );
      setDoneMsg(
        `Imported ${validRows.length} product${validRows.length === 1 ? '' : 's'}${
          syncAll ? ` and synced to all ${vendorCount} partner shops.` : ' into master catalog.'
        }`
      );
      setRows([]);
      setFileName('');
      if (fileRef.current) fileRef.current.value = '';
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-orange-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B2A6B]">
              Bulk Product Upload (Excel / CSV)
            </h2>
            <p className="text-[11px] text-zinc-500">
              Upload an `.xlsx`, `.xls`, or `.csv` sheet to add hundreds of products at once.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-[#0B2A6B] hover:bg-zinc-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Sample Excel (.xlsx)
          </button>
          <label className="h-9 px-3.5 rounded-lg bg-[#0B2A6B] text-white text-xs font-bold hover:bg-[#123784] inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Upload Excel Sheet
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      {parseError && (
        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {parseError}
        </p>
      )}

      {doneMsg && (
        <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {doneMsg}
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-zinc-100">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-[#0B2A6B] truncate max-w-[200px]">
                {fileName}
              </span>
              <span className="text-emerald-700 font-bold">{validRows.length} valid</span>
              {rows.length - validRows.length > 0 && (
                <span className="text-red-600 font-bold">
                  {rows.length - validRows.length} skipped
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setRows([]);
                setFileName('');
                if (fileRef.current) fileRef.current.value = '';
              }}
              className="text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Clear Preview
            </button>
          </div>

          <div className="overflow-x-auto max-h-56 border border-zinc-200 rounded-xl">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-zinc-50 sticky top-0 text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Product Name</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3 text-right">MRP / Price</th>
                  <th className="py-2 px-3 text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rows.slice(0, 50).map((r, i) => (
                  <tr key={`${r.product.id}-${i}`} className={r.valid ? '' : 'bg-red-50/70'}>
                    <td className="py-2 px-3 font-semibold whitespace-nowrap">
                      {r.valid ? (
                        <span className="text-emerald-700">Ready</span>
                      ) : (
                        <span className="text-red-600">{r.error}</span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-semibold text-[#0B2A6B] max-w-[200px] truncate">
                      {r.product.name}
                    </td>
                    <td className="py-2 px-3 text-zinc-600">{r.product.categories.join(', ')}</td>
                    <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                      {formatINR(r.product.mrp)} / <strong>{formatINR(r.product.price)}</strong>
                    </td>
                    <td className="py-2 px-3 text-right font-mono">{r.product.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={syncAll}
                onChange={(e) => setSyncAll(e.target.checked)}
                className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
              />
              Push all imported items to all {vendorCount} partner shops
            </label>
            <button
              type="button"
              disabled={importing || validRows.length === 0}
              onClick={handleConfirmImport}
              className="h-9 px-4 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C] disabled:opacity-50"
            >
              {importing ? 'Importing...' : `Import ${validRows.length} Products`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
