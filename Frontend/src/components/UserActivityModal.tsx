"use client";

import * as React from "react";
import CloseIcon from "@mui/icons-material/Close";
import HistoryIcon from "@mui/icons-material/History";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import ErrorIcon from "@mui/icons-material/Error";
import { getMyActivityLogs, type AppLogEntry } from "../lib/api/logs";

interface UserActivityModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * پنجره کارنامه فعالیت شخصی کاربر متصل به لاگ‌های Elasticsearch — همسان با قالب OperationalPlan.
 */
export default function UserActivityModal({ open, onClose }: UserActivityModalProps) {
  const [items, setItems] = React.useState<AppLogEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [source, setSource] = React.useState("");

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getMyActivityLogs({ search: search || undefined, pageSize: 50 });
      setItems(res.items);
      setSource(res.source);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطا در دریافت سوابق فعالیت");
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    if (open) {
      loadLogs();
    }
  }, [open, loadLogs]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <HistoryIcon sx={{ fontSize: 20 }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  کارنامه فعالیت من
                </h2>
                {source && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-mono">
                    {source}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                گزارش رویدادها و نشست‌های ثبت‌شده در سامانه
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در عنوان یا مسیر..."
                className="w-full px-3.5 py-2 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <SearchIcon
                sx={{ fontSize: 16 }}
                className="text-slate-400 absolute right-3 top-1/2 -translate-y-1/2"
              />
            </div>
            <button
              type="button"
              onClick={loadLogs}
              aria-label="بروزرسانی"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <RefreshIcon sx={{ fontSize: 18 }} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
              <ErrorIcon sx={{ fontSize: 16, mt: 0.25 }} />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <RefreshIcon sx={{ fontSize: 16 }} className="animate-spin" />
              <span>در حال دریافت سوابق فعالیت...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              هنوز فعالیتی ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">زمان</th>
                    <th className="px-3 py-2.5 font-semibold">رویداد</th>
                    <th className="px-3 py-2.5 font-semibold">شرح</th>
                    <th className="px-3 py-2.5 font-semibold">مسیر</th>
                    <th className="px-3 py-2.5 font-semibold">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="ltr">
                        {new Date(item.timestampUtc).toLocaleString("fa-IR")}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold">
                          {item.eventType}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-800 dark:text-slate-200">{item.actionTitle}</td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                        {item.path ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {item.statusCode ? (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                              item.statusCode >= 400
                                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                                : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {item.statusCode}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
