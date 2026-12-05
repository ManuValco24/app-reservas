import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { bar } from '@/db/schema';

export async function getBar() {
  const [row] = await db.select().from(bar).where(eq(bar.id, 'main')).limit(1);
  return row ?? { id: 'main', nombre: 'Mi bar', logoUrl: '', enlaceCarta: '', confirmacionAutomatica: false, whatsappPhoneId: '', whatsappUserId: '' };
}

/** Today in Madrid as YYYY-MM-DD, and the current HH:MM there. */
export function nowMadrid() {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
  return { today: p.slice(0, 10), time: p.slice(11, 16) };
}

export async function sendWhatsApp(phoneId: string, phone: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN;
  if (!token || !phoneId) {
    console.log('whatsapp: not configured, message not sent');
    return false;
  }
  let to = phone.replace(/\D/g, '');
  if (to.length === 9) to = `34${to}`;
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
    });
    console.log('whatsapp: sent', res.status);
    return res.ok;
  } catch (e) {
    console.error('whatsapp: failed', e);
    return false;
  }
}

export function mensaje(bar: string, nombre: string, fecha: string, hora: string, ok: boolean) {
  return ok
    ? `Hola ${nombre}, tu reserva en ${bar} para el ${fecha} a las ${hora} está confirmada. ¡Te esperamos!`
    : `Hola ${nombre}, lo sentimos: no hemos podido reservar tu mesa en ${bar} para el ${fecha} a las ${hora}. Puedes probar con otra hora.`;
}
