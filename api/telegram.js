// Telegram webhook, deployed by Vercel at /api/telegram.
// It answers in the HTTP response itself, so no bot token is stored here or in Vercel.

const SITE_URL = 'https://kachalka-seven.vercel.app/';
// Telegram forbids web_app buttons in groups; this link opens the bot's Main Mini App instead
const GROUP_APP_URL = 'https://t.me/kachalka_ai?startapp';

const TEXT = '🏋️ Качалка: дневник тренировок Пети и Ромы. Откройте, чтобы записать тренировку или посмотреть статистику.';

export function buildReply(update) {
  const member = update?.my_chat_member;
  const wasOut = ['left', 'kicked'].includes(member?.old_chat_member?.status);
  const isIn = ['member', 'administrator'].includes(member?.new_chat_member?.status);
  const addedTo = wasOut && isIn && member.chat.type !== 'private' ? member.chat : null;

  const message = update?.message;
  const isCommand = /^\/(start|open)(@kachalka_ai)?(\s|$)/i.test(message?.text ?? '');

  const chat = addedTo ?? (isCommand ? message.chat : null);
  if (!chat || chat.type === 'channel') return null;

  const button =
    chat.type === 'private'
      ? { text: 'Открыть Качалку', web_app: { url: SITE_URL } }
      : { text: 'Открыть Качалку', url: GROUP_APP_URL };

  return {
    method: 'sendMessage',
    chat_id: chat.id,
    ...(message?.message_thread_id && message.is_topic_message ? { message_thread_id: message.message_thread_id } : {}),
    text: TEXT,
    reply_markup: { inline_keyboard: [[button]] },
  };
}

export default function handler(req, res) {
  const reply = req.method === 'POST' ? buildReply(req.body) : null;
  if (reply) res.status(200).json(reply);
  else res.status(200).end();
}
