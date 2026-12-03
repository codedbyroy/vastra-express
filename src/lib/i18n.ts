export type Language = 'hi' | 'en';

export const dictionary = {
  en: {
    saree: 'Saree', kurti: 'Kurti', shirt: 'Shirt', pant: 'Pant', kids: 'Kids', fabric: 'Fabric',
    hero: 'Clothes for the whole family', newArrivals: 'New Arrivals', offers: 'Offers',
    addToBag: 'Add to Bag', size: 'Size', color: 'Color', checkout: 'Checkout',
    house: 'House', landmark: 'Landmark', mohalla: 'Mohalla', village: 'Village', phone: 'Phone',
    upiCard: 'UPI/Card', cashOnDelivery: 'Cash on Delivery',
    placed: 'Placed', packed: 'Packed', outForDelivery: 'Out for Delivery', delivered: 'Delivered',
    admin: 'Admin', dashboard: 'Dashboard', orders: 'Orders', products: 'Products', customers: 'Customers',
    totalRevenue: 'Total Revenue', totalOrders: 'Total Orders', totalCustomers: 'Total Customers',
    lowStock: 'Out of Stock', topProducts: 'Top Products', premiumCustomers: 'Premium Customers',
    orderStatus: 'Order Status', paymentStatus: 'Payment Status', sendNotification: 'Send Notification',
  },
  hi: {
    saree: 'साड़ी', kurti: 'कुर्ती', shirt: 'शर्ट', pant: 'पैंट', kids: 'बच्चे', fabric: 'कपड़ा',
    hero: 'पूरे परिवार के कपड़े', newArrivals: 'नए कपड़े', offers: 'ऑफ़र',
    addToBag: 'बैग में डालें', size: 'नाप', color: 'रंग', checkout: 'ऑर्डर करें',
    house: 'घर', landmark: 'पहचान', mohalla: 'मोहल्ला', village: 'गाँव', phone: 'फ़ोन',
    upiCard: 'UPI/कार्ड', cashOnDelivery: 'सामान मिलने पर पैसे दें',
    placed: 'ऑर्डर मिला', packed: 'पैक हो गया', outForDelivery: 'पहुँचाने निकला', delivered: 'पहुँच गया',
    admin: 'एडमिन', dashboard: 'डैशबोर्ड', orders: 'ऑर्डर', products: 'सामान', customers: 'ग्राहक',
    totalRevenue: 'कुल बिक्री', totalOrders: 'कुल ऑर्डर', totalCustomers: 'कुल ग्राहक',
    lowStock: 'सामान खत्म', topProducts: 'सबसे ज़्यादा बिकने वाला सामान', premiumCustomers: 'खास ग्राहक',
    orderStatus: 'ऑर्डर की स्थिति', paymentStatus: 'भुगतान की स्थिति', sendNotification: 'सूचना भेजें',
  },
} as const;
export type TranslationKey = keyof typeof dictionary.en;
export function t(lang: Language, key: TranslationKey): string { return dictionary[lang][key]; }
