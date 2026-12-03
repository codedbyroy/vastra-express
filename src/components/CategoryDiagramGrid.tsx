"use client";
const categories = [
  { name: "Saree", hi: "साड़ी", bg: "#f4ded6", color: "#a54d43", path: <><path d="M27 12h25l8 12-5 6-4-5v37H24V25l-5 5-5-6 9-12h4z"/><path d="M27 12c0 13 24 22 24 22M27 12c2 20 11 36 24 45M25 56h26"/></> },
  { name: "Kurti", hi: "कुर्ती", bg: "#f3e8cf", color: "#9c6c2d", path: <><path d="M26 12h24l12 10-6 12-6-4 4 32H22l4-32-6 4-6-12z"/><path d="M31 12c0 10 14 10 14 0M38 21v13M24 55h28"/></> },
  { name: "Shirt", hi: "शर्ट", bg: "#dceae1", color: "#427660", path: <><path d="M27 12h22l13 10-6 12-6-4v32H26V30l-6 4-6-12z"/><path d="M27 12l11 10 11-10M38 22v40M43 31h4M43 38h4M43 45h4"/></> },
  { name: "Pant", hi: "पैंट", bg: "#dce8ed", color: "#547b92", path: <><path d="M24 12h28l3 50H42l-4-29-4 29H21z"/><path d="M24 19h28M38 19v14M27 12v7M49 12v7"/></> },
  { name: "Kids", hi: "बच्चे", bg: "#f3dfe5", color: "#ae6075", path: <><path d="M28 14h20l10 9-5 10-5-3v10l8 20H20l8-20V30l-5 3-5-10z"/><path d="M32 14c0 8 12 8 12 0M28 40h20M29 50h18"/></> },
  { name: "Fabric", hi: "कपड़ा", bg: "#e9e1ef", color: "#806896", path: <><path d="M18 20l32-8 9 36-32 9z"/><path d="M18 20l9 37 8 6 31-9-7-6M25 25l26-7M28 34l26-7M30 43l26-7"/></> },
];
export default function CategoryDiagramGrid({ selected, onSelect }: { selected: string; onSelect: (category: string) => void }) {
 return <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">{categories.map(({ name, hi, bg, color, path }) => <button key={name} onClick={() => onSelect(selected === name ? "" : name)} aria-pressed={selected === name} className={`group rounded-2xl p-2.5 text-center shadow-[0_3px_0_rgba(40,40,40,0.06)] transition hover:-translate-y-1 ${selected === name ? "ring-2 ring-[#ad593d] ring-offset-2" : ""}`} style={{ backgroundColor: bg }}><span className="mx-auto flex aspect-square max-h-32 items-center justify-center rounded-xl bg-white/35" style={{ color }}><svg viewBox="0 0 76 76" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4/5 w-4/5 transition group-hover:scale-105">{path}</svg></span><span className="block py-2 text-xs font-bold text-[#263e37] sm:text-sm">{name} · {hi}</span></button>)}</div>;
}
