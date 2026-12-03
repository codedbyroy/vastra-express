"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type CartItem = { productId: string; title: string; titleHi: string; price: number; mrp: number; image: string; size: string; color: string; qty: number };
type CartContextValue = { items: CartItem[]; add: (item: CartItem) => void; changeQty: (item: CartItem, delta: number) => void; clear: () => void; language: "en" | "hi"; toggleLanguage: () => void; open: boolean; setOpen: (open: boolean) => void };
const CartContext = createContext<CartContextValue | null>(null);
const same = (a: CartItem, b: CartItem) => a.productId === b.productId && a.size === b.size && a.color === b.color;
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [open, setOpen] = useState(false);
  useEffect(() => { Promise.resolve().then(() => { try { const saved = JSON.parse(localStorage.getItem("vastra-cart") || "[]"); if (Array.isArray(saved)) setItems(saved); } catch {} setReady(true); }); }, []);
  useEffect(() => { if (ready) localStorage.setItem("vastra-cart", JSON.stringify(items)); }, [items, ready]);
  const add = (item: CartItem) => setItems(current => current.some(i => same(i, item)) ? current.map(i => same(i, item) ? { ...i, qty: i.qty + item.qty } : i) : [...current, item]);
  const changeQty = (item: CartItem, delta: number) => setItems(current => current.map(i => same(i, item) ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0));
  return <CartContext.Provider value={{ items, add, changeQty, clear: () => setItems([]), language, toggleLanguage: () => setLanguage(l => l === "en" ? "hi" : "en"), open, setOpen }}>{children}</CartContext.Provider>;
}
export function useCart() { const value = useContext(CartContext); if (!value) throw new Error("CartProvider missing"); return value; }
