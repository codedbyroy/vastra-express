import * as webPush from 'web-push';
import type { PushSubscription } from '@prisma/client';

export function isAllowedPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return endpoint.length <= 2048 && url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.hash && ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(url.hostname);
  } catch { return false; }
}

type PushMessage = { title: string; body: string; url?: string };
export async function sendPushToUsers(subscriptions: PushSubscription[], message: PushMessage) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return { sent: 0, skipped: true };
  webPush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@vastraexpress.com', publicKey, privateKey);
  const results = await Promise.allSettled(subscriptions.filter(subscription => isAllowedPushEndpoint(subscription.endpoint)).map(subscription => webPush.sendNotification({
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  }, JSON.stringify(message))));
  return { sent: results.filter(result => result.status === 'fulfilled').length, skipped: false };
}
