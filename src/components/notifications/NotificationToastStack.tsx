"use client";

import { useNotifications } from "./NotificationProvider";

export default function NotificationToastStack() {
  const { toasts, dismissToast } = useNotifications();

  return (
    <>
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="card pointer-events-auto flex animate-fade-in items-start gap-3 border-accent-500/40 p-4 shadow-xl shadow-black/50"
          >
            <span className="text-xl" aria-hidden>
              🔔
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-100">{t.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-gray-400">{t.message}</p>
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 text-gray-500 hover:text-gray-200"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

    
    </>
  );
}
