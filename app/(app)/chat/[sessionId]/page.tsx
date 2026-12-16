import { Suspense } from "react";
import { requireAgentAccess } from "@/lib/agent-access";
import { Chat } from "../_components/chat";
import Loading from "../loading";

// The URL is read inside Suspense so navigation can show the shell instantly.
export default function ChatSessionPage({ params }: PageProps<"/chat/[sessionId]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ChatSession params={params} />
    </Suspense>
  );
}

async function ChatSession({ params }: Pick<PageProps<"/chat/[sessionId]">, "params">) {
  const { sessionId } = await params;
  await requireAgentAccess(`/chat/${encodeURIComponent(sessionId)}`);
  // Keyed on the session so switching conversations gets a fresh hook.
  return <Chat key={sessionId} sessionId={sessionId} />;
}
