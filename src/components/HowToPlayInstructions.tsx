"use client";

import { useState } from "react";

export default function HowToPlayInstructions() {
  const [open, setOpen] = useState(false);

  return (
    <section className="flex flex-col items-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-full border border-ocean-400/60 bg-base-900/70 px-5 py-2 text-sm font-medium text-gray-300 transition-all duration-200 hover:border-accent-400 hover:text-accent-400"
      >
        {open
          ? "How to Deposit & Start Playing? ↑"
          : "How to Deposit & Start Playing? ↓"}
      </button>

      <div
        className={`grid w-full transition-all duration-300 ease-in-out ${
          open
            ? "mt-4 grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="rounded-2xl border border-base-600/50 bg-base-900/70 px-5 py-6 text-left shadow-lg">
            <h2 className="text-center text-lg font-semibold text-gray-200">
              🎮 How to Deposit &amp; Start Playing?
            </h2>

            <div className="mt-5 space-y-5 text-sm text-gray-300">
              <div>
                <h3 className="font-semibold text-white">
                  1. Choose Your Game
                </h3>
                <p className="mt-1 text-gray-400">
                  Tap{" "}
                  <span className="font-medium text-accent-400">
                    Deposit & Play
                  </span>{" "}
                  or choose from{" "}
                  <span className="font-medium text-accent-400">
                    Our Platforms
                  </span>
                  . You can select multiple games if you want to play more
                  than one.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-white">
                  2. Select &amp; Pay
                </h3>
                <p className="mt-1 text-gray-400">
                  On the Submit page, choose your game(s), select a payment
                  method, and send the required amount to the provided payment
                  address.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-white">
                  3. Fill In Your Details
                </h3>
                <p className="mt-1 text-gray-400">
                  Enter the required information and attach your payment
                  screenshot.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-white">
                  4. Submit
                </h3>
                <p className="mt-1 text-gray-400">
                  Review your details and submit your request.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-white">
                  5. Get Your Login Details 🔔
                </h3>
                <p className="mt-1 text-gray-400">
                  Our team will verify your submission. Once completed, your
                  game login details will be sent through website notifications.
                </p>
              </div>

              <div className="border-t border-base-600/50 pt-5 text-center">
                <p className="text-sm font-medium text-gray-300">
                  Need Help? 💬
                </p>

                <p className="mt-1 text-sm text-gray-400">
                  Feel free to{" "}
                  <a
                    href="/messages"
                    className="font-medium text-accent-400 hover:underline"
                  >
                    message us here
                  </a>{" "}
                  or through any of our social media platforms.
                </p>

                <p className="mt-2 text-sm font-medium text-ocean-300">
                  🐋 Blue Whale Casino Support
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}