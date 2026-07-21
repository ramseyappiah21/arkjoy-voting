export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-white">Privacy policy</h1>
      <p className="mt-4 text-slate-300">
        We collect the minimum data needed to run paid voting, prevent fraud, and
        support organizers.
      </p>
      <h2 className="mt-8 text-xl font-semibold text-white">What we collect</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
        <li>Optional voter email for receipts</li>
        <li>Organizer account details and settlement information</li>
        <li>Payment references and amounts from Paystack (card details are not stored by ArkJoy)</li>
        <li>Basic device/IP signals for abuse detection</li>
      </ul>
      <h2 className="mt-8 text-xl font-semibold text-white">How we use data</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
        <li>Process votes and settlements</li>
        <li>Send payment confirmations</li>
        <li>Detect fraud and secure the platform</li>
        <li>Provide organizers with sales and results reporting</li>
      </ul>
      <h2 className="mt-8 text-xl font-semibold text-white">Contact</h2>
      <p className="mt-3 text-slate-300">
        Questions: ramseyappiah21@gmail.com
      </p>
    </article>
  );
}
