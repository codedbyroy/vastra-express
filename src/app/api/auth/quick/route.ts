import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, signSession } from '@/lib/auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.phone !== 'string' || !/^\d{10}$/.test(body.phone) || typeof body?.name !== 'string' || !body.name.trim()) return NextResponse.json({ error: 'Valid phone and name required' }, { status: 400 });
  const code = body.code;
  if (code !== undefined && (typeof code !== 'string' || !/^\d{4,10}$/.test(code))) return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, service = process.env.TWILIO_VERIFY_SERVICE_SID;
  const demoMode = !sid || !token || !service;
  const window = Math.floor(Date.now() / 600000);
  const client = request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (client && client.length <= 100) {
    const id = `client:${client}:${window}`;
    const clientLimit = await prisma.authRateLimit.upsert({ where: { id }, create: { id, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
    if (clientLimit.count > 20) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  }
  const limitKey = `${body.phone}:${window}:${code ? 'check' : 'send'}`;
  const limit = await prisma.authRateLimit.upsert({ where: { id: limitKey }, create: { id: limitKey, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
  if (limit.count > (code ? 5 : 3)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  if (demoMode) {
    if (!code) return NextResponse.json({ verificationRequired: true, demoOtp: '123456' });
    if (code !== '123456') return NextResponse.json({ error: 'Invalid verification code' }, { status: 401 });
  } else {
    const form = new URLSearchParams({ To: `+91${body.phone}`, ...(code ? { Code: code } : { Channel: 'sms' }) });
    let verification;
    try {
      const result = await fetch(`https://verify.twilio.com/v2/Services/${encodeURIComponent(service)}/${code ? 'VerificationCheck' : 'Verifications'}`, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
      if (!result.ok) return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
      verification = await result.json();
    } catch { return NextResponse.json({ error: 'Phone verification unavailable' }, { status: 503 }); }
    if (!code) return NextResponse.json({ verificationRequired: true });
    if (verification.status !== 'approved') return NextResponse.json({ error: 'Invalid verification code' }, { status: 401 });
  }
  const user = await prisma.user.upsert({ where: { phone: body.phone }, create: { phone: body.phone, name: body.name.trim() }, update: {}, include: { addresses: true } });
  if (user.role === 'ADMIN') return NextResponse.json({ error: 'Admin must use PIN authentication' }, { status: 403 });
  const { addresses, ...profile } = user;
  const response = NextResponse.json({ user: profile, addresses });
  response.cookies.set('vx_session', await signSession(user.id), { httpOnly: true, secure: request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return response;
}
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null, addresses: [] });
  const addresses = await prisma.address.findMany({ where: { userId: user.id } });
  return NextResponse.json({ user, addresses });
}
export async function DELETE(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('vx_session', '', { httpOnly: true, path: '/', maxAge: 0, sameSite: 'lax', secure: request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https' });
  return response;
}
