import Link from "next/link";

export const metadata = { title: "Contact — Blue Whale Casino" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 py-10">
      <h1 className="text-2xl font-bold text-white">Contact</h1>
      <div className="card space-y-3 p-6 text-sm text-gray-300">
        
<p>Need help or have a question? We’re here for you. 🐋</p>

<p>For instant and fast support, use our in-system{" "}<Link href="/messages" className="text-accent-400 hover:underline">
            Messages
          </Link>{" "}feature to message our team directly.</p>

<p>
          You can also reach us through our official contact links if you prefer.
          Email:{" "}
          <a
            href="mailto:admin@bluewhaleslots.com"
            className="text-accent-400 hover:underline"
          >
            admin@bluewhaleslots.com
          </a>
        </p>

<p>We’re always happy to help!
        </p>
        <p>
          For account access issues, use{" "}
          <Link href="/forgot-password" className="text-accent-400 hover:underline">
            password reset
          </Link>{" "}
          first before reaching out.
        </p>
      </div>
    </div>
  );
}
