import { Link } from "@/i18n/navigation";
import { LEGAL } from "@/lib/legal";

export default function DeleteAccountEn() {
  return (
    <>
      <p>
        You can delete your <strong>Akashia</strong> account and its data at any
        time, free of charge. You don’t need to install the app.
      </p>

      <h2>Option 1: do it yourself, instantly</h2>
      <ol className="list-decimal pl-5">
        <li>
          Sign in at <Link href="/login">akashia.app</Link>.
        </li>
        <li>
          Open <Link href="/dashboard/profile">your profile</Link> (your photo,
          top right).
        </li>
        <li>At the bottom of the page, open “Delete my account”.</li>
        <li>Type the requested word and confirm.</li>
      </ol>

      <h2>Option 2: ask by email</h2>
      <p>
        If you can’t sign in, write to{" "}
        <a
          href={`mailto:${LEGAL.contact}?subject=${encodeURIComponent("Delete my account")}`}
        >
          {LEGAL.contact}
        </a>{" "}
        from your account email, with the subject “Delete my account”. We delete
        it within 15 business days and confirm to you.
      </p>

      <h2>What is deleted</h2>
      <ul>
        <li>Your account and profile data, profile photo and cover.</li>
        <li>
          Your undelivered capsules, guardians, stories, pet pages, special
          dates, reactions, comments, follows and notifications.
        </li>
        <li>Your personal page and the messages left on it.</li>
        <li>Your chat conversations, for the other person too.</li>
      </ul>

      <h2>What is kept</h2>
      <ul>
        <li>
          Capsules already delivered: they remain with those who received them.
        </li>
        <li>
          Messages you left on other people’s pages, no longer linked to your
          account. If you want them deleted too, ask by email.
        </li>
        <li>
          The name and email other people saved to make you their guardian or a
          recipient of their capsules.
        </li>
        <li>
          Safety reports that involve you, no longer linked to your account, for
          up to one year after they are handled, or longer if the law requires.
        </li>
        <li>Backup copies, which expire on their own in about three months.</li>
      </ul>

      <h2>Delete only part of it</h2>
      <p>
        Without closing your account you can delete your capsules, stories,
        posts, comments, pets and dates in the app, or ask by email.
      </p>
    </>
  );
}
