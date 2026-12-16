"use server";

import { auth } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { revalidatePath } from "next/cache";
import { api } from "@/convex/_generated/api";
import { profileEditForm, profileFormInput } from "@/lib/profile-schema";

export type SaveProfileState = { status: "idle" | "saved" | "error"; message?: string };

/** Saves the /profile form to the signed-in user's Convex profile. */
export async function saveProfile(_prev: SaveProfileState, form: FormData): Promise<SaveProfileState> {
  const { userId, getToken } = await auth();
  if (!userId) return { status: "error", message: "Your session ended. Sign in again." };

  const parsed = profileEditForm.safeParse(profileFormInput(form));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  try {
    await fetchMutation(
      api.users.updateMyProfile,
      { ...parsed.data, openToWork: form.get("openToWork") === "on" },
      { token: (await getToken()) ?? undefined },
    );
  } catch (error) {
    const message =
      error instanceof ConvexError && typeof error.data === "string"
        ? error.data
        : "We couldn't save your profile. Try again in a moment.";
    return { status: "error", message };
  }

  revalidatePath("/profile");
  return { status: "saved", message: "Profile saved." };
}
