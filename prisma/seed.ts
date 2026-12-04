import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const products = [
  ['Blue Checked Cotton Shirt', 'नीली चेक सूती शर्ट', 'Shirt', 999, 699],
  ['Navy Checked Casual Shirt', 'नेवी चेक कैजुअल शर्ट', 'Shirt', 1099, 749],
  ['White Printed T-Shirt', 'सफेद प्रिंटेड टी-शर्ट', 'Shirt', 699, 449],
  ['White Graphic T-Shirt', 'सफेद ग्राफिक टी-शर्ट', 'Shirt', 699, 449],
  ['Red Checked Cotton Shirt', 'लाल चेक सूती शर्ट', 'Shirt', 999, 699],
  ['Red Plaid Casual Shirt', 'लाल प्लेड कैजुअल शर्ट', 'Shirt', 1099, 749],
  ['Blue Floral Casual Shirt', 'नीली फूलदार कैजुअल शर्ट', 'Shirt', 1199, 849],
  ['Blue Printed Half Sleeve Shirt', 'नीली प्रिंटेड हाफ स्लीव शर्ट', 'Shirt', 1099, 799],
  ['Green Checked Cotton Shirt', 'हरी चेक सूती शर्ट', 'Shirt', 999, 699],
  ['Green Plaid Casual Shirt', 'हरी प्लेड कैजुअल शर्ट', 'Shirt', 1099, 749],
  ['Dark Floral Kids Dress', 'गहरे रंग की फूलदार बच्चों की ड्रेस', 'Kids', 999, 699],
  ['Floral Party Kids Dress', 'फूलदार बच्चों की पार्टी ड्रेस', 'Kids', 1099, 749],
  ['Red Party Kids Dress', 'लाल बच्चों की पार्टी ड्रेस', 'Kids', 1199, 849],
  ['Black Party Kids Dress', 'काली बच्चों की पार्टी ड्रेस', 'Kids', 1199, 849],
  ['White Printed Kids Dress', 'सफेद प्रिंटेड बच्चों की ड्रेस', 'Kids', 899, 649],
  ['Black Floral Long Kurti', 'काली फूलदार लंबी कुर्ती', 'Kurti', 1299, 899],
  ['White Printed Cotton Kurti', 'सफेद प्रिंटेड सूती कुर्ती', 'Kurti', 999, 699],
  ['White Floral Kurti', 'सफेद फूलदार कुर्ती', 'Kurti', 1099, 749],
  ['Maroon Straight Kurti', 'मैरून सीधी कुर्ती', 'Kurti', 1299, 899],
  ['Maroon Festive Kurti', 'मैरून त्योहारी कुर्ती', 'Kurti', 1399, 999],
  ['Blue Floral Cotton Kurti', 'नीली फूलदार सूती कुर्ती', 'Kurti', 1099, 749],
  ['Blue Printed Saree', 'नीली प्रिंटेड साड़ी', 'Saree', 999, 699],
  ['Navy Cotton Trousers', 'नेवी सूती ट्राउजर', 'Pant', 1199, 849],
  ['Black Everyday Trousers', 'काली रोजाना ट्राउजर', 'Pant', 999, 699],
  ['Blue Straight Fit Pant', 'नीली स्ट्रेट फिट पैंट', 'Pant', 1199, 849],
  ['Navy Casual Pant', 'नेवी कैजुअल पैंट', 'Pant', 1099, 799],
  ['Brown Cotton Chinos', 'भूरी सूती चिनो पैंट', 'Pant', 1399, 999],
  ['Tan Straight Fit Pant', 'टैन स्ट्रेट फिट पैंट', 'Pant', 1299, 899],
  ['Blue Cotton Pant', 'नीली सूती पैंट', 'Pant', 1099, 749],
  ['Teal Casual Trousers', 'टील कैजुअल ट्राउजर', 'Pant', 1199, 849],
  ['White Cotton Trousers', 'सफेद सूती ट्राउजर', 'Pant', 1199, 799],
  ['Light Grey Everyday Pant', 'हल्की ग्रे रोजाना पैंट', 'Pant', 1099, 749],
  ['Black Cotton Saree', 'काली सूती साड़ी', 'Saree', 1399, 999],
  ['Black Festive Saree', 'काली त्योहारी साड़ी', 'Saree', 1899, 1399],
  ['Grey Woven Saree', 'ग्रे बुनी हुई साड़ी', 'Saree', 1599, 1099],
  ['Charcoal Silk Blend Saree', 'चारकोल सिल्क मिश्रित साड़ी', 'Saree', 1999, 1499],
  ['Black Printed Saree', 'काली प्रिंटेड साड़ी', 'Saree', 1299, 899],
  ['Black Classic Saree', 'काली क्लासिक साड़ी', 'Saree', 1499, 1099],
  ['Beige Festive Saree', 'बेज त्योहारी साड़ी', 'Saree', 1999, 1499],
  ['Black and Gold Woven Saree', 'काली सुनहरी बुनी साड़ी', 'Saree', 2499, 1899],
  ['Handloom Cotton Fabric', 'हथकरघा सूती कपड़ा', 'Fabric', 699, 499],
  ['Colourful Cotton Fabric', 'रंगीन सूती कपड़ा', 'Fabric', 599, 449],
  ['Red Woven Suit Fabric', 'लाल बुना हुआ सूट कपड़ा', 'Fabric', 999, 699],
  ['Maroon Printed Fabric', 'मैरून प्रिंटेड कपड़ा', 'Fabric', 799, 549],
  ['Gold Brocade Fabric', 'सुनहरा ब्रोकेड कपड़ा', 'Fabric', 1199, 849],
  ['Black Embroidered Kurti', 'काली कढ़ाई वाली कुर्ती', 'Kurti', 1599, 1199],
  ['Green Cotton Kurti', 'हरी सूती कुर्ती', 'Kurti', 1199, 849],
  ['Yellow Straight Kurti', 'पीली सीधी कुर्ती', 'Kurti', 1099, 749],
  ['Coral Printed Kurti', 'कोरल प्रिंटेड कुर्ती', 'Kurti', 1199, 849],
  ['Multicolour Woven Saree', 'बहुरंगी बुनी हुई साड़ी', 'Saree', 1799, 1299],
] as const;
const productColors = [
  '#1e3a5f', '#1e3a5f', '#f5f5f4', '#f5f5f4', '#b91c1c', '#b91c1c', '#1d4ed8', '#1d4ed8', '#166534', '#166534',
  '#1f2937', '#1f2937', '#dc2626', '#111827', '#f5f5f4', '#111827', '#f5f5f4', '#f5f5f4', '#881337', '#881337',
  '#93c5fd', '#93c5fd', '#1e3a5f', '#111827', '#1e40af', '#1e3a8a', '#92400e', '#b45309', '#0e7490', '#0e7490',
  '#f5f5f4', '#d1d5db', '#111827', '#111827', '#4b5563', '#374151', '#111827', '#111827', '#d6bfa8', '#b45309',
  '#e5e7eb', '#be123c', '#b91c1c', '#881337', '#ca8a04', '#111827', '#86a98a', '#eab308', '#f97360', '#c2410c',
];
async function main() {
  for (const [i, [title, titleHi, category, mrp, price]] of products.entries()) {
    const data = { title, titleHi, category, mrp, price, description: `Comfortable ${title.toLowerCase()} for everyday wear.`, descriptionHi: `${titleHi} आरामदायक और सुंदर।`, sizes: JSON.stringify(category === 'Saree' || category === 'Fabric' ? ['Free Size'] : category === 'Kids' ? ['2-3Y', '4-5Y', '6-7Y', '8-9Y'] : category === 'Pant' ? ['30', '32', '34', '36'] : ['S', 'M', 'L', 'XL']), colors: JSON.stringify([productColors[i]]), images: JSON.stringify([`/products/real/cloth-${String(i + 1).padStart(2, '0')}.jpg`]), isNewArrival: i < 12, stockQuantity: i % 10 === 0 ? 3 : 15, inStock: true };
    await db.product.upsert({ where: { id: `seed-product-${i+1}` }, update: data, create: { id: `seed-product-${i+1}`, ...data } });
  }
  for (const offer of [{ code: 'GAON10', title: '10% off', titleHi: '१०% छूट', discountPct: 10, flatDiscount: 0 }, { code: 'FEST50', title: '₹50 off', titleHi: '₹५० छूट', discountPct: 0, flatDiscount: 50 }]) await db.offer.upsert({ where: { code: offer.code }, update: offer, create: offer });
  const users = [{ phone: '9999999999', name: 'Admin', role: 'ADMIN', totalSpent: 0, orderCount: 0 }, { phone: '9876543210', name: 'Sunita Devi', role: 'CUSTOMER', totalSpent: 42500, orderCount: 32 }, { phone: '9876543211', name: 'Ramesh Kumar', role: 'CUSTOMER', totalSpent: 699, orderCount: 1 }, { phone: '9876543212', name: 'Pooja Singh', role: 'CUSTOMER', totalSpent: 649, orderCount: 1 }];
  for (const u of users) await db.user.upsert({ where: { phone: u.phone }, update: u, create: u });
  const orderProducts = [['Cotton Floral Saree', 649], ['Festive Silk Saree', 1299], ['Printed Cotton Kurti', 549]] as const;
  for (const [i, u] of users.slice(1).entries()) {
    const user = await db.user.findUniqueOrThrow({ where: { phone: u.phone } });
    const data = { userId: user.id, addressSnapshot: JSON.stringify({ village: 'Rampur', phone: u.phone }), itemsSnapshot: JSON.stringify([{ title: orderProducts[i][0], quantity: 1, price: orderProducts[i][1] }]), subtotal: orderProducts[i][1], total: orderProducts[i][1], paymentMethod: 'COD' };
    await db.order.upsert({ where: { id: `seed-order-${i+1}` }, update: data, create: { id: `seed-order-${i+1}`, ...data } });
  }
}
main().finally(() => db.$disconnect());
