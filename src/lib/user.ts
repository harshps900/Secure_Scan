import { prisma } from "./db";

export async function getOrCreateDefaultUser() {
  if (typeof window !== "undefined") return null;

  try {
    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: "founder@securescan.ai",
          name: "Harsh (Founder)"
        }
      });
      console.log("[UserHelper] Created default developer user in database.");
    }
    return user;
  } catch (err) {
    console.error("[UserHelper] Error getting or creating default user:", err);
    return null;
  }
}
