import { SiteShell } from "@/components/site-shell";
import { SkillProfile } from "@/components/skill-profile";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your skill evidence profile",
  robots: { index: false, follow: true },
};

export default function ProfilePage() {
  return (
    <SiteShell active="profile">
      <SkillProfile />
    </SiteShell>
  );
}
