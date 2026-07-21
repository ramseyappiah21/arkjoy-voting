export default function TermsPage() {
  return (
    <article className="prose prose-invert mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-white">Terms of use</h1>
      <p className="mt-4 text-slate-300">
        ArkJoy Vote provides paid contest voting services. By casting a vote or
        organizing an event you agree to these terms.
      </p>
      <h2 className="mt-8 text-xl font-semibold text-white">Votes & payments</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
        <li>Votes are purchased per nominee and are non-transferable.</li>
        <li>Successful Paystack payments are final except for clear technical duplicates or cancelled contests.</li>
        <li>Platform commission is deducted via Paystack split settlements.</li>
      </ul>
      <h2 className="mt-8 text-xl font-semibold text-white">Integrity</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
        <li>Automated bots, vote farms, and payment fraud are prohibited.</li>
        <li>Organizers must not manipulate outcomes or misrepresent contests.</li>
        <li>ArkJoy may suspend events or accounts that violate these rules.</li>
      </ul>
      <h2 className="mt-8 text-xl font-semibold text-white">Age</h2>
      <p className="mt-3 text-slate-300">
        You must be 18+ to purchase votes or organize contests on this platform.
      </p>
    </article>
  );
}
