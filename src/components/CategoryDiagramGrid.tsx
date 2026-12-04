/* eslint-disable @next/next/no-img-element */
"use client";
import { type Product } from "./ProductCard";
const categories = [
 { name: "Saree", hi: "साड़ी", image: "photo-1610030469983-98e550d6193c" },
 { name: "Kurti", hi: "कुर्ती", image: "photo-1583391733956-6c78276477e9" },
 { name: "Shirt", hi: "शर्ट", image: "photo-1598033129183-c4f50c736f10" },
 { name: "Pant", hi: "पैंट", image: "photo-1473966968600-fa801b869a1a" },
 { name: "Kids", hi: "बच्चे", image: "photo-1519238263530-99bdd11df2ea" },
 { name: "Fabric", hi: "कपड़ा", image: "photo-1558618666-fcd25c85cd64" },
];
export default function CategoryDiagramGrid({ selected, onSelect, products }: { selected: string; onSelect: (category: string) => void; products: Product[] }) {
 return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 sm:gap-6">{categories.map(({ name, hi, image: fallback }) => {
  const image = `https://images.unsplash.com/${fallback}?auto=format&fit=crop&w=500&q=80`;
  const count = products.filter(product => product.category.toLowerCase() === name.toLowerCase()).length;
  return <button type="button" key={name} onClick={() => onSelect(selected === name ? "" : name)} aria-pressed={selected === name} className={`group rounded-2xl bg-[#f4e8dc] p-3 text-left shadow-[0_3px_0_rgba(40,40,40,0.06)] transition hover:-translate-y-1 ${selected === name ? "ring-2 ring-[#ad593d] ring-offset-2" : ""}`}><span className="block aspect-[4/5] overflow-hidden rounded-xl bg-[#e9d8c4]">{image ? <img src={image} alt="" className="h-full w-full object-cover transition group-hover:scale-105" /> : <span aria-hidden="true" className="flex h-full items-center justify-center px-3 text-center font-serif text-xl text-[#765d4d]">{hi}</span>}</span><span className="block pt-4 pb-2 text-sm font-bold text-[#263e37]"><span className="font-serif text-lg">{name}</span> <span className="text-[#76513d]">· {hi}</span><span className="mt-1 block text-xs font-medium text-[#526158]">{count} styles / डिज़ाइन</span></span></button>;
 })}</div>;
}
