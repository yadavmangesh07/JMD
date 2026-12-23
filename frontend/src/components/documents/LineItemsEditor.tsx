import { Plus, Trash2 } from "lucide-react";
import { GST_RATES, UOM_OPTIONS } from "@/lib/constants";
import { formatINR } from "@/lib/format";
import type { LineItem } from "@/types";
import { Button } from "@/components/ui/primitives";

export function LineItemsEditor({
  items,
  onChange,
  mode = "financial",
}: {
  items: LineItem[];
  onChange: (next: LineItem[]) => void;
  mode?: "financial" | "challan";
}) {
  const update = (idx: number, patch: Partial<LineItem>) => {
    const next = items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange(next);
  };

  const addRow = () => {
    onChange([
      ...items,
      { description: "", hsnCode: "", uom: "SQFT", size: "", qty: 1, rate: 0, taxRate: 18 },
    ]);
  };

  const removeRow = (idx: number) => {
    if (items.length <= 1) return;
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="glass-panel p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-ivory">Line Items</h3>
          <p className="text-xs text-stone">
            {mode === "challan"
              ? "Supports fractional quantities & dimensions."
              : "Exact decimal math for SQFT/MTR quantities and per-item GST rates."}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          <Plus className="h-3.5 w-3.5" /> Add Item
        </Button>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const lineTotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
          return (
            <div
              key={idx}
              className="border border-[var(--line)] bg-[var(--bg)]/50 p-3.5 transition hover:border-[var(--line-strong)]"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className={mode === "challan" ? "md:col-span-5" : "md:col-span-4"}>
                  <label className="studio-label">Description</label>
                  <input
                    className="studio-input"
                    placeholder="e.g. Acrylic backlit fascia signage"
                    value={item.description}
                    onChange={(e) => update(idx, { description: e.target.value })}
                  />
                </div>
                {mode === "challan" && (
                  <div className="md:col-span-2">
                    <label className="studio-label">Size</label>
                    <input
                      className="studio-input font-mono"
                      placeholder="10x4 ft"
                      value={item.size || ""}
                      onChange={(e) => update(idx, { size: e.target.value })}
                    />
                  </div>
                )}
                <div className="md:col-span-2">
                  <label className="studio-label">HSN</label>
                  <input
                    className="studio-input font-mono"
                    placeholder="94059900"
                    value={item.hsnCode || ""}
                    onChange={(e) => update(idx, { hsnCode: e.target.value })}
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="studio-label">UOM</label>
                  <select
                    className="studio-input px-2"
                    value={item.uom || "SQFT"}
                    onChange={(e) => update(idx, { uom: e.target.value })}
                  >
                    {UOM_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="studio-label">Qty</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    className="studio-input px-2.5 font-mono tabular"
                    value={item.qty}
                    onChange={(e) => update(idx, { qty: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                {mode === "financial" && (
                  <>
                    <div className="md:col-span-2">
                      <label className="studio-label">Rate (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="studio-input font-mono tabular"
                        value={item.rate}
                        onChange={(e) => update(idx, { rate: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="md:col-span-1">
                      <label className="studio-label">GST%</label>
                      <select
                        className="studio-input px-2 font-mono"
                        value={item.taxRate}
                        onChange={(e) => update(idx, { taxRate: Number(e.target.value) })}
                      >
                        {GST_RATES.map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
                <div className="flex items-end justify-end md:col-span-1">
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => removeRow(idx)}
                    className="border border-[var(--line)] p-2.5 text-[var(--fg-3)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {mode === "financial" && (
                <div className="mt-2.5 flex items-center justify-end gap-4 border-t border-[var(--line)] pt-2 text-xs text-[var(--fg-2)]">
                  <span>
                    Taxable: <strong className="font-mono text-ivory tabular">{formatINR(lineTotal)}</strong>
                  </span>
                  <span>
                    Line Total:{" "}
                    <strong className="font-mono text-gold-soft tabular">
                      {formatINR(lineTotal * (1 + (Number(item.taxRate) || 0) / 100))}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
