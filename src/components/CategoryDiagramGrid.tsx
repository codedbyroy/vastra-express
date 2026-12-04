/* eslint-disable @next/next/no-img-element */
"use client";
import { list, type Product } from "./ProductCard";
const categories = [
 { name: "Saree", hi: "साड़ी" },
 { name: "Kurti", hi: "कुर्ती" },
 { name: "Shirt", hi: "शर्ट" },
 { name: "Pant", hi: "पैंट" },
 { name: "Kids", hi: "बच्चे" },
 { name: "Fabric", hi: "कपड़ा" },
];
export default function CategoryDiagramGrid({ selected, onSelect, products }: { selected: string; onSelect: (category: string) => void; products: Product[] }) {
 return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 sm:gap-6">{categories.map(({ name, hi }) => {
  const image = products.filter(product => product.category.toLowerCase() === name.toLowerCase()).flatMap(product => list(product.images)).find(src => src && src !== "/placeholder.svg");
  return <button type="button" key={name} onClick={() => onSelect(selected === name ? "" : name)} aria-pressed={selected === name} className={`group rounded-2xl bg-[#f4e8dc] p-3 text-left shadow-[0_3px_0_rgba(40,40,40,0.06)] transition hover:-translate-y-1 ${selected === name ? "ring-2 ring-[#ad593d] ring-offset-2" : ""}`}><span className="block aspect-[4/5] overflow-hidden rounded-xl bg-[#e9d8c4]">{image ? <img src={image} alt="" className="h-full w-full object-cover transition group-hover:scale-105" /> : <span aria-hidden="true" className="flex h-full items-center justify-center px-3 text-center font-serif text-xl text-[#765d4d]">{hi}</span>}</span><span className="block pt-4 pb-2 text-sm font-bold text-[#263e37]">{name} · {hi}</span></button>;
 })}</div>;
}
