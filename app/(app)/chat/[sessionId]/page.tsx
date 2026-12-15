import { requireAgentAccess } from "@/lib/agent-access";
import { Chat } from "../_components/chat";

export default async function ChatSessionPage({ params }: PageProps<"/chat/[sessionId]">) {
  await requireAgentAccess();

  const { sessionId } = await params;
  // Keyed on the session so switching conversations gets a fresh hook.
  return <Chat key={sessionId} sessionId={sessionId} />;
}
