import { useEffect, useRef, useState } from "react";
import {
  fetchInventory,
  fetchInventoryTransaction,
  fetchInventoryTransactions,
  recordDispensing,
  recordRestock
} from "../inventory";

function formatTransactionDate(value) {
  const date = new Date(String(value ?? "").replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? String(value ?? "") : date.toLocaleString();
}

function formatPieces(value) {
  const quantity = Number(value ?? 0);
  return `${quantity} ${quantity === 1 ? "pc" : "pcs"}`;
}

function Inventory() {
  const receiptRef = useRef(null);
  const [medicines, setMedicines] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [medicineId, setMedicineId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [batchCode, setBatchCode] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [transactionType, setTransactionType] = useState("dispensing");
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingReceiptId, setLoadingReceiptId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshInventory = async () => {
    const [items, history] = await Promise.all([
      fetchInventory(),
      fetchInventoryTransactions()
    ]);
    setMedicines(items);
    setTransactions(history);
    setMedicineId(current => items.some(item => item.id === current)
      ? current
      : items[0]?.id ?? "");
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchInventory(), fetchInventoryTransactions()])
      .then(([items, history]) => {
        if (!active) return;
        setMedicines(items);
        setTransactions(history);
        setMedicineId(items[0]?.id ?? "");
      })
      .catch(loadError => {
        if (active) setError(`Unable to load inventory: ${loadError.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedMedicine = medicines.find(item => item.id === medicineId);

  useEffect(() => {
    if (receipt) receiptRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [receipt]);

  const submitTransaction = async event => {
    event.preventDefault();
    const count = Number(quantity);
    if (!selectedMedicine) {
      setError("Choose a medicine.");
      return;
    }
    if (!Number.isSafeInteger(count) || count < 1) {
      setError("Enter a whole quantity greater than zero.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    setReceipt(null);
    try {
      const savedTransaction = transactionType === "dispensing"
        ? await recordDispensing({ medicineId, quantity: count })
        : await recordRestock({ medicineId, quantity: count, batchCode, expiryDate });
      setQuantity("1");
      setBatchCode("");
      setExpiryDate("");
      if (transactionType === "dispensing") {
        setReceipt(savedTransaction);
        setNotice("Dispensing recorded and stock updated.");
      } else {
        setNotice(`${savedTransaction.medicine_name} restocked. Current stock: ${formatPieces(savedTransaction.stock_after)}.`);
      }
      try {
        await refreshInventory();
      } catch (refreshError) {
        setError(`The transaction was recorded, but inventory could not be refreshed: ${refreshError.message}`);
      }
    } catch (saveError) {
      setError(`Unable to save inventory transaction: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const showReceipt = async id => {
    setLoadingReceiptId(id);
    setError("");
    setNotice("");
    try {
      const savedTransaction = await fetchInventoryTransaction(id);
      if (savedTransaction.transaction_type !== "dispensing") {
        setNotice("Stock intake records do not have customer receipts.");
        return;
      }
      setReceipt(savedTransaction);
      setNotice("Receipt loaded.");
    } catch (receiptError) {
      setError(`Unable to load receipt: ${receiptError.message}`);
    } finally {
      setLoadingReceiptId("");
    }
  };

  const refreshActivity = async () => {
    setRefreshing(true);
    setError("");
    setNotice("");
    try {
      await refreshInventory();
      setNotice("Inventory and activity refreshed.");
    } catch (refreshError) {
      setError(`Unable to refresh inventory: ${refreshError.message}`);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <main className="inventory-page mx-auto w-full max-w-6xl px-5 py-10">
      <header className="inventory-heading">
        <p className="inventory-eyebrow text-xs font-black uppercase tracking-[.2em]">Staff only</p>
        <h1 className="inventory-title mt-2 text-3xl font-black">Inventory & dispensing</h1>
        <p className="inventory-description mt-3 max-w-3xl text-sm leading-6">
          Record medicine stock intake or dispensing. Stock changes and receipts are saved to the clinic database.
        </p>
      </header>

      {error && <p className="inventory-error mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="alert">{error}</p>}
      {notice && <p className="inventory-notice mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="status">{notice}</p>}

      <section className="inventory-panel mt-7 rounded-2xl border p-5 sm:p-7" aria-labelledby="inventory-form-title">
        <h2 className="inventory-section-title" id="inventory-form-title">Record an inventory transaction</h2>
        <div className="inventory-mode-switch mt-4" role="group" aria-label="Transaction type">
          <button
            type="button"
            className={transactionType === "dispensing" ? "inventory-mode is-active" : "inventory-mode"}
            aria-pressed={transactionType === "dispensing"}
            onClick={() => {
              setTransactionType("dispensing");
              setReceipt(null);
              setError("");
            }}
          >
            Dispense medicine
          </button>
          <button
            type="button"
            className={transactionType === "restock" ? "inventory-mode is-active" : "inventory-mode"}
            aria-pressed={transactionType === "restock"}
            onClick={() => {
              setTransactionType("restock");
              setReceipt(null);
              setError("");
            }}
          >
            Receive stock
          </button>
        </div>

        <form className="inventory-form mt-5" onSubmit={submitTransaction}>
          <label>
            Medicine
            <select
              value={medicineId}
              onChange={event => {
                setMedicineId(event.target.value);
                setReceipt(null);
                setError("");
              }}
              required
              disabled={loading || medicines.length === 0 || saving}
            >
              <option value="" disabled>{loading ? "Loading medicines..." : "Select a medicine"}</option>
              {medicines.map(medicine => (
                <option key={medicine.id} value={medicine.id}>
                  {medicine.name} ({medicine.item_type ?? "medicine"}) — {formatPieces(medicine.stock_quantity)} in stock
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity (pcs)
            <input
              type="number"
              min="1"
              step="1"
              max={transactionType === "dispensing" ? selectedMedicine?.stock_quantity : undefined}
              value={quantity}
              onChange={event => setQuantity(event.target.value)}
              required
              disabled={loading || medicines.length === 0 || saving}
            />
          </label>
          {transactionType === "restock" && (
            <>
              <label>
                Batch code (optional)
                <input
                  value={batchCode}
                  maxLength={80}
                  placeholder="Example: AMX-2026-01"
                  onChange={event => setBatchCode(event.target.value)}
                  disabled={loading || medicines.length === 0 || saving}
                />
              </label>
              <label>
                Expiration date (optional)
                <input
                  type="date"
                  value={expiryDate}
                  onChange={event => setExpiryDate(event.target.value)}
                  disabled={loading || medicines.length === 0 || saving}
                />
              </label>
            </>
          )}
          {selectedMedicine && (
            <p className="inventory-current-stock" role="status">
              Current stock: <strong>{formatPieces(selectedMedicine.stock_quantity)}</strong>
              {Number(selectedMedicine.expired_quantity) > 0 && (
                <span className="inventory-alert inventory-alert-expired">
                  {" "} · Expired stock: {formatPieces(selectedMedicine.expired_quantity)}
                </span>
              )}
              {Number(selectedMedicine.near_expiry_quantity) > 0 && (
                <span className="inventory-alert inventory-alert-near">
                  {" "} · Near expiry (30 days): {formatPieces(selectedMedicine.near_expiry_quantity)}
                </span>
              )}
            </p>
          )}
          <button className="inventory-submit" type="submit" disabled={loading || saving || !selectedMedicine}>
            {saving
              ? "Saving..."
              : transactionType === "dispensing"
                ? "Record dispensing"
                : "Add stock"}
          </button>
        </form>

        {medicines.length === 0 && !loading && (
          <p className="inventory-empty mt-4" role="status">
            No medicines are listed. Add medicines in the Medicines section before recording stock.
          </p>
        )}
      </section>

      {receipt && (
        <section
          className="dispensing-receipt mt-7 rounded-2xl border p-6"
          id="dispensing-receipt"
          ref={receiptRef}
          aria-labelledby="receipt-title"
          aria-live="polite"
        >
          <div className="receipt-heading">
            <div>
              <p className="receipt-label">Doc Lui Veterinary Clinic</p>
              <h2 className="inventory-section-title mt-1" id="receipt-title">Dispensing receipt</h2>
            </div>
            <button className="receipt-print-button" type="button" onClick={() => window.print()}>
              Print receipt
            </button>
          </div>
          <dl className="receipt-details mt-5">
            <div><dt>Receipt no.</dt><dd>{receipt.receipt_number}</dd></div>
            <div><dt>Date</dt><dd>{formatTransactionDate(receipt.created_at)}</dd></div>
            <div><dt>Staff</dt><dd>{receipt.staff_name}</dd></div>
            <div><dt>Medicine</dt><dd>{receipt.medicine_name}</dd></div>
            <div><dt>Quantity dispensed</dt><dd>{formatPieces(receipt.quantity)}</dd></div>
            <div><dt>Remaining stock</dt><dd>{formatPieces(receipt.stock_after)}</dd></div>
          </dl>
          <p className="receipt-no-prices mt-5">This receipt records the item and quantity only. No prices are recorded.</p>
        </section>
      )}

      <section className="inventory-panel mt-7 rounded-2xl border p-5 sm:p-7" aria-labelledby="inventory-history-title">
        <div className="inventory-history-heading">
          <h2 className="inventory-section-title" id="inventory-history-title">Recent inventory activity</h2>
          <button
            className="inventory-refresh"
            type="button"
            onClick={refreshActivity}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
        {loading ? (
          <p className="inventory-empty mt-4" role="status">Loading inventory activity...</p>
        ) : transactions.length === 0 ? (
          <p className="inventory-empty mt-4" role="status">No inventory transactions recorded yet.</p>
        ) : (
          <div className="inventory-history-list mt-4">
            {transactions.map(transaction => (
              <article className="inventory-history-item" key={transaction.id}>
                <div>
                  <strong>{transaction.transaction_type === "dispensing" ? "Dispensed" : "Restocked"}: {transaction.medicine_name}</strong>
                  <p>
                    Quantity: {formatPieces(transaction.quantity)} · Stock: {formatPieces(transaction.stock_before)} → {formatPieces(transaction.stock_after)}
                    <br />
                    {formatTransactionDate(transaction.created_at)} · {transaction.staff_name}
                  </p>
                </div>
                {transaction.transaction_type === "dispensing" && (
                  <button
                    className="receipt-view-button"
                    type="button"
                    disabled={loadingReceiptId === transaction.id}
                    onClick={() => showReceipt(transaction.id)}
                  >
                    {loadingReceiptId === transaction.id ? "Loading receipt..." : "View receipt"}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Inventory;
