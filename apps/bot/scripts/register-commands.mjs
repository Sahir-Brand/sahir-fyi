// Registers the /site command in your Discord server. Run once from the laptop:
//   cd apps/bot
//   node scripts/register-commands.mjs
// It asks for the values it needs; nothing is saved to disk.
import { createInterface } from 'node:readline/promises';
import { stdin, stdout, env } from 'node:process';

const rl = createInterface({ input: stdin, output: stdout });
const ask = async (name, hint) => env[name] || (await rl.question(`${hint}: `)).trim();

const appId = await ask('DISCORD_APP_ID', 'Discord Application ID');
const guildId = await ask('DISCORD_GUILD_ID', 'Discord Server ID');
const token = await ask('DISCORD_BOT_TOKEN', 'Discord Bot Token (paste, then Enter)');
rl.close();

const commands = [
  {
    name: 'site',
    description: 'Edit and publish sahir.fyi',
    options: [
      {
        type: 1, name: 'edit', description: 'Describe a change to the website',
        options: [
          { type: 3, name: 'request', description: 'What should change, in plain words', required: true, max_length: 1500 },
          { type: 11, name: 'image', description: 'Optional photo or image to use', required: false },
        ],
      },
      { type: 1, name: 'status', description: 'What is waiting for review, and is dev ahead of the live site?' },
      { type: 1, name: 'golive', description: 'Release everything approved on dev to the live site' },
      { type: 1, name: 'help', description: 'How to use the site bot' },
    ],
  },
];

const res = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, {
  method: 'PUT',
  headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(commands),
});
const text = await res.text();
if (!res.ok) {
  console.error(`Failed (${res.status}): ${text}`);
  process.exit(1);
}
console.log('Done. /site is now available in your server (it can take a few seconds to appear).');
