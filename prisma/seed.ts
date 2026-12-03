import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const products = [
  ['Cotton Floral Saree','सूती फूलदार साड़ी','Saree',899,649], ['Festive Silk Saree','त्योहारी रेशमी साड़ी','Saree',1699,1299],
  ['Printed Cotton Kurti','प्रिंटेड सूती कुर्ती','Kurti',799,549], ['Embroidered Kurti','कढ़ाई वाली कुर्ती','Kurti',1199,849],
  ['Cotton Checked Shirt','सूती चेक शर्ट','Shirt',799,599], ['Linen Blend Shirt','लिनन मिश्रित शर्ट','Shirt',999,749],
  ['Everyday Cotton Pant','रोज़ाना सूती पैंट','Pant',999,699], ['Classic Chino Pant','क्लासिक चिनो पैंट','Pant',1299,899],
  ['Kids Festive Set','बच्चों का त्योहारी सेट','Kids',899,649], ['Kids Cotton Dress','बच्चों की सूती ड्रेस','Kids',699,499],
  ['Printed Cotton Fabric','प्रिंटेड सूती कपड़ा','Fabric',499,349], ['Plain Suit Fabric','सादा सूट कपड़ा','Fabric',599,449],
] as const;
async function main() {
  for (const [i, [title, titleHi, category, mrp, price]] of products.entries()) {
    const data = { title, titleHi, category, mrp, price, description: `Comfortable ${title.toLowerCase()} for everyday wear.`, descriptionHi: `${titleHi} आरामदायक और सुंदर।`, sizes: JSON.stringify(category === 'Saree' || category === 'Fabric' ? ['Free Size'] : ['S','M','L','XL']), colors: JSON.stringify(['#be123c','#1e40af','#15803d']), images: JSON.stringify(['/placeholder.svg']) };
    await db.product.upsert({ where: { id: `seed-product-${i+1}` }, update: data, create: { id: `seed-product-${i+1}`, ...data } });
  }
  for (const offer of [{ code: 'GAON10', title: '10% off', titleHi: '१०% छूट', discountPct: 10, flatDiscount: 0 }, { code: 'FEST50', title: '₹50 off', titleHi: '₹५० छूट', discountPct: 0, flatDiscount: 50 }]) await db.offer.upsert({ where: { code: offer.code }, update: offer, create: offer });
  const users = [{ phone: '9999999999', name: 'Admin', role: 'ADMIN', totalSpent: 0, orderCount: 0 }, { phone: '9876543210', name: 'Sunita Devi', role: 'CUSTOMER', totalSpent: 42500, orderCount: 32 }, { phone: '9876543211', name: 'Ramesh Kumar', role: 'CUSTOMER', totalSpent: 699, orderCount: 1 }, { phone: '9876543212', name: 'Pooja Singh', role: 'CUSTOMER', totalSpent: 649, orderCount: 1 }];
  for (const u of users) await db.user.upsert({ where: { phone: u.phone }, update: u, create: u });
  for (const [i, u] of users.slice(1).entries()) {
    const user = await db.user.findUniqueOrThrow({ where: { phone: u.phone } });
    const data = { userId: user.id, addressSnapshot: JSON.stringify({ village: 'Rampur', phone: u.phone }), itemsSnapshot: JSON.stringify([{ title: products[i][0], quantity: 1, price: products[i][4] }]), subtotal: products[i][4], total: products[i][4], paymentMethod: 'COD' };
    await db.order.upsert({ where: { id: `seed-order-${i+1}` }, update: data, create: { id: `seed-order-${i+1}`, ...data } });
  }
}
main().finally(() => db.$disconnect());
