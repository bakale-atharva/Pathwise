export {};

export type PathwiseRole = "candidate" | "employer";

declare global {
  /** Shape of the `metadata` session claim (the user's public metadata). */
  interface CustomJwtSessionClaims {
    metadata?: {
      onboardingComplete?: boolean;
      role?: PathwiseRole;
    };
  }

  interface UserPublicMetadata {
    onboardingComplete?: boolean;
    role?: PathwiseRole;
  }
}
