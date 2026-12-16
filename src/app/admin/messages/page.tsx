import MessageThreadManager from "@/components/MessageThreadManager";

export default function AdminMessagesPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Messages</h1>
      <MessageThreadManager />
    </div>
  );
}
