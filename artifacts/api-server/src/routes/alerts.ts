import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

// Helper to compute status
function computeStatus(quantity: number, expiryDate: string): string {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(now.getDate() + 30);

  if (expiry < now) return "expired";
  if (quantity < 10) return "low_stock";
  if (expiry <= thirtyDaysFromNow) return "expiring_soon";
  return "normal";
}

function formatRow(row: Record<string, unknown>) {
  const expiryDate = row.expiry_date instanceof Date
    ? (row.expiry_date as Date).toISOString().split("T")[0]
    : String(row.expiry_date);
  return {
    ...row,
    price: parseFloat(row.price as string),
    expiry_date: expiryDate,
    status: computeStatus(row.quantity as number, expiryDate),
  };
}

// GET /alerts — return low stock and expiry medicines
router.get("/alerts", async (req, res) => {
  try {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);
    const thirtyDaysStr = thirtyDaysLater.toISOString().split("T")[0];

    // Low stock: quantity < 10 and not expired
    const lowStockResult = await pool.query(
      "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines WHERE quantity < 10 AND expiry_date >= $1 ORDER BY quantity ASC",
      [today]
    );

    // Expiring soon: within 30 days but not expired and not low stock
    const expiringSoonResult = await pool.query(
      "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines WHERE expiry_date >= $1 AND expiry_date <= $2 AND quantity >= 10 ORDER BY expiry_date ASC",
      [today, thirtyDaysStr]
    );

    // Expired: past expiry date
    const expiredResult = await pool.query(
      "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines WHERE expiry_date < $1 ORDER BY expiry_date DESC",
      [today]
    );

    res.json({
      low_stock: lowStockResult.rows.map(formatRow),
      expiring_soon: expiringSoonResult.rows.map(formatRow),
      expired: expiredResult.rows.map(formatRow),
    });
  } catch (err) {
    req.log.error({ err }, "Get alerts error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

export default router;
