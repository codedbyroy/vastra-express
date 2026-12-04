"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Search, ShoppingBag, Package, Home, Grid2X2 } from "lucide-react";
import { useCart } from "./CartProvider";

export default function Header({ search = "", onSearch, suggestions = [] }: { search?: string; onSearch?: (value: string) => void; suggestions?: string[] }) {
  const { items, language, toggleLanguage, setOpen } = useCart();
  const bagCountRef = useRef<HTMLSpanElement>(null);
  const mobileCountRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const animate = () => {
      [bagCountRef.current, mobileCountRef.current].forEach(element => {
        if (!element) return;
        element.classList.remove("motion-pop");
        void element.offsetWidth;
        element.classList.add("motion-pop");
      });
    };
    window.addEventListener("cart-add", animate);
    return () => window.removeEventListener("cart-add", animate);
  }, []);
  const hi = language === "hi";
  const searchLabel = hi ? "सामान खोजें" : "Search products";
  const searchPlaceholder = hi ? "साड़ी, कुर्ती, कपड़े खोजें..." : "Search sarees, kurtis, clothes...";
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  return <>
    <header className="sticky top-0 z-30 border-b border-[#e8e2d8] bg-[#fffdf9]/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:gap-6 sm:px-8">
        <Link href="/" className="mr-auto leading-none sm:mr-0"><span className="block font-serif text-xl font-black tracking-tight text-[#203c33] sm:text-2xl">VASTRA <span className="text-[#be5d3d]">EXPRESS</span></span><span className="mt-1 block text-[9px] font-bold tracking-[.18em] text-[#777]">वस्त्र एक्सप्रेस · APNI DUKAAN</span></Link>
        <div className="order-last flex w-full items-center gap-2 rounded-full border border-[#e8e2d8] bg-[#f7f5f0] px-4 py-2.5 text-[#66736b] sm:order-none sm:mx-auto sm:max-w-md"> <Search size={18}/>{onSearch ? <><input list="product-search-suggestions" value={search} onChange={e => onSearch(e.target.value)} placeholder={searchPlaceholder} aria-label={searchLabel} className="w-full bg-transparent text-sm outline-none" /><datalist id="product-search-suggestions">{suggestions.map(suggestion => <option key={suggestion} value={suggestion} />)}</datalist></> : <Link href="/" className="w-full text-sm">{searchPlaceholder}</Link>}</div>
        <button onClick={toggleLanguage} aria-label={hi ? "भाषा बदलें" : "Change language"} aria-pressed={language === "hi"} className="rounded-full border border-[#d0b8a5] bg-[#fff7ec] px-3 py-2 text-xs font-bold text-[#684534]">हिंदी / EN</button>
        <Link href="/orders" className="hidden items-center gap-1.5 text-xs font-bold sm:flex"><Package size={19}/> {hi ? "ऑर्डर" : "Orders"}</Link>
        <button onClick={() => setOpen(true)} className="relative flex items-center gap-1.5 text-xs font-bold" aria-label={hi ? `बैग खोलें, ${count} सामान` : `Open bag, ${count} items`}><ShoppingBag size={21}/><span className="hidden sm:inline">{hi ? "बैग" : "Bag"}</span><span ref={bagCountRef} className="absolute -right-2 -top-2 min-w-4 rounded-full bg-[#c45e3c] px-1 text-center text-[10px] leading-4 text-white">{count}</span></button>
      </div>
    </header>
    <nav aria-label={hi ? "मोबाइल नेविगेशन" : "Mobile navigation"} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#e8e2d8] bg-[#fffdf9] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(30,50,40,0.08)] sm:hidden">
      <Link href="/" className="flex flex-col items-center gap-1 py-2 text-[10px] font-bold"><Home size={20}/>{hi ? "होम" : "Home"}</Link>
      <Link href="/#categories" className="flex flex-col items-center gap-1 py-2 text-[10px] font-bold"><Grid2X2 size={20}/>{hi ? "श्रेणियाँ" : "Categories"}</Link>
      <Link href="/orders" className="flex flex-col items-center gap-1 py-2 text-[10px] font-bold"><Package size={20}/>{hi ? "ऑर्डर" : "Orders"}</Link>
      <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-1 py-2 text-[10px] font-bold"><ShoppingBag size={20}/><span>{hi ? "बैग" : "Bag"} <span ref={mobileCountRef} className="inline-block">({count})</span></span></button>
    </nav>
  </>;
}
