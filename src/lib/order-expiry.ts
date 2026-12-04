import { prisma } from './prisma';

// Unpaid online orders reserve inventory for 30 minutes.
const reservationMs = 30 * 60 * 1000;

export async function expireUnpaidOrders() {
  const cutoff = new Date(Date.now() - reservationMs);
  const orders = await prisma.order.findMany({ where: { paymentMethod: 'RAZORPAY', paymentStatus: 'PENDING', status: 'PLACED', createdAt: { lte: cutoff } }, select: { id: true }, orderBy: { createdAt: 'asc' }, take: 100 });
  for (const { id } of orders) {
    await prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) return;
      const claimed = await tx.order.updateMany({ where: { id, paymentMethod: 'RAZORPAY', paymentStatus: 'PENDING', status: 'PLACED', createdAt: { lte: cutoff } }, data: { status: 'EXPIRED' } });
      if (!claimed.count) return;
      const items: { productId: string; qty: number; variantId?: string }[] = JSON.parse(order.itemsSnapshot);
      for (const item of items) {
        if (item.variantId) await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stockQuantity: { increment: item.qty } } });
        await tx.product.updateMany({ where: { id: item.productId }, data: { stockQuantity: { increment: item.qty }, inStock: true, soldCount: { decrement: item.qty } } });
      }
      await tx.user.update({ where: { id: order.userId }, data: { totalSpent: { decrement: order.total }, orderCount: { decrement: 1 } } });
    });
  }
  return orders.length;
}
