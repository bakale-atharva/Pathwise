import { eveChannel } from "eve/channels/eve";
import { localDev, vercelOidc } from "eve/channels/auth";
import { clerkSession } from "../lib/clerk-auth";

export default eveChannel({
  auth: [
    // Users signed in to Pathwise with Clerk (the /chat page).
    clerkSession(),
    // Lets the eve TUI and your Vercel deployments reach the deployed agent.
    vercelOidc(),
    // Open on localhost for `eve dev` and the REPL; ignored in production.
    localDev(),
  ],
});
