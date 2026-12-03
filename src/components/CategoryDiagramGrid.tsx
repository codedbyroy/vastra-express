"use client";
import { Baby, Layers3, Shirt, Sparkles, Scissors, Ribbon } from "lucide-react";
const categories = [
  { name: "Saree", hi: "साड़ी", Icon: Ribbon, bg: "#f8ded5", color: "#b64d43" },
  { name: "Kurti", hi: "कुर्ती", Icon: Sparkles, bg: "#f4e7c9", color: "#aa7a2f" },
  { name: "Shirt", hi: "शर्ट", Icon: Shirt, bg: "#dbe9e0", color: "#427660" },
  { name: "Pant", hi: "पैंट", Icon: Layers3, bg: "#dbe6ed", color: "#547b92" },
  { name: "Kids", hi: "बच्चों के कपड़े", Icon: Baby, bg: "#f3dfe5", color: "#b6627b" },
  { name: "Fabric", hi: "कपड़ा", Icon: Scissors, bg: "#e8e1ef", color: "#806896" },
];
export default function CategoryDiagramGrid({ selected, onSelect }: { selected: string; onSelect: (category: string) => void }) {
 return <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-5">{categories.map(({ name, hi, Icon, bg, color }) => <button key={name} onClick={() => onSelect(selected === name ? "" : name)} aria-pressed={selected === name} className={`group rounded-xl p-2 text-center transition hover:-translate-y-1 ${selected === name ? "ring-2 ring-[#c26743]" : ""}`} style={{ backgroundColor: bg }}><span className="mx-auto flex aspect-square max-h-28 items-center justify-center rounded-full bg-white/45" style={{ color }}><Icon size={54} strokeWidth={1.35} /></span><span className="mt-2 block text-sm font-bold text-[#263e37]">{name}</span><span className="block pb-1 text-xs text-[#5d605b]">{hi}</span></button>)}</div>;
}
