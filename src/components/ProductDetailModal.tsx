/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Product, list, colorName, colorImage, imageFallback } from "./ProductCard";
import { useCart } from "./CartProvider";

export default function ProductDetailModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
 const { language, add } = useCart();
 const dialogRef = useRef<HTMLDivElement>(null);
 const [closing, setClosing] = useState(false);
 const requestClose = () => {
  if (closing) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
  else setClosing(true);
 };
 const closeRef = useRef(onClose);
 useEffect(() => { closeRef.current = requestClose; });
 useEffect(() => {
  if (!product) return;
  const previous = document.activeElement as HTMLElement | null;
  const dialog = dialogRef.current;
  const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])') || []).filter(el => el.getClientRects().length > 0);
  (focusable()[0] || dialog)?.focus();
  const handleKey = (event: KeyboardEvent) => {
   if (event.key === "Escape") { event.preventDefault(); closeRef.current(); }
   if (event.key !== "Tab") return;
   const elements = focusable();
   if (!elements.length) { event.preventDefault(); dialog?.focus(); return; }
   const first = elements[0], last = elements[elements.length - 1];
   if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
   else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  };
  document.addEventListener("keydown", handleKey);
  return () => { document.removeEventListener("keydown", handleKey); previous?.focus(); };
 }, [product]);
 const [imageIndex, setImageIndex] = useState<number | null>(null);
 const sizes = product ? list(product.sizes) : [];
 const colors = product ? list(product.colors) : [];
 const [size, setSize] = useState(sizes.length ? "" : "Free Size");
 const [color, setColor] = useState(colors[0] || "");
 if (!product) return null;
 const images = list(product.images);
 const image = (imageIndex === null ? undefined : images[imageIndex]) || colorImage(images, colors, color, product.colorImages);
 return <div className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 ${closing ? "modal-exit" : ""}`} onClick={requestClose} onAnimationEnd={event => { if (closing && event.target === event.currentTarget) onClose(); }}>
  <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={product.title} onClick={e => e.stopPropagation()} className={`modal-panel relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white`}>
   <button onClick={requestClose} className="absolute right-3 top-3 z-10 rounded-full bg-white p-2 shadow" aria-label="Close"><X size={20}/></button>
   <div className="min-h-0 flex-1 overflow-y-auto p-5"><div className="grid gap-5 sm:grid-cols-2"><div>
    <div className="preview-frame relative aspect-[4/5] overflow-hidden rounded-2xl"><span className="preview-badge">Picked from Closet · Live Preview</span><span className="closet-shadow preview-shadow" aria-hidden="true"/><span className="preview-garment"><img key={image} src={image} onError={imageFallback} alt={language === "hi" ? product.titleHi : product.title} className="h-full w-full rounded-xl object-cover" /></span></div>
    <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="Product image gallery">{images.map((src, index) => <button key={`${src}-${index}`} onClick={() => setImageIndex(index)} aria-label={`View image ${index + 1}`} aria-pressed={imageIndex === index} className={`min-h-11 min-w-11 overflow-hidden rounded border ${imageIndex === index ? "ring-2 ring-[#0f172a]" : ""}`}><img src={src} onError={imageFallback} alt="" className="h-14 w-14 object-cover" /></button>)}</div>
   </div><div><p className="text-xs font-bold uppercase tracking-widest text-[#e11d48]">{product.category}</p><h2 className="mt-2 font-serif text-2xl font-bold text-[#0f172a]">{language === "hi" ? product.titleHi : product.title}</h2><p className="mt-2 text-xl font-bold">₹{product.price}</p><p className="mt-4 text-sm leading-7 text-[#555]">{language === "hi" ? product.descriptionHi : product.description}</p>
    <div className="mt-4 space-y-3 rounded-xl bg-[#f8fafc] p-4 text-sm leading-6 text-[#0f172a]"><p><strong>Sizes / आकार:</strong> {sizes.join(", ") || "Free Size"}</p>{product.measurements && <p><strong>Measurements / नाप:</strong> {product.measurements}</p>}{product.material && <p><strong>Material / कपड़ा:</strong> {product.material}</p>}<p><strong>Delivery / डिलीवरी:</strong> {product.deliveryTerms || "No delivery charge is added to the order total / ऑर्डर में डिलीवरी शुल्क नहीं जुड़ता।"}</p>{product.returnTerms && <p><strong>Returns / वापसी:</strong> {product.returnTerms}</p>}</div>
    {sizes.length > 0 && <fieldset className="mt-4"><legend className="text-sm font-bold">Size / आकार</legend><div className="mt-2 flex flex-wrap gap-2">{sizes.map(s => <button key={s} onClick={() => setSize(s)} aria-pressed={size === s} className={`min-h-11 min-w-11 rounded border px-3 text-sm ${size === s ? "border-[#0f172a] bg-[#0f172a] text-white" : "border-[#ccc]"}`}>{s}</button>)}</div></fieldset>}
    {colors.length > 0 && <fieldset className="mt-4"><legend className="text-sm font-bold">Colour / रंग</legend><div className="mt-2 flex flex-wrap gap-2">{colors.map(c => <button key={c} onClick={() => { setColor(c); setImageIndex(null); }} aria-label={`${language === "hi" ? "रंग" : "Color"} ${colorName(c, language)}`} aria-pressed={color === c} className="flex min-h-11 items-center gap-1 text-xs"><span className={`h-6 w-6 rounded-full border-2 border-white ${color === c ? "ring-2 ring-[#0f172a]" : "ring-1 ring-[#ddd]"}`} style={{ backgroundColor: c }}/><span>{colorName(c, language)}</span></button>)}</div></fieldset>}
   </div></div></div>
   <div className="sticky bottom-0 z-10 shrink-0 border-t bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"><button disabled={!product.inStock || product.stockQuantity <= 0 || !size} onClick={() => { add({ productId: product.id, title: product.title, titleHi: product.titleHi, price: product.price, mrp: product.mrp, image, size, color, qty: 1 }); window.dispatchEvent(new Event("cart-add")); requestClose(); }} className="min-h-11 w-full rounded-lg bg-[#e11d48] p-3 text-sm font-bold text-white disabled:opacity-40">{product.inStock && product.stockQuantity > 0 ? (size ? `ADD TO BAG / जोड़ें · ₹${product.price}` : "SELECT SIZE / आकार चुनें") : "OUT OF STOCK / उपलब्ध नहीं"}</button></div>
  </div>
 </div>;
}
