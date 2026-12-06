/**
 * Integración con Resend Email API para pruebas de correos electrónicos
 * Documentación: https://resend.com/docs/api-reference/emails/send-email
 */

const RESEND_API_KEY = import.meta.env.VITE_RESEND_API_KEY as string | undefined
const RESEND_FROM_EMAIL =
  (import.meta.env.VITE_RESEND_FROM_EMAIL as string | undefined) || 'Nexus Games <onboarding@resend.dev>'

export const isResendConfigured = Boolean(
  RESEND_API_KEY &&
    RESEND_API_KEY.startsWith('re_') &&
    !RESEND_API_KEY.includes('coloca_tu_api_key') &&
    !RESEND_API_KEY.includes('tu_api_key')
)

interface SendEmailOptions {
  to: string | string[]
  subject: string
  html: string
}

/**
 * Envía un correo electrónico a través de la API de Resend (usando el proxy local de Vite para evitar CORS).
 */
export async function sendResendEmail({
  to,
  subject,
  html
}: SendEmailOptions): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!isResendConfigured || !RESEND_API_KEY) {
    return {
      success: false,
      error: 'La API Key de Resend no está configurada en .env.local (VITE_RESEND_API_KEY)'
    }
  }

  try {
    const response = await fetch('/api/resend/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL.includes('<')
          ? RESEND_FROM_EMAIL
          : `Nexus Games <${RESEND_FROM_EMAIL}>`,
        to: Array.isArray(to) ? to : [to],
        subject,
        html
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data?.message || `Error HTTP ${response.status} al enviar correo con Resend`
      }
    }

    return {
      success: true,
      id: data?.id
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Error de red al conectar con Resend API'
    }
  }
}

/**
 * Envía el código de Verificación en Dos Pasos (2FA) al correo del usuario.
 */
export async function sendTwoFactorCodeEmail(toEmail: string, code: string) {
  const formattedCode = `${code.slice(0, 3)} - ${code.slice(3)}`
  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; background: #0b0f1d; color: #e2e8f0; padding: 32px; border-radius: 18px; border: 1px solid #38bdf8;">
      <h2 style="color: #ffffff; margin-top: 0; text-align: center;">Nexus Games • Seguridad</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">
        Hola, hemos recibido una solicitud de inicio de sesión con tu cuenta. Para completar la <strong>Verificación en Dos Pasos</strong>, ingresa el siguiente código de seguridad de 6 dígitos:
      </p>
      <div style="background: #141b33; border: 1px dashed #38bdf8; border-radius: 12px; padding: 18px; text-align: center; margin: 24px 0;">
        <span style="font-family: monospace; font-size: 28px; font-weight: 800; letter-spacing: 4px; color: #38bdf8;">
          ${formattedCode}
        </span>
      </div>
      <p style="font-size: 12.5px; color: #94a3b8; text-align: center;">
        Este código expirará en 60 segundos. Si no intentaste iniciar sesión, puedes ignorar este mensaje.
      </p>
    </div>
  `

  return sendResendEmail({
    to: toEmail,
    subject: `Tu código de verificación es ${code} • Nexus Games`,
    html
  })
}

/**
 * Envía correo de confirmación de suscripción al Club Galáctico.
 */
export async function sendWelcomeNewsletterEmail(toEmail: string) {
  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; background: #0b0f1d; color: #e2e8f0; padding: 32px; border-radius: 18px; border: 1px solid #8ae6ff;">
      <h2 style="color: #ffffff; margin-top: 0;">¡Bienvenido al Club Galáctico de Nexus Games!</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #cbd5e1;">
        Tu correo <strong>${toEmail}</strong> ha quedado registrado exitosamente. A partir de ahora recibirás acceso anticipado a ofertas relámpago, betas cerradas y lanzamientos exclusivos.
      </p>
    </div>
  `

  return sendResendEmail({
    to: toEmail,
    subject: '¡Bienvenido al Club Galáctico de Nexus Games!',
    html
  })
}
