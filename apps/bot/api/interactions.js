// Discord interactions endpoint for the sahir.fyi site bot.
// Discord calls this URL for every slash command, button press and form submission.
import {
  verifyDiscordRequest, json, editOriginal, truncate,
  InteractionType, ResponseType, EPHEMERAL,
} from '../lib/discord.js';
import * as github from '../lib/github.js';
import { runInBackground } from '../lib/background.js';

const HELP = [
  '**How to use the site bot**',
  '`/site edit request:` describe the change in plain words. Attach a photo with the `image` option if the change needs one.',
  'When the change is ready you get a summary, then a preview link. Use **Tweak** to adjust it, **Approve to dev** to accept it, or **Discard**.',
  '`/site status` shows what is waiting and whether dev is ahead of the live site.',
  '`/site golive` releases everything approved on dev to the live site, once the checks are green.',
].join('\n');

export function GET() {
  return new Response('sahir.fyi site bot is running.', { status: 200 });
}

export async function POST(request) {
  const rawBody = await request.text();
  const valid = verifyDiscordRequest(
    rawBody,
    request.headers.get('x-signature-ed25519'),
    request.headers.get('x-signature-timestamp'),
    process.env.DISCORD_PUBLIC_KEY,
  );
  if (!valid) return new Response('invalid request signature', { status: 401 });

  const interaction = JSON.parse(rawBody);
  if (interaction.type === InteractionType.PING) return json({ type: ResponseType.PONG });

  const userId = interaction.member?.user?.id ?? interaction.user?.id;
  if (!isOwner(userId)) {
    return message('This bot only takes instructions from the site owner.', { ephemeral: true });
  }

  try {
    switch (interaction.type) {
      case InteractionType.COMMAND: return handleCommand(interaction, userId);
      case InteractionType.COMPONENT: return handleButton(interaction);
      case InteractionType.MODAL_SUBMIT: return handleModal(interaction, userId);
      default: return message('I do not understand that kind of interaction.', { ephemeral: true });
    }
  } catch (err) {
    console.error(err);
    return message(`Something went wrong: ${truncate(err.message, 1500)}`, { ephemeral: true });
  }
}

function isOwner(userId) {
  const allowed = (process.env.ALLOWED_USER_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return Boolean(userId) && allowed.includes(userId);
}

function message(content, { ephemeral = false, components } = {}) {
  return json({
    type: ResponseType.MESSAGE,
    data: { content, allowed_mentions: { parse: [] }, ...(ephemeral ? { flags: EPHEMERAL } : {}), ...(components ? { components } : {}) },
  });
}

/** Reply "thinking…" straight away, do the slow work, then edit the reply. */
function deferred(interaction, work, { ephemeral = false, updateMessage = false } = {}) {
  runInBackground(
    work()
      .then((msg) => editOriginal(interaction, typeof msg === 'string' ? { content: msg } : msg))
      .catch((err) => {
        console.error(err);
        return editOriginal(interaction, { content: `Something went wrong: ${truncate(err.message, 1500)}` });
      }),
  );
  return json({
    type: updateMessage ? ResponseType.DEFERRED_UPDATE : ResponseType.DEFERRED_MESSAGE,
    data: ephemeral ? { flags: EPHEMERAL } : {},
  });
}

function newRequestId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function handleCommand(interaction, userId) {
  if (interaction.data.name !== 'site') return message('Unknown command.', { ephemeral: true });
  const sub = interaction.data.options?.[0];
  const opts = Object.fromEntries((sub?.options || []).map((o) => [o.name, o.value]));

  switch (sub?.name) {
    case 'help':
      return message(HELP, { ephemeral: true });

    case 'status':
      return deferred(interaction, () => github.status(), { ephemeral: true });

    case 'golive':
      return deferred(interaction, async () => {
        const r = await github.goLive();
        return r.url ? `${r.message}\n<${r.url}>` : r.message;
      });

    case 'edit': {
      const request = String(opts.request || '').trim();
      if (!request) return message('Tell me what to change, for example: `/site edit request: add my new paper to the portfolio page`.', { ephemeral: true });
      const attachment = opts.image ? interaction.data.resolved?.attachments?.[opts.image] : null;
      if (attachment && !String(attachment.content_type || '').startsWith('image/')) {
        return message('The attachment has to be an image (PNG, JPG, WebP or GIF).', { ephemeral: true });
      }
      const id = newRequestId();
      const branch = `bot/${id}`;
      return deferred(interaction, async () => {
        await github.dispatchEdit({
          mode: 'new',
          request,
          branch,
          requested_by: userId,
          image_url: attachment?.url || '',
          image_name: attachment?.filename || '',
        });
        return [
          `**New change requested**${attachment ? ' (with an image)' : ''}`,
          `> ${truncate(request, 1500).replace(/\n/g, '\n> ')}`,
          '',
          'Working on it. I will post the result here, usually within 2 to 5 minutes.',
        ].join('\n');
      });
    }

    default:
      return message(HELP, { ephemeral: true });
  }
}

function parseCustomId(customId) {
  const [action, pr, ...rest] = String(customId).split(':');
  const branch = rest.join(':');
  if (!/^\d+$/.test(pr || '') || !/^bot\/[a-z0-9-]{1,40}$/.test(branch)) return null;
  return { action, pr: Number(pr), branch };
}

function handleButton(interaction) {
  const parsed = parseCustomId(interaction.data.custom_id);
  if (!parsed) return message('That button is out of date.', { ephemeral: true });
  const { action, pr, branch } = parsed;
  const original = interaction.message?.content || '';

  if (action === 'tweak') {
    return json({
      type: ResponseType.MODAL,
      data: {
        custom_id: `tweakmodal:${pr}:${branch}`,
        title: `Tweak change #${pr}`,
        components: [{
          type: 1,
          components: [{
            type: 4, custom_id: 'request', style: 2, label: 'What should change?',
            placeholder: 'For example: make the heading shorter and move the photo to the right',
            required: true, max_length: 1500,
          }],
        }],
      },
    });
  }

  if (action === 'approve' || action === 'discard') {
    return deferred(interaction, async () => {
      const r = action === 'approve' ? await github.approve(pr) : await github.discard(pr, branch);
      if (!r.ok) {
        // Keep the buttons so it can be tried again.
        return { content: `${original}\n\n${r.message}`.slice(0, 1990) };
      }
      const label = action === 'approve' ? 'Approved' : 'Discarded';
      return { content: `${original}\n\n**${label}.** ${r.message}`.slice(0, 1990), components: [] };
    }, { updateMessage: true });
  }

  return message('Unknown button.', { ephemeral: true });
}

function handleModal(interaction, userId) {
  const parsed = parseCustomId(String(interaction.data.custom_id).replace(/^tweakmodal:/, 'tweak:'));
  if (!parsed) return message('That form is out of date.', { ephemeral: true });
  const value = interaction.data.components?.[0]?.components?.[0]?.value?.trim();
  if (!value) return message('The tweak was empty, so nothing was sent.', { ephemeral: true });
  return deferred(interaction, async () => {
    await github.dispatchEdit({
      mode: 'tweak',
      request: value,
      branch: parsed.branch,
      pr: String(parsed.pr),
      requested_by: userId,
      image_url: '',
      image_name: '',
    });
    return [
      `**Tweak for #${parsed.pr}**`,
      `> ${truncate(value, 1500).replace(/\n/g, '\n> ')}`,
      '',
      'Working on it. The updated change and preview will be posted here.',
    ].join('\n');
  });
}
