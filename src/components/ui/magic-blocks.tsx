"use client";

import { useEffect, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function BorderBeam() {
 return <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] p-[2px] [mask:linear-gradient(#fff_0_0)_content-box,linear-gradient(#fff_0_0)] [mask-composite:exclude]"><span className="absolute inset-[-100%] animate-[spin_6s_linear_infinite] bg-[conic-gradient(transparent_0deg,transparent_280deg,#fb7185_320deg,#fcd34d_340deg,transparent_360deg)] motion-reduce:animate-none" /></span>;
}

export function BentoGrid({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
 return <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6", className)} {...props} />;
}

export function BentoCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
 return <div className={cn("min-w-0 rounded-2xl transition-shadow duration-300 hover:shadow-lg motion-reduce:transition-none", className)} {...props} />;
}

const exampleOrders = ["Sunita Devi · Rampur ordered Festive Silk Saree", "Meena Kumari · Sitapur ordered a Kurti", "Anita Singh · Madhopur ordered a Saree"];
export function LiveOrderTicker({ orders = exampleOrders }: { orders?: string[] }) {
 const [index, setIndex] = useState(0);
 useEffect(() => {
  if (orders.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const timer = window.setInterval(() => setIndex(current => (current + 1) % orders.length), 5000);
  return () => window.clearInterval(timer);
 }, [orders]);
 if (!orders.length) return null;
 return <div className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-rose-100 bg-white/80 px-4 py-2 text-xs font-medium text-slate-600 shadow-sm"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" /><span>{orders === exampleOrders && <span className="font-bold">Example: </span>}{orders[index % orders.length]}</span></div>;
}

export function Tilt3DCard({ children, className }: { children: ReactNode; className?: string }) {
 const ref = useRef<HTMLDivElement>(null);
 function move(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  event.currentTarget.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
 }
 function reset() { if (ref.current) ref.current.style.transform = ""; }
 return <div ref={ref} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} className={cn("min-w-0 transition-transform duration-200 ease-out motion-reduce:transition-none", className)}>{children}</div>;
}
