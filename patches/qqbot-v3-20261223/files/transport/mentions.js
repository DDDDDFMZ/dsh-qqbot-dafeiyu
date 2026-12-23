/**
 * Normalize QQ group @ mention tokens into readable labels for the model.
 *
 * QQ full-message (GROUP_MESSAGE_CREATE) content uses tokens such as
 * `<@7A3B...>` (member_openid, no exclamation mark), plus `<@all>`.
 * AT-only (GROUP_AT_MESSAGE_CREATE) content has the bot prefix already removed.
 * The actual targets/names are in `message.mentions` (GroupMentionsUser).
 */
const MENTION_TOKEN_RE = /<@!?([^<>\s]+)>/g;

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}


export function mentionName(mention) {
  const name = firstString(mention?.member_nickname, mention?.username, mention?.member_openid, mention?.id)
    .replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
  return name || "未知成员";
}

export function mentionShortId(mention) {
  const id = firstString(mention?.member_openid, mention?.id);
  return id ? id.slice(0, 8) : "";
}

export function mentionLabel(mention) {
  const name = mentionName(mention);
  const shortId = mentionShortId(mention);
  return shortId ? `@${name}（${shortId}）` : `@${name}`;
}

export function normalizeGroupMentions(content, mentions, options = {}) {
  const original = typeof content === "string" ? content : "";
  const list = Array.isArray(mentions) ? mentions.filter((m) => m && typeof m === "object") : [];
  const appId = options.appId === undefined ? "" : String(options.appId);
  const botIds = new Set();
  if (appId) botIds.add(appId);
  const labelByToken = new Map();
  for (const mention of list) {
    if (mention.is_you === true) {
      for (const id of [mention.member_openid, mention.id]) if (id) botIds.add(String(id));
      continue;
    }
    if (mention.scope === "all") continue;
    const ids = [mention.member_openid, mention.id].filter(Boolean).map(String);
    if (ids.length === 0) continue;
    const label = mentionLabel(mention);
    for (const id of ids) {
      labelByToken.set(id, label);
      labelByToken.set(id.toLowerCase(), label);
    }
  }
  const resolvedTokens = new Set();
  let mentionedAll = false;
  let replaced = original.replace(MENTION_TOKEN_RE, (full, rawToken) => {
    const token = String(rawToken);
    if (token.toLowerCase() === "all") {
      mentionedAll = true;
      return "@全体成员";
    }
    if (botIds.has(token) || botIds.has(token.toLowerCase())) {
      return "";
    }
    const label = labelByToken.get(token) ?? labelByToken.get(token.toLowerCase());
    if (label) {
      resolvedTokens.add(token);
      resolvedTokens.add(token.toLowerCase());
      return label;
    }
    // Keep unknown markers intact instead of inventing a person.
    return full;
  });

  if (replaced !== original) {
    replaced = replaced.replace(/[ \t]{2,}/g, " ").trim();
  }

  // Some AT-only payloads omit both inline tokens and mentions for other users.
  // If a mention object exists without an inline token, still tell the model who was @ed.
  const missing = [];
  const seen = new Set();
  for (const mention of list) {
    if (mention.is_you === true || mention.scope === "all") continue;
    const ids = [mention.member_openid, mention.id].filter(Boolean).map(String);
    if (ids.some((id) => resolvedTokens.has(id) || resolvedTokens.has(id.toLowerCase()))) continue;
    const label = mentionLabel(mention);
    if (!seen.has(label)) { seen.add(label); missing.push(label); }
  }
  if (missing.length > 0) {
    replaced = `${replaced}${replaced ? "\n" : ""}[这条消息@了：${missing.join("、")}]`;
  }
  return { text: replaced, mentionedAll, botMentioned: list.some((m) => m?.is_you === true), count: list.length };
}
