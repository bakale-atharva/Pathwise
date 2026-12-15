import { currentUser } from "@clerk/nextjs/server";

/**
 * The name to sign a letter with. The profile's name can be a placeholder
 * when the Clerk token carried no name, so prefer the Clerk account's.
 */
export async function signerName(profileName: string) {
  const user = await currentUser().catch(() => null);
  return user?.fullName?.trim() || profileName;
}
