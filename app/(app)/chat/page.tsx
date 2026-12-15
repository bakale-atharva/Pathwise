import { requireAgentAccess } from "@/lib/agent-access";
import { Chat } from "./_components/chat";

export default async function NewChatPage() {
  await requireAgentAccess();

  return <Chat />;
}
