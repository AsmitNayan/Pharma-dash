import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

// GET /dashboard/summary — aggregated statistics using raw SQL
router.get("/dashboard/summary", async (req, res) => {
  try {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);
    const thirtyDaysStr = thirtyDaysLater.toISOString().split("T")[0];

    // Total medicines count
    const totalResult = await pool.query(
      "SELECT COUNT(*) AS count FROM medicines"
    );

    // Low stock count: quantity < 10 and not expired
    const lowStockResult = await pool.query(
      "SELECT COUNT(*) AS count FROM medicines WHERE quantity < 10 AND expiry_date >= $1",
      [today]
    );

    // Expiring soon count: within next 30 days but not expired
    const expiringSoonResult = await pool.query(
      "SELECT COUNT(*) AS count FROM medicines WHERE expiry_date >= $1 AND expiry_date <= $2",
      [today, thirtyDaysStr]
    );

    // Expired count
    const expiredResult = await pool.query(
      "SELECT COUNT(*) AS count FROM medicines WHERE expiry_date < $1",
      [today]
    );

    // Total sales revenue today
    const salesTodayResult = await pool.query(
      "SELECT COALESCE(SUM(total_price), 0) AS total FROM sales WHERE sale_date::DATE = $1",
      [today]
    );

    // Total sales count
    const salesCountResult = await pool.query(
      "SELECT COUNT(*) AS count FROM sales"
    );

    res.json({
      total_medicines: parseInt(totalResult.rows[0].count),
      low_stock_count: parseInt(lowStockResult.rows[0].count),
      expiring_soon_count: parseInt(expiringSoonResult.rows[0].count),
      expired_count: parseInt(expiredResult.rows[0].count),
      total_sales_today: parseFloat(salesTodayResult.rows[0].total),
      total_sales_count: parseInt(salesCountResult.rows[0].count),
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard summary error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

export default router;
