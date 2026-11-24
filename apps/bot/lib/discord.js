// Discord helpers: request verification, response shapes, follow-up edits.
import { createPublicKey, verify } from 'node:crypto';

// DER prefix that turns a raw 32 byte Ed25519 public key into SPKI form.
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

export const InteractionType = { PING: 1, COMMAND: 2, COMPONENT: 3, AUTOCOMPLETE: 4, MODAL_SUBMIT: 5 };
export const ResponseType = {
  PONG: 1,
  MESSAGE: 4,
  DEFERRED_MESSAGE: 5,
  DEFERRED_UPDATE: 6,
  UPDATE_MESSAGE: 7,
  MODAL: 9,
};
export const EPHEMERAL = 64;

const DISCORD_API = 'https://discord.com/api/v10';

/** Verify the Ed25519 signature Discord puts on every interaction request. */
export function verifyDiscordRequest(rawBody, signatureHex, timestamp, publicKeyHex) {
  if (!rawBody || !signatureHex || !timestamp || !publicKeyHex) return false;
  try {
    const key = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKeyHex, 'hex')]),
      format: 'der',
      type: 'spki',
    });
    return verify(null, Buffer.from(timestamp + rawBody), key, Buffer.from(signatureHex, 'hex'));
  } catch {
    return false;
  }
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Edit the original response (or the message a button sits on) after a deferred reply. */
export async function editOriginal(interaction, message) {
  const url = `${DISCORD_API}/webhooks/${interaction.application_id}/${interaction.token}/messages/@original`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ allowed_mentions: { parse: [] }, ...message }),
  });
  if (!res.ok) {
    console.error('Discord edit failed', res.status, await res.text());
  }
}

export function truncate(text, max) {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}
