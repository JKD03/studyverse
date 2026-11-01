import Link from "next/link";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-16 prose-sv">
      <p><Link href="/">← Studyverse</Link></p>
      <h1 className="font-display text-4xl font-semibold text-ink">Privacy notice</h1>
      <p>Studyverse is a private study space for two people. This notice explains what it stores and why.</p>
      <h2>What we store</h2>
      <ul>
        <li><strong>Account</strong>: your Google or Apple account identifier and email address, held by Supabase Auth. We never see your password.</li>
        <li><strong>Profile</strong>: display name, chosen character, cosmetics, preferred language, time zone and preferences.</li>
        <li><strong>Study activity</strong>: topic progress, problem attempts and notes, assessment results, revision schedule, focus sessions, mock interviews, XP and achievements.</li>
      </ul>
      <h2>Who can see it</h2>
      <ul>
        <li>Your study partner (the one other member of your private group) can see your profile and study activity, and notes you mark as shared. They cannot see your email or private notes.</li>
        <li>You can hide your live study status from your partner in Settings.</li>
        <li>Nobody outside your group can access your data; this is enforced by database row-level security.</li>
      </ul>
      <h2>What we don&apos;t do</h2>
      <ul>
        <li>No advertising, tracking pixels or selling of data.</li>
        <li>No automatic syncing with LeetCode or any other service — attempts are logged by you.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can leave your study group at any time from Settings. To delete your account and all associated data, contact the person who operates this deployment; deleting the Supabase Auth user cascades to all of your Studyverse records.</p>
    </main>
  );
}
