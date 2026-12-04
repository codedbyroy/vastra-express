/* eslint-disable @next/next/no-img-element */
"use client";
import { BentoCard, BentoGrid } from "@/components/ui/magic-blocks";
import { type Product, list } from "./ProductCard";
const categories = [
 { name: "Saree", hi: "साड़ी", tone: "category-rose" }, { name: "Kurti", hi: "कुर्ती", tone: "category-violet" },
 { name: "Shirt", hi: "शर्ट", tone: "category-blue" }, { name: "Pant", hi: "पैंट", tone: "category-amber" },
 { name: "Kids", hi: "बच्चे", tone: "category-mint" }, { name: "Fabric", hi: "कपड़ा", tone: "category-pink" },
];
export default function CategoryDiagramGrid({ selected, onSelect, products }: { selected: string; onSelect: (category: string) => void; products: Product[] }) {
 return <BentoGrid>{categories.map(({ name, hi, tone }) => {
  const matches = products.filter(product => product.category.toLowerCase() === name.toLowerCase());
  const image = [...matches].sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(b.isNewArrival) - Number(a.isNewArrival)).flatMap(product => list(product.images)).find(src => src && src !== "/placeholder.svg");
  const active = selected.toLowerCase() === name.toLowerCase();
  return <BentoCard key={name}><button type="button" onClick={() => onSelect(active ? "" : name)} aria-pressed={active} className={`category-card ${tone} group w-full overflow-hidden rounded-2xl p-2 text-left ${active ? "ring-2 ring-rose-600 ring-offset-2" : ""}`}><span className="relative block aspect-[4/4] overflow-hidden rounded-xl"><span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-slate-500">{hi}</span>{image && <img src={image} onError={e => { e.currentTarget.style.display = "none"; }} alt="" className="relative h-full w-full object-cover transition duration-500 group-hover:scale-105"/>}</span><span className="block px-2 py-3"><span className="block text-base font-extrabold text-slate-900">{name} <span className="font-medium text-slate-600">· {hi}</span></span><span className="mt-1 block text-xs font-semibold text-slate-600">{matches.length} styles</span></span></button></BentoCard>;
 })}</BentoGrid>;
}
