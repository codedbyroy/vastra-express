"use client";
const categories = [
  { name: "Saree", hi: "साड़ी", bg: "#f4ded6", color: "#a54d43", path: <><path d="M22 14h30l7 10-6 5-5-5v8l8 29H20l7-29v-8l-5 5-6-5z"/><path d="M27 14c1 12 12 19 26 23M26 19c4 18 15 29 28 35M22 56h32M32 58h2m5 0h2m5 0h2"/></> },
  { name: "Kurti", hi: "कुर्ती", bg: "#f3e8cf", color: "#9c6c2d", path: <><path d="M26 12h24l12 10-6 12-6-4 4 32H22l4-32-6 4-6-12z"/><path d="M31 12c0 10 14 10 14 0M38 21v13M24 55h28"/></> },
  { name: "Shirt", hi: "शर्ट", bg: "#dceae1", color: "#427660", path: <><path d="M27 12h22l13 10-6 12-6-4v32H26V30l-6 4-6-12z"/><path d="M27 12l11 10 11-10M38 22v40M43 31h4M43 38h4M43 45h4"/></> },
  { name: "Pant", hi: "पैंट", bg: "#dce8ed", color: "#547b92", path: <><path d="M24 12h28l3 50H42l-4-29-4 29H21z"/><path d="M24 19h28M38 19v14M27 12v7M49 12v7"/></> },
  { name: "Kids", hi: "बच्चे", bg: "#f3dfe5", color: "#ae6075", path: <><path d="M17 18h15l7 6-4 7-4-3v18H18V28l-4 3-4-7zM45 18h17l2 28h-8l-2-15-2 15h-8z"/><path d="M21 18c0 6 8 6 8 0M20 38h9M46 24h17M22 54h32M26 58h24"/><circle cx="25" cy="32" r="2"/></> },
  { name: "Fabric", hi: "कपड़ा", bg: "#e9e1ef", color: "#806896", path: <><path d="M18 20l32-8 9 36-32 9z"/><path d="M18 20l9 37 8 6 31-9-7-6M25 25l26-7M28 34l26-7M30 43l26-7"/></> },
];
export default function CategoryDiagramGrid({ selected, onSelect }: { selected: string; onSelect: (category: string) => void }) {
 return <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">{categories.map(({ name, hi, bg, color, path }) => <button key={name} onClick={() => onSelect(selected === name ? "" : name)} aria-pressed={selected === name} className={`group rounded-2xl p-2.5 text-center shadow-[0_3px_0_rgba(40,40,40,0.06)] transition hover:-translate-y-1 ${selected === name ? "ring-2 ring-[#ad593d] ring-offset-2" : ""}`} style={{ backgroundColor: bg }}><span className="mx-auto flex aspect-square max-h-32 items-center justify-center rounded-xl bg-white/35" style={{ color }}><svg viewBox="0 0 76 76" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4/5 w-4/5 transition group-hover:scale-105">{path}</svg></span><span className="block py-2 text-xs font-bold text-[#263e37] sm:text-sm">{name} · {hi}</span></button>)}</div>;
}
