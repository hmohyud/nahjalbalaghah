// The contact form's messages reach info@nahjalbalaghah.org through Web3Forms (web3forms.com), a free
// service that emails each one, laid out field by field, to the address its access key was made for;
// replying to that email answers the reader. The key isn't a secret: Web3Forms means it to sit in a
// page's code, and it can only ever send to that one address. It works from every address the site is
// served at. To make it, ask web3forms.com for a key for info@nahjalbalaghah.org and paste in the key
// that arrives in that inbox. Without one, the form offers to send the message from the reader's own
// mail app instead.

export const CONTACT_EMAIL = 'info@nahjalbalaghah.org';

const WEB3FORMS_ACCESS_KEY = '';

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

/** Sends a message from the contact form, or throws if it wasn't sent */
export async function sendContactMessage({ name, email, message }: ContactMessage): Promise<void> {
  if (!WEB3FORMS_ACCESS_KEY) throw new Error('The contact form has no Web3Forms access key yet');
  const response = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: `A message from ${name}, sent through the Nahj al-Balaghah website`,
      from_name: 'Nahj al-Balaghah website',
      name,
      email,
      message,
    }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true) {
    throw new Error(result?.message ?? result?.body?.message ?? `Web3Forms answered ${response.status}`);
  }
}

// Windows cuts a longer link short without a word, and some mail apps take no more. In Arabic, where each
// letter takes six characters of a link, a message reaches it at about 400 letters.
const LONGEST_MAILTO = 2000;

/**
 * A mailto: link that opens the reader's mail app with their message already written out, or with only
 * its subject when the message is too long for a link to carry whole
 */
export function contactMailto({ name, message }: ContactMessage): { href: string; carriesMessage: boolean } {
  const subject = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`A message from ${name}`)}`;
  const whole = `${subject}&body=${encodeURIComponent(message.replace(/\r?\n/g, '\r\n'))}`;
  return whole.length <= LONGEST_MAILTO ? { href: whole, carriesMessage: true } : { href: subject, carriesMessage: false };
}
