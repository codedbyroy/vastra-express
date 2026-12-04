/* eslint-disable @next/next/no-img-element */
"use client";
import { type Product, list } from "./ProductCard";
const categories = [
 { name: "Saree", hi: "साड़ी" },
 { name: "Kurti", hi: "कुर्ती" },
 { name: "Shirt", hi: "शर्ट" },
 { name: "Pant", hi: "पैंट" },
 { name: "Kids", hi: "बच्चे" },
 { name: "Fabric", hi: "कपड़ा" },
];
export default function CategoryDiagramGrid({ selected, onSelect, products }: { selected: string; onSelect: (category: string) => void; products: Product[] }) {
 return <div className="motion-stagger grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 sm:gap-6">{categories.map(({ name, hi }) => {
  const matches = products.filter(product => product.category.toLowerCase() === name.toLowerCase());
  const image = [...matches].sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(b.isNewArrival) - Number(a.isNewArrival) || a.id.localeCompare(b.id)).flatMap(product => list(product.images)).find(src => src && src !== "/placeholder.svg");
  const active = selected.toLowerCase() === name.toLowerCase();
  return <button type="button" key={name} onClick={() => onSelect(active ? "" : name)} aria-pressed={active} className={`motion-interactive group rounded-2xl border-2 p-3 text-left shadow-sm transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263e37] ${active ? "border-[#263e37] bg-[#263e37] text-white ring-2 ring-[#263e37] ring-offset-2" : "border-transparent bg-[#f4e8dc] text-[#263e37] hover:border-[#b8785d]"}`}><span className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-[#e9d8c4]"><span aria-hidden="true" className="absolute inset-0 flex items-center justify-center px-3 text-center font-serif text-xl text-[#765d4d]">{hi}</span>{image && <img key={image} src={image} onError={e => { e.currentTarget.style.display = "none"; }} alt="" className="relative h-full w-full object-cover transition group-hover:scale-105" />}</span><span className="block pt-4 pb-2 text-sm font-bold"><span className="font-serif text-lg">{name}</span> <span className={active ? "text-[#f5c5a3]" : "text-[#76513d]"}>· {hi}</span><span className={`mt-1 block text-xs font-medium ${active ? "text-white" : "text-[#526158]"}`}>{matches.length} styles / डिज़ाइन{active && (" · ✓")}</span></span></button>;
 })}</div>;
}
