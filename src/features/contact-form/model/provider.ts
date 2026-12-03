/**
 * ContactFormProvider port. A provider describes how the static <form>
 * submits without JavaScript and how the browser enhancement interprets the
 * response. Adding a provider = one adapter here + one env value.
 */
export type ContactProviderId = 'none' | 'formspree' | 'netlify';

export type ContactProviderConfig = {
  provider: ContactProviderId;
  formspreeFormId?: string | undefined;
};

export type SubmitOutcome =
  | { status: 'success' }
  | { status: 'invalid'; message: string }
  | { status: 'quota' }
  | { status: 'error'; message: string };

export interface ContactFormProvider {
  readonly id: ContactProviderId;
  readonly configured: boolean;
  /** Public name of the data processor, shown next to the consent checkbox. */
  readonly processor?: string;
  /** Attributes for the <form> element (no-JS submission path). */
  readonly formAttributes: Record<string, string>;
  readonly hiddenFields: Record<string, string>;
  readonly honeypotName: string;
  /** How the browser enhancement encodes the body. */
  readonly encoding: 'form-data' | 'urlencoded';
}

const FORMSPREE_ID = /^[A-Za-z0-9]{6,12}$/;

export function resolveContactProvider(config: ContactProviderConfig): ContactFormProvider {
  if (
    config.provider === 'formspree' &&
    config.formspreeFormId &&
    FORMSPREE_ID.test(config.formspreeFormId)
  ) {
    return {
      id: 'formspree',
      configured: true,
      processor: 'Formspree',
      formAttributes: {
        action: `https://formspree.io/f/${config.formspreeFormId}`,
        method: 'post',
      },
      hiddenFields: { _subject: 'Nuevo mensaje desde misarigami.com' },
      honeypotName: '_gotcha',
      encoding: 'form-data',
    };
  }
  if (config.provider === 'netlify') {
    return {
      id: 'netlify',
      configured: true,
      processor: 'Netlify',
      formAttributes: {
        action: '/contacto/gracias/',
        method: 'post',
        'data-netlify': 'true',
        'netlify-honeypot': 'bot-field',
        name: 'contacto',
      },
      hiddenFields: { 'form-name': 'contacto' },
      honeypotName: 'bot-field',
      encoding: 'urlencoded',
    };
  }
  return {
    id: 'none',
    configured: false,
    formAttributes: {},
    hiddenFields: {},
    honeypotName: 'website',
    encoding: 'form-data',
  };
}

/** Maps a provider HTTP response to a user-facing outcome; pure and unit-tested. */
export function interpretResponse(
  provider: ContactProviderId,
  status: number,
  body: unknown,
): SubmitOutcome {
  if (status >= 200 && status < 300) return { status: 'success' };
  if (status === 429) return { status: 'quota' };
  if (provider === 'formspree' && status === 422) {
    const errors = (body as { errors?: { message?: string }[] } | null)?.errors;
    const message =
      errors
        ?.map((e) => e.message)
        .filter(Boolean)
        .join(' ') || 'Revisa los datos del formulario.';
    return { status: 'invalid', message };
  }
  return {
    status: 'error',
    message: `El servicio de formularios respondió con un error (${status}).`,
  };
}
