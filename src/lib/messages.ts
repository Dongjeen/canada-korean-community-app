// 쪽지 (웹 web/lib/messages.ts와 같은 문장·칼럼). 쓰기는 DB 함수(RPC)로만: start_conversation, send_message,
// mark_conversation_read, leave_conversation, unread_conversation_count (웹 저장소 supabase/migrations/20261210090000_messages.sql)

export const MESSAGE_ERRORS: Record<string, string> = {
  MS001: "차단 관계인 사용자와는 쪽지를 주고받을 수 없어요.",
  MS002: "너무 자주 보내고 있어요. 잠시 뒤에 다시 보내 주세요.",
  MS003: "내 글에는 쪽지를 보낼 수 없어요.",
  MS004: "대화를 찾을 수 없어요.",
  MS005: "상대가 대화방을 나가서 더 보낼 수 없어요.",
  "23514": "쪽지는 1~1000자로 써 주세요.",
};

export function messageErrorText(code: string | undefined, message = "") {
  return (code && MESSAGE_ERRORS[code]) || `보내지 못했어요. ${message}`.trim();
}

export const SAFETY_NOTICE =
  "외부 메신저로 옮기자고 하거나 돈을 먼저 보내 달라고 하면 사기일 수 있어요. 직접 만나서 확인하고 거래하세요.";

export type ConversationRow = {
  id: number;
  post_id: number | null;
  post_title: string;
  starter_id: string;
  owner_id: string;
  last_message_at: string;
  last_sender_id: string | null;
  last_body: string;
  starter_read_at: string | null;
  owner_read_at: string | null;
  starter_left_at: string | null;
  owner_left_at: string | null;
  starter: { nickname: string } | null;
  owner: { nickname: string } | null;
};

// profiles와 두 번 연결돼 있어 외래키를 지정 (안 하면 PGRST201)
export const CONVERSATION_SELECT =
  "id, post_id, post_title, starter_id, owner_id, last_message_at, last_sender_id, last_body, starter_read_at, owner_read_at, starter_left_at, owner_left_at, starter:profiles!conversations_starter_id_fkey(nickname), owner:profiles!conversations_owner_id_fkey(nickname)";

export type MessageRow = { id: number; sender_id: string; body: string; is_hidden: boolean; created_at: string };

// 나간 대화와 아직 아무도 안 보낸 빈 대화는 목록에서 뺌
export function visibleFor(me: string, c: ConversationRow) {
  const left = c.starter_id === me ? c.starter_left_at : c.owner_left_at;
  return !left && c.last_sender_id !== null;
}

export function isUnread(me: string, c: ConversationRow) {
  const readAt = c.starter_id === me ? c.starter_read_at : c.owner_read_at;
  return c.last_sender_id !== me && (!readAt || c.last_message_at > readAt);
}

// 읽음 기록이 DB에 저장되면 헤더 숫자에 알려 다시 세게 함 (화면끼리 주고받는 작은 알림)
const readListeners = new Set<() => void>();
export function onMessagesRead(fn: () => void) {
  readListeners.add(fn);
  return () => {
    readListeners.delete(fn);
  };
}
export function emitMessagesRead() {
  readListeners.forEach((fn) => fn());
}

// 상대가 대화방을 마지막으로 연 시각보다 먼저 보낸 내 쪽지는 읽은 것
export function isReadByOther(me: string, c: ConversationRow, m: MessageRow) {
  const otherReadAt = c.starter_id === me ? c.owner_read_at : c.starter_read_at;
  return !!otherReadAt && new Date(m.created_at).getTime() <= new Date(otherReadAt).getTime();
}
