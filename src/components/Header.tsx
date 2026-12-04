"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Search, ShoppingBag, Package, Home, Grid2X2 } from "lucide-react";
import { useCart } from "./CartProvider";

export default function Header({ search = "", onSearch, suggestions = [] }: { search?: string; onSearch?: (value: string) => void; suggestions?: string[] }) {
 const { items, language, toggleLanguage, setOpen } = useCart();
 const countRef = useRef<HTMLSpanElement>(null);
 useEffect(() => {
  const animate = () => { const element = countRef.current; if (element) { element.classList.remove("motion-pop"); void element.offsetWidth; element.classList.add("motion-pop"); } };
  window.addEventListener("cart-add", animate);
  return () => window.removeEventListener("cart-add", animate);
 }, []);
 const hi = language === "hi";
 const count = items.reduce((sum, item) => sum + item.qty, 0);
 const placeholder = hi ? "साड़ी, कुर्ती, कपड़े खोजें..." : "Search for styles, brands and more";
 return <>
  <header className="store-header sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
   <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:gap-5 sm:px-8">
    <Link href="/" className="mr-auto leading-none sm:mr-0" aria-label="Vastra Express home"><span className="brand-logo block text-2xl font-black tracking-tight">VASTRA<span className="text-rose-500">.</span></span><span className="mt-1 block text-[10px] font-bold tracking-[.2em] text-slate-500">EXPRESS</span></Link>
    <span className="hidden rounded-full bg-amber-100 px-3 py-2 text-xs font-extrabold text-amber-800 lg:inline-flex">⚡ 30-Min Delivery · तेज़ डिलीवरी</span>
    <div className="order-last flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 sm:order-none sm:mx-auto sm:max-w-md"><Search size={19}/>{onSearch ? <><input list="product-search-suggestions" value={search} onChange={e => onSearch(e.target.value)} placeholder={placeholder} aria-label={hi ? "सामान खोजें" : "Search products"} className="w-full bg-transparent text-sm text-slate-900 outline-none"/><datalist id="product-search-suggestions">{suggestions.map(suggestion => <option key={suggestion} value={suggestion}/>)}</datalist></> : <Link href="/" className="w-full text-sm">{placeholder}</Link>}</div>
    <button onClick={toggleLanguage} aria-label={hi ? "भाषा बदलें" : "Change language"} aria-pressed={hi} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-bold">हिंदी / EN</button>
    <Link href="/orders" className="hidden items-center gap-2 text-sm font-bold sm:flex"><Package size={19}/> {hi ? "ऑर्डर" : "Orders"}</Link>
    <button onClick={() => setOpen(true)} className="bag-button relative flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-sm font-bold text-white" aria-label={hi ? `बैग खोलें, ${count} सामान` : `Open bag, ${count} items`}><ShoppingBag size={19}/><span className="hidden sm:inline">{hi ? "बैग" : "Bag"}</span><span ref={countRef} className="absolute -right-2 -top-2 min-w-5 rounded-full bg-rose-600 px-1 text-center text-xs leading-5">{count}</span></button>
   </div>
  </header>
  <nav aria-label={hi ? "मोबाइल नेविगेशन" : "Mobile navigation"} className="mobile-nav fixed bottom-3 left-3 right-3 z-30 grid grid-cols-4 rounded-2xl border border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-xl backdrop-blur sm:hidden">
   <Link href="/" className="flex flex-col items-center gap-1 py-3 text-xs font-bold text-rose-600"><Home size={20}/>{hi ? "होम" : "Home"}</Link>
   <Link href="/#categories" className="flex flex-col items-center gap-1 py-3 text-xs font-bold"><Grid2X2 size={20}/>{hi ? "श्रेणियाँ" : "Categories"}</Link>
   <Link href="/orders" className="flex flex-col items-center gap-1 py-3 text-xs font-bold"><Package size={20}/>{hi ? "ऑर्डर" : "Orders"}</Link>
   <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-1 py-3 text-xs font-bold"><ShoppingBag size={20}/>{hi ? "बैग" : "Bag"} ({count})</button>
  </nav>
 </>;
}
