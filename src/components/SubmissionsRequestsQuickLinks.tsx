"use client";

import Link from "next/link";
import { useNotifications } from "@/components/notifications/NotificationProvider";

export default function SubmissionsRequestsQuickLinks({
  submissionsHref,
  requestsHref,
  messagesHref,
  notificationsHref,
  offerClaimsHref,
  backendDetailsHref,
  showSubmissions = true,
  showRequests = true,
  showMessages = false,
  showNotifications = false,
  showOfferClaims = false,
  showBackendDetails = false,
}: {
  submissionsHref: string;
  requestsHref: string;
  messagesHref?: string;
  notificationsHref?: string;
  offerClaimsHref?: string;
  backendDetailsHref?: string;
  showSubmissions?: boolean;
  showRequests?: boolean;
  showMessages?: boolean;
  showNotifications?: boolean;
  showOfferClaims?: boolean;
  showBackendDetails?: boolean;
}) {
  const {
    unreadSubmissions,
    unreadRequests,
    unreadMessages,
    unreadOfferClaims,
  } = useNotifications();

  if (
    !showSubmissions &&
    !showRequests &&
    !showMessages &&
    !showNotifications &&
    !showOfferClaims &&
    !showBackendDetails
  ) {
    return null;
  }

  const buttonClass =
    "relative flex min-h-[52px] items-center justify-center rounded-full border border-base-700 bg-base-900 px-6 py-3 text-center transition hover:border-accent-500/50 hover:bg-base-800";

  return (
    <div className="grid grid-cols-2 gap-4">
      {showSubmissions && (
        <Link href={submissionsHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            📥 Recent Deposits
          </span>

          {unreadSubmissions > 0 && (
            <span className="ml-2 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-base-950">
              {unreadSubmissions}
            </span>
          )}
        </Link>
      )}

      {showRequests && (
        <Link href={requestsHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            💸 Cashout Requests
          </span>

          {unreadRequests > 0 && (
            <span className="ml-2 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-base-950">
              {unreadRequests}
            </span>
          )}
        </Link>
      )}

      {showMessages && messagesHref && (
        <Link href={messagesHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            💬 Messages
          </span>

          {unreadMessages > 0 && (
            <span className="ml-2 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-base-950">
              {unreadMessages}
            </span>
          )}
        </Link>
      )}

      {showNotifications && notificationsHref && (
        <Link href={notificationsHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            📢 Send Notifications
          </span>
        </Link>
      )}

      {showOfferClaims && offerClaimsHref && (
        <Link href={offerClaimsHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            🎁 FREEPLAYS
          </span>

          {unreadOfferClaims > 0 && (
            <span className="ml-2 rounded-full bg-red-500 px-2.5 py-1 text-xs font-bold text-white">
              {unreadOfferClaims}
            </span>
          )}
        </Link>
      )}

      {showBackendDetails && backendDetailsHref && (
        <Link href={backendDetailsHref} className={buttonClass}>
          <span className="font-semibold text-gray-100">
            🔐 Backend Details
          </span>
        </Link>
      )}
    </div>
  );
}