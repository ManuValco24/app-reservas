// Every word the account pages and their e-mails show, in one place: translate the site by editing only this file.
export const text = {
  signIn: {
    title: 'Bienvenido de nuevo',
    lead: 'Entra para continuar.',
    submit: 'Entrar',
    forgot: '¿Has olvidado la contraseña?',
    other: '¿Eres nuevo?',
    otherLink: 'Crear una cuenta',
  },
  signUp: {
    title: 'Crea tu cuenta',
    lead: 'Tarda menos de un minuto.',
    submit: 'Crear cuenta',
    other: '¿Ya tienes cuenta?',
    otherLink: 'Entrar',
  },
  fields: {
    name: 'Nombre',
    email: 'Correo',
    password: 'Contraseña',
    newPassword: 'Nueva contraseña',
    currentPassword: 'Contraseña actual',
    code: 'Código',
  },
  google: 'Continuar con Google',
  orEmail: 'o con tu correo',
  googleFailed: 'Google sign-in did not finish. Try again.',
  googleNotLinked:
    'This e-mail already has an account with a password. Sign in with it, confirm your e-mail on /account, then Google works too.',
  wait: 'Espera…',
  verifyingHuman: 'Verifying you’re human…',
  failed: 'Algo ha fallado. Inténtalo de nuevo.',
  passwordHint: 'Mínimo 8 caracteres.',
  /** loginfix: inside another site's frame, a browser that keeps no sign-in there */
  framedBlocked:
    'You are signed in, but this browser does not keep the sign-in inside another website. Open the app in its own tab to continue.',
  openNewTab: 'Open in a new tab',
  /** ownermail: the preview's sign-in and sign-up only — its accounts live in the preview's own database */
  previewAccounts:
    'Vista previa: las cuentas creadas aquí son de prueba. La web publicada tiene sus propias cuentas.',
  /** what a wrong, old or over-tried code answers (better-auth's codes) */
  codeErrors: {
    INVALID_OTP: 'Ese código no es correcto. Revísalo e inténtalo de nuevo.',
    OTP_EXPIRED: 'Ese código ha caducado. Pide uno nuevo.',
    TOO_MANY_ATTEMPTS: 'Demasiados intentos. Pide un código nuevo.',
  } as Partial<Record<string, string>>,
  verify: {
    title: 'Revisa tu correo',
    lead: (email: string) => `We sent an 8-digit code to ${email}. Enter it to confirm your address.`,
    leadNoEmail: 'Enter your e-mail and the 8-digit code we sent you.',
    submit: 'Confirmar correo',
    done: 'Your e-mail is confirmed.',
  },
  resend: {
    send: 'Enviarme un código',
    again: 'Enviar un código nuevo',
    wait: (seconds: number) => `New code in ${String(seconds)} s`,
    sent: 'Code sent. It works for 10 minutes.',
  },
  forgot: {
    title: 'Restablece tu contraseña',
    lead: 'Escribe tu correo y te enviaremos un código de 8 dígitos.',
    sendCode: 'Enviar código',
    codeLead: (email: string) =>
      `If ${email} has an account, a code is on its way. Enter it with a new password.`,
    submit: 'Guardar nueva contraseña',
    done: 'Tu contraseña ha cambiado. Entra con la nueva.',
    back: 'Volver a entrar',
  },
  account: {
    title: 'Tu cuenta',
    signedInWith: (methods: string) => `Signed in with ${methods}`,
    profile: 'Perfil',
    save: 'Guardar',
    saved: 'Guardado.',
    verified: 'Confirmed',
    unverified: 'Not confirmed',
    confirmEmail: 'Confirm your e-mail',
    password: 'Contraseña',
    changePassword: 'Cambiar contraseña',
    passwordChanged: 'Password changed. Your other devices were signed out.',
    devices: 'Devices',
    unknownDevice: 'Unknown device',
    signOut: 'Salir',
    adminAccess: 'Admin access',
    adminLead: (email: string) => `Confirm ${email} to open the admin pages.`,
    danger: 'Delete account',
    dangerLead: 'This deletes your account and signs you out. It cannot be undone.',
    deleteConfirm: 'Delete my account',
    deleteFailed: 'Your account could not be deleted. Try again, or contact us.',
  },
  email: {
    verifySubject: 'Tu código de confirmación',
    resetSubject: 'Tu código para cambiar la contraseña',
    body: (code: string) =>
      `<p>Tu código es:</p><p style="font-size:28px;font-weight:600;letter-spacing:6px;font-family:monospace">${code}</p><p>Vale durante 10 minutos. Si no lo has pedido, ignora este correo.</p>`,
  },
};
