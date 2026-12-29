import React from "react";
import { Link, NavLink } from "react-router-dom";
import { pages } from "../components/publicPages.js";

const sections = {
  privacy: [
    ["Accounts and preferences", "We use your name, email, phone number, district and account role to manage your profile and provide local results. This browser stores sign-in tokens and preferences such as your district and search history. Sign out on shared devices. Clearing site data removes local preferences and may sign you out."],
    ["Public information", "Visitors can see approved listings, published reviews and photos. Business profiles may show phone, WhatsApp and address details according to your public contact settings. Check those settings before publishing."],
    ["Applications and enquiries", "When you apply for a job, the receiving employer can access the application information and résumé you submit. Enquiries may share contact details with the relevant business or property owner. Include only what the recipient needs."],
    ["Support and records", "Support staff use ticket messages, screenshots and account information to investigate issues. We keep records for service operations, dispute handling and security. Backups can retain earlier copies. Never include passwords, OTPs or banking PINs in a ticket."],
    ["External services", "Calling, opening WhatsApp or following a map or website link takes you to another service. Its privacy practices apply there. Review the destination and message before sharing details."],
    ["Your choices", "Use your dashboard to update profile details. For questions, corrections, access, deletion or withdrawal of consent, contact support with the type of record involved. We may need to verify your identity. Some records may need to be retained."]
  ],
  terms: [
    ["Your account", "Use accurate information and keep your sign-in details private. Tell support if you suspect someone else has accessed your account."],
    ["Listings and reviews", "Post only content you have permission to share. Keep prices, availability, location and contact information current. Base reviews on your own experience. Do not impersonate anyone, publish private data, spam visitors or advertise unlawful goods or services."],
    ["Enquiries and applications", "Use contact details only for the intended enquiry. Employers should use applicant information only for recruitment. Do not request passwords, OTPs or payments to release a job offer."],
    ["Moderation and disputes", "LocalSetu may review reports, restrict accounts or remove misleading or abusive content. To question a decision, send the listing link and relevant details to support. Keep your ticket reference for follow-up."],
    ["Making an agreement", "Confirm the parties, price, dates, delivery, cancellation and refund terms directly before agreeing to a transaction. Keep a written record of what was agreed."]
  ],
  disclaimer: [
    ["Directory information", "LocalSetu helps you discover local listings. Publication or an approval label does not guarantee identity, quality, ownership, availability or a successful transaction."],
    ["Shopping and services", "Confirm the final price, condition, warranty and return policy with the seller. Check who will receive payment before sending money."],
    ["Jobs and property", "Verify an employer independently before sending documents. Inspect a property and check the owner’s authority before paying a deposit. Get qualified advice before signing important documents."],
    ["If something looks wrong", "Stop the conversation if someone asks for a password, OTP or banking PIN. Use Report this listing or the job report form. If money has already been transferred, contact your bank promptly."]
  ]
};

export default function PolicyPage({ page }) {
  const [title, intro] = pages["/" + page];
  React.useEffect(() => { window.scrollTo(0, 0); }, [page]);
  return <main className="launch-wrap">
    <header className="launch-banner"><strong>LOCALSETU · INFORMATION</strong>
      <h1>{title}</h1><p>{intro}</p>
    </header>
    <nav className="launch-tabs" aria-label="Information pages">
      {Object.keys(sections).map(key => <NavLink key={key} to={"/" + key}>{pages["/" + key][0]}</NavLink>)}
    </nav>
    <article className="launch-copy">
      {sections[page].map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <Link to="/support">Contact the help centre →</Link>
    </article>
  </main>;
}
