"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getScreenshotSignedUrl } from "@/lib/supabase/signedUrl";
import { useNotifications } from "@/components/notifications/NotificationProvider";
import AdminTable from "@/components/AdminTable";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import { LoadingSpinner, ErrorState } from "@/components/Feedback";
import type {
  Submission,
  SubmissionItem,
  SubmissionStatus,
  PaymentMethod,
  Product,
} from "@/types/database";

type Row = Submission & {
  items: SubmissionItem[];
  methodName?: string;
};

type GameResult = {
  id?: string;
  submission_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  result_type: "login" | "loaded";
  login_id: string;
  login_password: string;
};

export default function SubmissionsManager() {
  const supabase = createClient();
  const { markCategoryRead } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [selected, setSelected] = useState<Row | null>(null);

  const [screenshotUrl, setScreenshotUrl] =
    useState<string | null>(null);

  const [status, setStatus] =
    useState<SubmissionStatus>("pending");

  const [adminResponse, setAdminResponse] = useState("");

  const [gameResults, setGameResults] =
    useState<GameResult[]>([]);

  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);

    const [
      { data: subs },
      { data: enabledProducts },
      { data: methods },
    ] = await Promise.all([
      supabase
        .from("submissions")
        .select("*")
        .order("created_at", {
          ascending: false,
        }),

      supabase
        .from("products")
        .select("*")
        .eq("enabled", true)
        .order("display_order", {
          ascending: true,
        }),

      supabase
        .from("payment_methods")
        .select("*"),
    ]);

    const ids = (subs ?? []).map(
      (s: any) => s.id
    );

    const { data: items } = ids.length
      ? await supabase
          .from("submission_items")
          .select("*")
          .in("submission_id", ids)
      : { data: [] };

    const merged: Row[] =
      ((subs as Submission[]) ?? []).map(
        (s) => ({
          ...s,
          items: (
            (items as SubmissionItem[]) ?? []
          ).filter(
            (i) =>
              i.submission_id === s.id
          ),
          methodName:
            (
              (methods as PaymentMethod[]) ??
              []
            ).find(
              (m) =>
                m.id ===
                s.payment_method_id
            )?.name,
        })
      );

    setRows(merged);
    setProducts(
      (enabledProducts as Product[]) ?? []
    );
    setLoading(false);
  }

  useEffect(() => {
    load();

    markCategoryRead("submissions");

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesStatus =
        statusFilter === "all" ||
        r.status === statusFilter;

      const q = search.toLowerCase();

      const matchesSearch =
        !q ||
        r.reference_number
          .toLowerCase()
          .includes(q) ||
        r.username
          .toLowerCase()
          .includes(q) ||
        r.transaction_reference
          .toLowerCase()
          .includes(q);

      return (
        matchesStatus &&
        matchesSearch
      );
    });
  }, [
    rows,
    search,
    statusFilter,
  ]);

  async function openDetail(row: Row) {
    setSelected(row);
    setStatus(row.status);
    setAdminResponse(
      row.admin_response ?? ""
    );
    setScreenshotUrl(null);
    setError(null);

    if (row.screenshot_url) {
      const url =
        await getScreenshotSignedUrl(
          row.screenshot_url
        );

      setScreenshotUrl(url);
    }

    const {
      data: existingResults,
    } = await supabase
      .from("submission_game_results")
      .select("*")
      .eq("submission_id", row.id);

    const results: GameResult[] =
      (existingResults ?? []).map(
        (result: any) => ({
          id: result.id,
          submission_id:
            result.submission_id,
          product_id:
            result.product_id,
          product_name_snapshot:
            result.product_name_snapshot,
          result_type:
            result.result_type ===
            "loaded"
              ? "loaded"
              : "login",
          login_id:
            result.login_id ?? "",
          login_password:
            result.login_password ?? "",
        })
      );

    const mappedResults =
      row.items.map((item) => {
        const existing =
          results.find(
            (result) =>
              result.product_id ===
                item.product_id ||
              result.product_name_snapshot ===
                item.product_name_snapshot
          );

        if (existing) {
          return existing;
        }

        return {
          submission_id: row.id,
          product_id: item.product_id,
          product_name_snapshot:
            item.product_name_snapshot,
          result_type:
            "login" as const,
          login_id: "",
          login_password: "",
        };
      });

    setGameResults(mappedResults);
  }

  function updateGameResult(
    index: number,
    changes: Partial<GameResult>
  ) {
    setGameResults((current) =>
      current.map(
        (result, resultIndex) =>
          resultIndex === index
            ? {
                ...result,
                ...changes,
              }
            : result
      )
    );
  }

  function setResultType(
    index: number,
    resultType:
      | "login"
      | "loaded"
  ) {
    setGameResults((current) =>
      current.map(
        (result, resultIndex) => {
          if (
            resultIndex !== index
          ) {
            return result;
          }

          return {
            ...result,
            result_type:
              resultType,
            login_id:
              resultType === "loaded"
                ? ""
                : result.login_id,
            login_password:
              resultType ===
              "loaded"
                ? ""
                : result.login_password,
          };
        }
      )
    );
  }

  function handlePlatformChange(
    itemIndex: number,
    productId: string
  ) {
    const product =
      products.find(
        (p) => p.id === productId
      );

    if (!product || !selected) {
      return;
    }

    /*
     * IMPORTANT:
     * Changing a platform here ONLY changes the
     * submission item and the local completion state.
     *
     * It does NOT read, create, update, or delete
     * customer_login_details.
     */

    const updatedItems =
      selected.items.map(
        (item, index) =>
          index === itemIndex
            ? {
                ...item,
                product_id:
                  product.id,
                product_name_snapshot:
                  product.name,
              }
            : item
      );

    setSelected({
      ...selected,
      items: updatedItems,
    });

    setGameResults((current) =>
      current.map(
        (result, index) =>
          index === itemIndex
            ? {
                ...result,
                product_id:
                  product.id,
                product_name_snapshot:
                  product.name,
              }
            : result
      )
    );
  }

  async function handleSave() {
    if (!selected) return;

    setSaving(true);
    setError(null);

    let response =
      adminResponse.trim();

    if (
      status === "approved" &&
      !response
    ) {
      response =
        "Kindly wait for your ID and password.";
    }

    /*
     * SAVE PLATFORM CHANGES
     *
     * This ONLY updates submission_items.
     *
     * It does NOT touch customer_login_details.
     */
    for (
      let index = 0;
      index < selected.items.length;
      index++
    ) {
      const item =
        selected.items[index];

      const {
        error: itemUpdateError,
      } = await supabase
        .from("submission_items")
        .update({
          product_id:
            item.product_id,
          product_name_snapshot:
            item.product_name_snapshot,
        })
        .eq("id", item.id);

      if (itemUpdateError) {
        setError(
          itemUpdateError.message
        );
        setSaving(false);
        return;
      }
    }

    /*
     * Save submission status and admin response.
     *
     * Still completely separate from Login Details.
     */
    const {
      error: updateError,
    } = await supabase
      .from("submissions")
      .update({
        status,
        admin_response:
          response || null,
      })
      .eq("id", selected.id);

    if (updateError) {
      setError(
        updateError.message
      );
      setSaving(false);
      return;
    }

    setSaving(false);
    setSelected(null);
    await load();
  }

  async function handleComplete() {
    if (!selected) return;

    setCompleting(true);
    setError(null);

    if (gameResults.length === 0) {
      setError(
        "No games were selected for this submission."
      );
      setCompleting(false);
      return;
    }

    for (const result of gameResults) {
      if (
        result.result_type ===
          "login" &&
        (!result.login_id.trim() ||
          !result.login_password.trim())
      ) {
        setError(
          `Please enter the ID and password for ${result.product_name_snapshot}, or choose "Account Loaded Successfully".`
        );
        setCompleting(false);
        return;
      }
    }

    /*
     * Keep the submission game results
     * for submission history.
     */
    const {
      error: deleteError,
    } = await supabase
      .from("submission_game_results")
      .delete()
      .eq(
        "submission_id",
        selected.id
      );

    if (deleteError) {
      setError(
        deleteError.message
      );
      setCompleting(false);
      return;
    }

    const rowsToInsert =
      gameResults.map(
        (result) => ({
          submission_id:
            selected.id,
          product_id:
            result.product_id,
          product_name_snapshot:
            result.product_name_snapshot,
          result_type:
            result.result_type,
          login_id:
            result.result_type ===
            "login"
              ? result.login_id.trim()
              : null,
          login_password:
            result.result_type ===
            "login"
              ? result.login_password.trim()
              : null,
        })
      );

    const {
      error: insertError,
    } = await supabase
      .from("submission_game_results")
      .insert(rowsToInsert);

    if (insertError) {
      setError(
        insertError.message
      );
      setCompleting(false);
      return;
    }

    /*
     * IMPORTANT:
     *
     * Login Details are ONLY written here when
     * the admin actually completes the submission
     * and chooses "Send Login Details".
     *
     * Changing the platform above does NOT execute
     * this section.
     */
    for (const result of gameResults) {
      if (
        result.result_type !==
        "login"
      ) {
        continue;
      }

      const loginId =
        result.login_id.trim();

      const loginPassword =
        result.login_password.trim();

      let existingQuery =
        supabase
          .from(
            "customer_login_details"
          )
          .select("*")
          .eq(
            "user_id",
            selected.user_id
          )
          .eq(
            "game_name",
            result.product_name_snapshot
          );

      if (result.product_id) {
        existingQuery =
          existingQuery.eq(
            "product_id",
            result.product_id
          );
      } else {
        existingQuery =
          existingQuery.is(
            "product_id",
            null
          );
      }

      const {
        data: existingDetails,
        error: existingError,
      } = await existingQuery
        .order("updated_at", {
          ascending: false,
        })
        .limit(1);

      if (existingError) {
        setError(
          existingError.message
        );
        setCompleting(false);
        return;
      }

      const existing =
        existingDetails?.[0];

      if (!existing) {
        const {
          error:
            loginInsertError,
        } = await supabase
          .from(
            "customer_login_details"
          )
          .insert({
            user_id:
              selected.user_id,
            product_id:
              result.product_id,
            game_name:
              result.product_name_snapshot,
            login_id:
              loginId,
            login_password:
              loginPassword,
            is_read: false,
          });

        if (loginInsertError) {
          setError(
            loginInsertError.message
          );
          setCompleting(false);
          return;
        }
      } else {
        const credentialsChanged =
          existing.login_id !==
            loginId ||
          existing.login_password !==
            loginPassword;

        const {
          error:
            loginUpdateError,
        } = await supabase
          .from(
            "customer_login_details"
          )
          .update({
            login_id:
              loginId,
            login_password:
              loginPassword,
            is_read:
              credentialsChanged
                ? false
                : existing.is_read,
            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            existing.id
          );

        if (loginUpdateError) {
          setError(
            loginUpdateError.message
          );
          setCompleting(false);
          return;
        }
      }
    }

    /*
     * Notifications never contain
     * the actual ID/password.
     */
    const notificationParts =
      gameResults.map(
        (result) => {
          if (
            result.result_type ===
            "loaded"
          ) {
            return `🎮 ${result.product_name_snapshot}\nYour ${result.product_name_snapshot} account has been loaded successfully.`;
          }

          return `🎮 ${result.product_name_snapshot}\nYour login details are ready. Check Login Details for your ID and password.`;
        }
      );

    const notificationMessage = [
      "Your submission has been completed.",
      "",
      ...notificationParts,
    ].join("\n");

    const {
      error: notificationError,
    } = await supabase
      .from("notifications")
      .insert({
        user_id:
          selected.user_id,
        title:
          "Submission Completed 🎉",
        message:
          notificationMessage,
      });

    if (notificationError) {
      setError(
        `Submission was completed, but the notification could not be sent: ${notificationError.message}`
      );
      setCompleting(false);
      return;
    }

    setCompleting(false);
    setSelected(null);
    await load();
  }

  if (loading) {
    return (
      <LoadingSpinner
        label="Loading submissions…"
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">
        Submissions
      </h1>

      <div className="flex flex-wrap gap-3">
        <input
          className="input-field max-w-xs"
          placeholder="Search reference, username, txn ID…"
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
        />

        <select
          className="input-field max-w-[160px]"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value
            )
          }
        >
          <option value="all">
            All statuses
          </option>

          <option value="pending">
            Pending
          </option>

          <option value="approved">
            Approved
          </option>

          <option value="rejected">
            Rejected
          </option>
        </select>
      </div>

      <AdminTable<Row>
        rows={filtered}
        emptyMessage="No submissions found."
        columns={[
          {
            header: "Reference",
            render: (r) => (
              <span className="font-mono text-accent-400">
                {r.reference_number}
              </span>
            ),
          },

          {
            header: "Customer",
            render: (r) =>
              r.username,
          },

          {
            header: "Amount",
            render: (r) =>
              r.amount_paid,
          },

          {
            header: "Method",
            render: (r) =>
              r.methodName ?? "—",
          },

          {
            header: "Status",
            render: (r) => (
              <StatusBadge
                status={r.status}
              />
            ),
          },

          {
            header: "Date",
            render: (r) =>
              new Date(
                r.created_at
              ).toLocaleDateString(),
          },

          {
            header: "",
            render: (r) => (
              <button
                onClick={() =>
                  openDetail(r)
                }
                className="text-accent-400 hover:underline"
              >
                Open
              </button>
            ),
          },
        ]}
      />

      <Modal
        open={!!selected}
        onClose={() =>
          setSelected(null)
        }
        title={`Submission ${
          selected?.reference_number ??
          ""
        }`}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-500">
                  Customer
                </p>

                <p className="text-gray-200">
                  {selected.username}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Amount paid
                </p>

                <p className="text-gray-200">
                  {selected.amount_paid}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Payment method
                </p>

                <p className="text-gray-200">
                  {selected.methodName ??
                    "—"}
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Transaction ref
                </p>

                <p className="text-gray-200">
                  {
                    selected.transaction_reference
                  }
                </p>
              </div>

              <div>
                <p className="text-gray-500">
                  Date
                </p>

                <p className="text-gray-200">
                  {new Date(
                    selected.created_at
                  ).toLocaleString()}
                </p>
              </div>
            </div>

            {/* PLATFORM SECTION */}
            <div>
              <p className="text-gray-500 text-sm">
                Platforms
              </p>

              <div className="mt-2 space-y-3">
                {selected.items.map(
                  (item, index) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-black/20 p-3"
                    >
                      {/* Current platform */}
                      <p className="text-sm font-semibold text-accent-400">
                        {item.product_name_snapshot}
                      </p>

                      {/* Change platform */}
                      <div className="mt-3">
                        <label className="label-text">
                          Change Platform
                        </label>

                        <select
                          className="input-field"
                          value={
                            item.product_id ??
                            ""
                          }
                          onChange={(e) =>
                            handlePlatformChange(
                              index,
                              e.target.value
                            )
                          }
                        >
                          <option value="" disabled>
                            Select platform
                          </option>

                          {products.map(
                            (product) => (
                              <option
                                key={
                                  product.id
                                }
                                value={
                                  product.id
                                }
                              >
                                {product.name}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {selected.note && (
              <div>
                <p className="text-gray-500 text-sm">
                  Customer note
                </p>

                <p className="text-gray-200 text-sm">
                  {selected.note}
                </p>
              </div>
            )}

            {selected.screenshot_url && (
              <div>
                <p className="text-gray-500 text-sm mb-1">
                  Screenshot
                </p>

                {screenshotUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={screenshotUrl}
                    alt="Payment screenshot"
                    className="max-h-64 rounded-lg border border-base-600"
                  />
                ) : (
                  <p className="text-xs text-gray-500">
                    Loading screenshot…
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="label-text">
                Status
              </label>

              <select
                className="input-field"
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target
                      .value as SubmissionStatus
                  )
                }
              >
                <option value="pending">
                  Pending
                </option>

                <option value="approved">
                  Approved
                </option>

                <option value="rejected">
                  Rejected
                </option>
              </select>
            </div>

            {status === "approved" && (
              <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
                <p className="text-sm font-semibold text-green-400">
                  ✅ Submission approved
                </p>

                <p className="mt-1 text-xs leading-5 text-white/60">
                  The player will be told to kindly wait
                  for their ID and password.
                </p>
              </div>
            )}

            <div>
              <label className="label-text">
                Admin response
              </label>

              <textarea
                rows={3}
                className="input-field"
                value={adminResponse}
                onChange={(e) =>
                  setAdminResponse(
                    e.target.value
                  )
                }
                placeholder={
                  status === "approved"
                    ? "Kindly wait for your ID and password."
                    : "Optional message to the player..."
                }
              />
            </div>

            {status === "approved" && (
              <div className="space-y-4 rounded-xl border border-accent-500/20 bg-accent-500/5 p-4">
                <div>
                  <h3 className="font-bold text-white">
                    🎮 Account Completion
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-white/60">
                    Complete each selected platform below.
                    Choose login details when a new account
                    was created, or choose loaded when the
                    existing account was loaded successfully.
                  </p>
                </div>

                {gameResults.map(
                  (result, index) => (
                    <div
                      key={`${result.product_id ?? result.product_name_snapshot}-${index}`}
                      className="rounded-xl border border-white/10 bg-black/20 p-4"
                    >
                      <p className="font-bold text-white">
                        {
                          result.product_name_snapshot
                        }
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setResultType(
                              index,
                              "login"
                            )
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                            result.result_type ===
                            "login"
                              ? "bg-accent-500 text-white"
                              : "bg-white/5 text-white/60 hover:bg-white/10"
                          }`}
                        >
                          🔐 Send Login Details
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setResultType(
                              index,
                              "loaded"
                            )
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                            result.result_type ===
                            "loaded"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-white/5 text-white/60 hover:bg-white/10"
                          }`}
                        >
                          ✅ Account Loaded
                        </button>
                      </div>

                      {result.result_type ===
                        "login" && (
                        <div className="mt-3 space-y-3">
                          <div>
                            <label className="label-text">
                              ID
                            </label>

                            <input
                              className="input-field"
                              placeholder="Enter account ID"
                              value={
                                result.login_id
                              }
                              onChange={(e) =>
                                updateGameResult(
                                  index,
                                  {
                                    login_id:
                                      e.target.value,
                                  }
                                )
                              }
                            />
                          </div>

                          <div>
                            <label className="label-text">
                              Password
                            </label>

                            <input
                              type="text"
                              className="input-field"
                              placeholder="Enter password"
                              value={
                                result.login_password
                              }
                              onChange={(e) =>
                                updateGameResult(
                                  index,
                                  {
                                    login_password:
                                      e.target.value,
                                  }
                                )
                              }
                            />
                          </div>
                        </div>
                      )}

                      {result.result_type ===
                        "loaded" && (
                        <div className="mt-3 rounded-lg bg-green-500/10 p-3">
                          <p className="text-sm font-semibold text-green-400">
                            ✓ Account will be marked as
                            loaded successfully.
                          </p>
                        </div>
                      )}
                    </div>
                  )
                )}

                <button
                  type="button"
                  onClick={handleComplete}
                  disabled={
                    completing ||
                    gameResults.length ===
                      0
                  }
                  className="btn-primary w-full"
                >
                  {completing
                    ? "Completing…"
                    : "Complete Submission"}
                </button>
              </div>
            )}

            {error && (
              <ErrorState
                message={error}
              />
            )}

            <button
              onClick={handleSave}
              disabled={
                saving || completing
              }
              className="btn-primary w-full"
            >
              {saving
                ? "Saving…"
                : "Save changes"}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}