import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";

const details = [
  {
    icon: Mail,
    label: "Email",
    value: "ramseyappiah21@gmail.com",
    href: "mailto:ramseyappiah21@gmail.com",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+233 54 677 4063",
    href: "tel:+233546774063",
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Kumasi and Obuasi, Ghana",
  },
  { icon: Clock3, label: "Support hours", value: "Mon–Fri, 8:00–17:00 GMT" },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-300">
          Contact us
        </p>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
          How can we help?
        </h1>
        <p className="mt-3 text-slate-400">
          Ask about organizing a contest, report a payment issue, or discuss a
          partnership with our team.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <aside className="space-y-3">
          {details.map(({ icon: Icon, label, value, href }) => (
            <div
              key={label}
              className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  {label}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="mt-1 block text-sm text-white hover:text-amber-300"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-white">{value}</p>
                )}
              </div>
            </div>
          ))}
        </aside>
        <ContactForm />
      </div>
    </div>
  );
}
