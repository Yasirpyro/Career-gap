import { SiteShell } from "@/components/site-shell";
import { SkillProfile } from "@/components/skill-profile";
export default function ProfilePage() {
  return (
    <SiteShell active="profile">
      <SkillProfile />
    </SiteShell>
  );
}
