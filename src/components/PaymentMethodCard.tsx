"use client";

import clsx from "clsx";
import type { PaymentMethod } from "@/types/database";

export function PaymentMethodCard({
  method,
  selected,
  onSelect,
}: {
  method: PaymentMethod;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={clsx(
        "card flex items-center justify-between px-4 py-3 text-left transition",
        selected
          ? "border-accent-500 ring-1 ring-accent-500"
          : "hover:border-base-500"
      )}
    >
      <span className="font-medium text-gray-100">{method.name}</span>

      <span
        className={clsx(
          "flex h-5 w-5 items-center justify-center rounded-full border text-xs",
          selected
            ? "border-accent-500 bg-accent-500 text-white"
            : "border-base-500 text-transparent"
        )}
      >
        ✓
      </span>
    </button>
  );
}

export function PaymentDetails({
  method,
}: {
  method: PaymentMethod;
}) {
  return (
    <div className="card animate-fade-in space-y-4 p-5">
      <h3 className="font-semibold text-gray-100">{method.name}</h3>

      {method.qr_image_url && (
        <div className="flex justify-center">
          <a
            href={method.qr_image_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
            aria-label={`Open ${method.name} payment QR`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={method.qr_image_url}
              alt={`${method.name} QR code`}
              className="h-64 w-64 cursor-pointer rounded-xl border border-base-600 object-contain bg-white p-2 transition hover:scale-[1.02]"
            />
          </a>
        </div>
      )}

      {method.payment_url && (
        <div>
          <a
            href={method.payment_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary block w-full text-center"
          >
            Click to Pay
          </a>
        </div>
      )}

      <div>
        <p className="label-text">Account / Reference</p>
        <p className="rounded-xl bg-base-900 px-4 py-2.5 font-mono text-sm text-gray-200">
          {method.account_reference}
        </p>
      </div>

      {method.instructions && (
        <div>
          <p className="label-text">Instructions</p>
          <p className="whitespace-pre-wrap text-sm text-gray-400">
            {method.instructions}
          </p>
        </div>
      )}
    </div>
  );
}