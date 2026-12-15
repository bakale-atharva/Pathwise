import { auth } from "@clerk/nextjs/server";
import { Chat } from "./_components/chat";

export default async function NewChatPage() {
  await auth.protect();

  return <Chat />;
}
