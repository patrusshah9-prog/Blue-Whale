import Link from "next/link"; 
export const metadata = { title: "Privacy Policy — Blue Whale Casino" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 py-10">
      <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
      <div className="card space-y-4 p-6 text-sm text-gray-300">
        <p>
          At Blue Whale Casino, we respect your privacy and are committed to protecting the information you provide while using our website.

        </p>
        <p>
          We may collect information such as your account details, username, messages, submitted information, and other details you provide when using our services. This information is used to provide support, maintain your account, process requests, and improve your experience.

        </p>
        <p>
          We do not sell your personal information to third parties. Information may be shared only when necessary to provide our services, comply with legal requirements, or protect the security of our website and users.
        </p>
        <p>
          We take reasonable steps to protect your information, but no online service can guarantee complete security.
        By using Blue Whale Casino, you agree to this Privacy Policy. We may update this policy when necessary, and any changes will be posted on this page.</p>

<p>If you have questions about our Privacy Policy, please contact us through our official contact links or the in-system {" "}<Link href="/messages" className="text-accent-400 hover:underline"> Messages
          </Link>{" "}feature.</p>
        
      </div>
    </div>
  );
}
