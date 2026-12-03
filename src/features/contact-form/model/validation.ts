/** Contact form validation shared by the browser enhancement and unit tests. */
export const INQUIRY_TYPES = [
  { value: 'general', label: 'Consulta general' },
  { value: 'colaboracion', label: 'Colaboración o prensa' },
  { value: 'tienda', label: 'Tienda y pedidos' },
  { value: 'cosplay', label: 'Cosplay y fotografía' },
  { value: 'otro', label: 'Otro' },
] as const;

export type ContactFields = {
  name: string;
  email: string;
  inquiry: string;
  message: string;
  consent: boolean;
};
export type FieldName = keyof ContactFields;
export type ContactErrors = Partial<Record<FieldName, string>>;

export const LIMITS = { name: 80, message: 4000, messageMin: 10 } as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();
  if (!name) errors.name = 'Escribe tu nombre.';
  else if (name.length > LIMITS.name) errors.name = `Usa como máximo ${LIMITS.name} caracteres.`;
  if (!email) errors.email = 'Escribe tu correo electrónico.';
  else if (!EMAIL.test(email))
    errors.email = 'Revisa el formato del correo, por ejemplo: nombre@correo.com.';
  if (!INQUIRY_TYPES.some((t) => t.value === fields.inquiry)) errors.inquiry = 'Elige un motivo.';
  if (message.length < LIMITS.messageMin)
    errors.message = `Cuéntame un poco más (mínimo ${LIMITS.messageMin} caracteres).`;
  else if (message.length > LIMITS.message)
    errors.message = `Usa como máximo ${LIMITS.message} caracteres.`;
  if (!fields.consent) errors.consent = 'Necesitamos tu consentimiento para responderte.';
  return errors;
}
