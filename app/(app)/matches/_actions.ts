"use server";

import { auth } from "@clerk/nextjs/server";
import { fetchAction } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { api } from "@/convex/_generated/api";

export type RefreshState = { status: "idle" | "done" | "limited" | "error"; message?: string };

/** Re-embeds the profile and rescores every open job, then reloads the list. */
export async function refreshMatches(): Promise<RefreshState> {
  const { getToken } = await auth.protect();
  try {
    const { matched, semantic } = await fetchAction(
      api.matches.refreshMine,
      {},
      { token: (await getToken()) ?? undefined },
    );
    revalidatePath("/matches");
    if (!semantic) {
      return {
        status: "limited",
        message: `Rescored ${matched} roles on hard fit only. Meaning scores use a free service that's hit its daily limit; they'll update after it resets.`,
      };
    }
    return { status: "done", message: `Rescored ${matched} open roles.` };
  } catch (error) {
    const message =
      error instanceof ConvexError && typeof error.data === "string"
        ? error.data
        : "Couldn't refresh matches. Try again in a moment.";
    return { status: "error", message };
  }
}
