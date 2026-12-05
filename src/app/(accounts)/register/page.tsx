import type { Metadata } from 'next';
import { connection } from 'next/server';

import { ConAcceso } from '../acceso';
import { AuthForm } from '../auth-form';
import { text } from '../text';

import { googleClient } from '@/lib/auth';
import { isPreviewSurface } from '@/lib/request-origin';

export const metadata: Metadata = { title: text.signUp.title };

export default async function RegisterPage() {
  await connection(); // read at request time: the Google button follows the project's secrets
  return <ConAcceso><AuthForm google={googleClient() !== null} mode="sign-up" preview={isPreviewSurface()} /></ConAcceso>;
}
