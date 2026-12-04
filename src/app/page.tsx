/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Bell, Heart, Sparkles, SlidersHorizontal } from "lucide-react";
import { CartProvider, useCart } from "@/components/CartProvider";
import Header from "@/components/Header";
import { BorderBeam, LiveOrderTicker } from "@/components/ui/magic-blocks";
import CategoryDiagramGrid from "@/components/CategoryDiagramGrid";
import ProductCard, { Product, list, subscribeWishlist, wishlistSnapshot, wishlistIds } from "@/components/ProductCard";
import ProductDetailModal from "@/components/ProductDetailModal";
import CheckoutDrawer from "@/components/CheckoutDrawer";
import { PaginatedList } from "@/components/pagination";
const filterLabels: Record<string, string> = { "All": "सभी", "New Today": "आज नया", "Under ₹500": "₹500 से कम", "Under ₹1000": "₹1000 से कम" };
const categorySynonyms: Record<string, string[]> = { Saree: ["साड़ी", "साड़ी", "sari", "sarees"], Kurti: ["कुर्ती", "कुरती", "kurtis"], Shirt: ["शर्ट", "कमीज", "कमीज़", "shirts"], Pant: ["पैंट", "पतलून", "pants"], Kids: ["बच्चे", "बच्चों", "बच्चों के कपड़े", "children"], Fabric: ["कपड़ा", "कपड़े", "कपड़े", "fabric"] };
function matchesSearch(product: Product, query: string) {
 const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 const text = `${product.title} ${product.titleHi} ${product.category} ${(categorySynonyms[product.category] || []).join(" ")}`.toLocaleLowerCase();
 const candidates = text.split(/\s+/);
 return words.every(word => text.includes(word) || (word.length >= 4 && candidates.some(candidate => {
  if (Math.abs(candidate.length - word.length) > 1) return false;
  let previous = Array.from({ length: candidate.length + 1 }, (_, i) => i);
  for (let i = 1; i <= word.length; i++) {
   const current = [i];
   for (let j = 1; j <= candidate.length; j++) current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (word[i - 1] === candidate[j - 1] ? 0 : 1));
   previous = current;
  }
  return previous[candidate.length] <= 1;
 })));
}
function Storefront() {
 const [offers, setOffers] = useState<{ code: string }[]>([]); const [copied, setCopied] = useState(""); const [filter, setFilter] = useState("All"); const [products, setProducts] = useState<Product[]>([]); const [category, setCategory] = useState(""); const [search, setSearch] = useState(""); const [selected, setSelected] = useState<Product | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [retry, setRetry] = useState(0); const [notice, setNotice] = useState(""); const { language } = useCart();
 const [catalogPage, setCatalogPage] = useState(1); const [hasMoreProducts, setHasMoreProducts] = useState(false);
 useEffect(() => { const controller = new AbortController(); fetch(`/api/products?limit=20&page=${catalogPage}`, { signal: controller.signal }).then(async r => { if (!r.ok) throw new Error(); const data = await r.json(); if (!Array.isArray(data.products)) throw new Error(); setProducts(previous => catalogPage === 1 ? data.products : [...previous, ...data.products.filter((p: Product) => !previous.some(existing => existing.id === p.id))]); setHasMoreProducts(data.products.length === 20); setError(""); }).catch(() => { if (!controller.signal.aborted) setError("Could not load products / सामान लोड नहीं हुआ"); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [catalogPage, retry]);
 useEffect(() => { fetch("/api/offers").then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(data => setOffers(data.offers)).catch(() => {}); }, []);
 async function copyOffer(code: string) { try { await navigator.clipboard.writeText(code); setCopied(code); } catch { setCopied("error"); } }
 const savedIds = wishlistIds(useSyncExternalStore(subscribeWishlist, wishlistSnapshot, () => "[]"));
 const [lookbookIndex, setLookbookIndex] = useState(0);
 useEffect(() => {
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.querySelector("main");
  if (!root) return;
  const selector = ".motion-stagger > *, .motion-card";
  const observed = new WeakSet<Element>();
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
   if (entry.isIntersecting) { entry.target.classList.add("motion-visible"); observer.unobserve(entry.target); }
  }), { threshold: 0.1 });
  const visit = (node: Element, callback: (card: HTMLElement) => void) => {
   if (node instanceof HTMLElement && node.matches(selector)) callback(node);
   node.querySelectorAll<HTMLElement>(selector).forEach(callback);
  };
  const observe = (card: HTMLElement) => {
   if (observed.has(card) || card.classList.contains("motion-visible")) return;
   observed.add(card);
   const index = card.parentElement ? Array.from(card.parentElement.children).indexOf(card) : 0;
   card.style.setProperty("--stagger-delay", `${(index % 8) * 50}ms`);
   observer.observe(card);
  };
  visit(root, observe);
  const mutations = new MutationObserver(records => records.forEach(record => {
   record.removedNodes.forEach(node => { if (node instanceof Element && !node.isConnected) visit(node, card => { observer.unobserve(card); observed.delete(card); }); });
   record.addedNodes.forEach(node => { if (node instanceof Element) visit(node, observe); });
  }));
  mutations.observe(root, { childList: true, subtree: true });
  return () => { mutations.disconnect(); observer.disconnect(); };
 }, []);
 const [filtersOpen, setFiltersOpen] = useState(false);
 const filtersRef = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (!filtersOpen) return;
  const previous = document.activeElement as HTMLElement | null;
  const dialog = filtersRef.current;
  const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])') || []).filter(el => el.getClientRects().length > 0);
  (focusable()[0] || dialog)?.focus();
  const onKeyDown = (event: KeyboardEvent) => {
   if (event.key === "Escape") { event.preventDefault(); setFiltersOpen(false); return; }
   if (event.key !== "Tab") return;
   const elements = focusable();
   if (!elements.length) { event.preventDefault(); dialog?.focus(); return; }
   const first = elements[0], last = elements[elements.length - 1];
   if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
   else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  };
  const desktop = window.matchMedia("(min-width: 640px)");
  const onResize = () => { if (desktop.matches) setFiltersOpen(false); };
  desktop.addEventListener("change", onResize);
  onResize();
  document.addEventListener("keydown", onKeyDown);
  return () => { desktop.removeEventListener("change", onResize); document.removeEventListener("keydown", onKeyDown); previous?.focus(); };
 }, [filtersOpen]);
 const [sizeFilter, setSizeFilter] = useState(""); const [colorFilter, setColorFilter] = useState(""); const [maxPrice, setMaxPrice] = useState(""); const [sort, setSort] = useState("");
 const visible = useMemo(() => products.filter(p => (filter === "All" || (filter === "New Today" && p.isNewArrival) || (filter === "Under ₹500" && p.price < 500) || (filter === "Under ₹1000" && p.price < 1000)) && (!sizeFilter || list(p.sizes).includes(sizeFilter)) && (!colorFilter || list(p.colors).includes(colorFilter)) && (!maxPrice || p.price <= Number(maxPrice)) && (!category || p.category.toLowerCase() === category.toLowerCase()) && matchesSearch(p, search)).sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : sort === "new" ? Number(b.isNewArrival) - Number(a.isNewArrival) || Date.parse(b.createdAt || "") - Date.parse(a.createdAt || "") || 0 : sort === "discount" ? (b.mrp > 0 ? (b.mrp - b.price) / b.mrp : 0) - (a.mrp > 0 ? (a.mrp - a.price) / a.mrp : 0) : sort === "name" ? (language === "hi" ? a.titleHi.localeCompare(b.titleHi, "hi") : a.title.localeCompare(b.title, "en")) : 0), [products, category, search, filter, sizeFilter, colorFilter, maxPrice, sort, language]); const arrivals = products.filter(p => p.isNewArrival);
 const heroCandidates = products.filter(product => product.inStock && product.stockQuantity > 0 && list(product.images).some(image => image && image !== "/placeholder.svg"));
 const heroProducts: Product[] = [];
 for (const product of [...heroCandidates].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || a.id.localeCompare(b.id))) {
  if (!heroProducts.some(featured => featured.category.toLowerCase() === product.category.toLowerCase())) heroProducts.push(product);
 }
 for (const product of heroCandidates) if (heroProducts.length < 3 && !heroProducts.some(featured => featured.id === product.id)) heroProducts.push(product);
 const heroEdit = heroProducts.slice(0, 3);
 const suggestions = [...new Set(products.flatMap(p => [p.title, p.titleHi, p.category, ...(categorySynonyms[p.category] || [])]))].filter(Boolean);
 function clearFilters() { setFilter("All"); setSizeFilter(""); setColorFilter(""); setMaxPrice(""); setSort(""); setCategory(""); setSearch(""); }
 async function subscribe() { try { if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Notifications are not supported on this device."); const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY; if (!key) throw new Error("Notifications are not configured yet."); const registration = await navigator.serviceWorker.getRegistration(); if (!registration) throw new Error("Notifications are not configured yet."); const permission = await Notification.requestPermission(); if (permission !== "granted") throw new Error("Notification permission was not granted."); const padding = "=".repeat((4 - key.length % 4) % 4); const raw = atob((key + padding).replace(/-/g, "+").replace(/_/g, "/")); const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, c => c.charCodeAt(0)) }); const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription) }); if (!res.ok) throw new Error("Notification subscription is unavailable."); setNotice("Notifications enabled / सूचनाएँ चालू हैं"); } catch (e) { setNotice(e instanceof Error ? e.message : "Notifications unavailable"); } }
 const activeHero = heroEdit[lookbookIndex % (heroEdit.length || 1)];
 const slides = [
  { eyebrow: "THE EVERYDAY EDIT", title: "Your closet,", accent: "but happier.", copy: "Fresh finds, bright prices, and styles made for every day." },
  { eyebrow: "FRESH OFF THE RAIL", title: "New looks.", accent: "Same you.", copy: "Meet the latest pieces picked for your kind of day." },
  { eyebrow: "THE GOOD DEAL EDIT", title: "Big style.", accent: "Little prices.", copy: "Discover more to love for less, all in one place." },
 ];
 const slide = slides[lookbookIndex];
 return <div className="min-h-screen bg-white pb-24 text-slate-900 sm:pb-0">
  <div className="coupon-ticker"><span>✦ LITTLE CODES, BIG JOY</span>{offers.filter(offer => ["GAON10", "FEST50"].includes(offer.code)).map(offer => <button key={offer.code} onClick={() => copyOffer(offer.code)}>{offer.code} <span>{copied === offer.code ? "COPIED ✓" : "· TAP TO COPY"}</span></button>)}<span role="status" className="sr-only">{copied === "error" ? "Could not copy code" : copied ? `${copied} copied` : ""}</span></div>
  <Header search={search} onSearch={setSearch} suggestions={suggestions}/>
  <main>
   <section className="hero-wrap"><div className="hero-grid mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:grid-cols-2 sm:px-8 sm:py-14">
    <div className="hero-copy"><span className="hero-eyebrow"><Sparkles size={15}/> {slide.eyebrow}</span><h1 className="mt-5 text-5xl font-black leading-[1.02] tracking-tight sm:text-7xl">{slide.title}<br/><span>{slide.accent}</span></h1><p className="mt-5 max-w-md text-base leading-7 text-slate-600 sm:text-lg">{slide.copy}</p><a href="#all-products" className="mt-7 inline-flex rounded-xl bg-rose-600 px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-rose-200">SHOP THE COLLECTION</a><LiveOrderTicker/><div className="mt-8 flex items-center gap-2" aria-label="Choose hero slide">{slides.map((item, index) => <button key={item.eyebrow} type="button" onClick={() => setLookbookIndex(index)} aria-label={`Show slide ${index + 1}`} aria-pressed={lookbookIndex === index} className={`hero-dot ${lookbookIndex === index ? "is-active" : ""}`}/>)}</div></div>
    <div className="hero-stage"><div className="hero-orbit"/><span className="hero-sparkle hero-sparkle-one">✦</span><span className="hero-sparkle hero-sparkle-two">✳</span><span className="hero-stamp">YOUR DAILY<br/>STYLE FIX ✦</span>{activeHero ? <button type="button" onClick={() => setSelected(activeHero)} className="hero-product" aria-label={`View ${activeHero.title}`}><span className="hero-product-image relative"><BorderBeam/><img src={list(activeHero.images).find(image => image && image !== "/placeholder.svg")} onError={e => { e.currentTarget.style.display = "none"; }} alt={language === "hi" ? activeHero.titleHi : activeHero.title}/></span></button> : <div className="hero-placeholder">THE<br/>CLOSET<br/>EDIT.</div>}<span className="hero-floor-shadow"/><span className="hero-tag"><strong>NEW FINDS</strong><br/>made for you ✨</span></div>
   </div></section>
   <div className="mx-auto max-w-7xl px-4 sm:px-8">
    <section id="categories" className="py-14"><div className="section-heading"><div><p>THE STYLE LINEUP</p><h2>{language === "hi" ? "श्रेणी से चुनें" : "Shop by category"}</h2></div>{category && <button onClick={() => setCategory("")} className="text-sm font-bold text-rose-600">Clear filter</button>}</div><CategoryDiagramGrid products={products} selected={category} onSelect={value => { setCategory(value); document.getElementById("all-products")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }}/></section>
    <section className="border-t border-slate-100 py-12"><div className="section-heading"><div><p>FRESH ON THE RAIL</p><h2>{language === "hi" ? "आज का नया माल" : "New stock today"}</h2></div><a href="#all-products" className="text-sm font-bold text-rose-600">View all</a></div>{loading ? <p role="status" className="py-4 text-sm text-slate-500">Loading products / सामान लोड हो रहा है...</p> : error ? <p className="py-4 text-sm text-slate-500">Products unavailable / सामान उपलब्ध नहीं है</p> : arrivals.length ? <div className="stock-rail grid auto-cols-[70%] grid-flow-col gap-4 overflow-x-auto pb-4 sm:auto-cols-[30%] lg:auto-cols-[22%]">{arrivals.map(p => <ProductCard key={p.id} product={p} onDetails={setSelected}/>)}</div> : <p className="py-4 text-sm text-slate-500">New arrivals will appear here / नया माल जल्द आएगा</p>}</section>
    <section id="all-products" className="border-t border-slate-100 py-12"><div className="section-heading"><div><p>THE WHOLE CLOSET</p><h2>{category ? (language === "hi" ? categorySynonyms[category]?.[0] || category : category) : (language === "hi" ? "सभी कपड़े" : "All products")} <span className="text-base font-medium text-slate-400">{!loading && !error && `(${visible.length})`}</span></h2></div></div>
     <button type="button" aria-haspopup="dialog" aria-expanded={filtersOpen} aria-controls="mobile-filters" onClick={() => setFiltersOpen(true)} className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold sm:hidden"><SlidersHorizontal size={17}/> Filters and sort</button>
     <div className={`${filtersOpen ? "fixed inset-0 z-50 flex bg-black/50" : "hidden"} sm:static sm:z-auto sm:block sm:bg-transparent`} onClick={() => setFiltersOpen(false)}><div id="mobile-filters" ref={filtersRef} tabIndex={filtersOpen ? -1 : undefined} role={filtersOpen ? "dialog" : undefined} aria-modal={filtersOpen ? true : undefined} aria-label={filtersOpen ? "Filters and sort" : undefined} className="ml-auto h-full w-[min(90%,24rem)] overflow-y-auto bg-white p-5 sm:h-auto sm:w-auto sm:overflow-visible sm:rounded-2xl sm:bg-slate-50 sm:p-4" onClick={e => e.stopPropagation()}>
      <div className="mb-4 flex items-center justify-between sm:hidden"><h3 className="font-bold">Filters and sort</h3><button type="button" onClick={() => setFiltersOpen(false)} className="min-h-11 px-3" aria-label="Close filters">✕</button></div>
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter products">{Object.keys(filterLabels).map(option => <button key={option} onClick={() => setFilter(option)} aria-pressed={filter === option} className={`rounded-full border px-4 py-2 text-xs font-bold ${filter === option ? "border-rose-600 bg-rose-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}>{language === "hi" ? filterLabels[option] : option}</button>)}</div>
      <div className="flex flex-wrap items-center gap-3"><button type="button" onClick={clearFilters} className="min-h-11 rounded-lg px-3 text-sm font-bold text-rose-600">Clear all</button>{[["Size / आकार", sizeFilter, setSizeFilter, [...new Set(products.flatMap(p => list(p.sizes)))].sort()], ["Colour / रंग", colorFilter, setColorFilter, [...new Set(products.flatMap(p => list(p.colors)))].sort()]].map(([label, value, setter, options]) => <label key={label as string} className="text-sm font-semibold">{label as string}<select className="ml-2 min-h-11 rounded-lg border border-slate-200 bg-white p-2" value={value as string} onChange={e => (setter as (v: string) => void)(e.target.value)}><option value="">All</option>{(options as string[]).map(option => <option key={option} value={option}>{option}</option>)}</select></label>)}<label className="text-sm font-semibold">Max price <input type="number" min="0" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className="min-h-11 w-24 rounded-lg border border-slate-200 bg-white p-2"/></label><label className="text-sm font-semibold">Sort <select value={sort} onChange={e => setSort(e.target.value)} className="min-h-11 rounded-lg border border-slate-200 bg-white p-2"><option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="new">Newest first</option><option value="discount">Biggest discount</option><option value="name">Name: A to Z</option></select></label></div><button type="button" onClick={() => setFiltersOpen(false)} className="mt-4 min-h-11 w-full rounded-xl bg-rose-600 px-4 font-bold text-white sm:hidden">View results ({visible.length})</button>
     </div></div>
     {loading && <p role="status" className="py-8 text-center text-slate-500">Loading products / सामान लोड हो रहा है...</p>}{error && <div role="alert" className="my-4 text-rose-700"><p>{error}</p><button type="button" onClick={() => { setError(""); setLoading(true); setRetry(value => value + 1); }} className="mt-3 rounded-lg bg-rose-600 px-4 py-3 font-bold text-white">Retry / फिर से कोशिश करें</button></div>}{!loading && !error && !visible.length && <p className="py-8 text-center text-slate-500">No products found / कोई कपड़ा नहीं मिला</p>}<p className="mt-3 text-sm text-slate-500">Filters and sorting apply to loaded products / फ़िल्टर और क्रम लोड किए गए सामान पर लागू होते हैं</p><PaginatedList key={JSON.stringify([filter, category, search, sizeFilter, colorFilter, maxPrice, sort])} items={visible} className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4" render={p => <ProductCard key={p.id} product={p} onDetails={setSelected}/>}/>{hasMoreProducts && <button type="button" disabled={loading} onClick={() => { setLoading(true); setCatalogPage(page => page + 1); }} className="mt-4 min-h-11 rounded-lg border px-4 font-bold disabled:opacity-50">Load more products / और सामान देखें</button>}
    </section>
    <section id="saved-items" className="border-t border-slate-100 py-12"><div className="section-heading"><div><p>YOUR PERSONAL EDIT</p><h2><Heart className="mr-2 inline text-rose-600"/>Saved items <span className="text-base font-medium text-slate-400">({savedIds.length})</span></h2></div></div>{products.some(p => savedIds.includes(p.id)) ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{products.filter(p => savedIds.includes(p.id)).map(p => <ProductCard key={p.id} product={p} onDetails={setSelected}/>)}</div> : <p className="rounded-2xl bg-rose-50 p-6 text-sm text-slate-600">Tap a heart to save your favourites here.</p>}</section>
    <section className="mb-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-violet-100 p-6"><div className="flex items-center gap-4"><span className="rounded-full bg-white p-3 text-violet-600"><Bell/></span><div><h2 className="text-xl font-extrabold">Good news travels fast!</h2><p className="text-sm text-slate-600">Get updates on new stock & offers</p></div></div><button onClick={subscribe} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Notify me</button>{notice && <p role="status" className="w-full text-sm">{notice}</p>}</section>
   </div>
  </main><footer className="bg-slate-900 p-7 text-center text-sm text-white">VASTRA EXPRESS · Your closet, your way.</footer><ProductDetailModal key={selected?.id || "closed"} product={selected} onClose={() => setSelected(null)}/><CheckoutDrawer/>
 </div>;
}
export default function Home() { return <CartProvider><Storefront/></CartProvider>; }
