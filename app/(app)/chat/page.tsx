import { Suspense } from "react";
import { requireAgentAccess } from "@/lib/agent-access";
import { Chat } from "./_components/chat";
import Loading from "./loading";

// The URL is read inside Suspense so navigation can show the shell instantly.
export default function NewChatPage({ searchParams }: PageProps<"/chat">) {
  return (
    <Suspense fallback={<Loading />}>
      <NewChat searchParams={searchParams} />
    </Suspense>
  );
}

/** `?ask=...` pre-fills the message box (it is not sent until the user sends it). */
async function NewChat({ searchParams }: Pick<PageProps<"/chat">, "searchParams">) {
  await requireAgentAccess("/chat");
  const { ask } = await searchParams;
  return <Chat initialMessage={typeof ask === "string" ? ask.slice(0, 500) : undefined} />;
}
