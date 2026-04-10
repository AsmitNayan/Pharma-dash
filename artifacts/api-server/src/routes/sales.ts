import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

// POST /sales — create a sale and deduct stock using a transaction
router.post("/sales", async (req, res) => {
  const { medicine_id, quantity_sold } = req.body;

  if (!medicine_id || !quantity_sold || quantity_sold <= 0) {
    res.status(400).json({ detail: "Valid medicine_id and quantity_sold are required" });
    return;
  }

  // Use a database client for transaction control
  const client = await pool.connect();

  try {
    // BEGIN transaction
    await client.query("BEGIN");

    // Check current stock with raw SQL
    const stockResult = await client.query(
      "SELECT medicine_id, name, price, quantity FROM medicines WHERE medicine_id = $1",
      [medicine_id]
    );

    if (stockResult.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ detail: "Medicine not found" });
      return;
    }

    const medicine = stockResult.rows[0];

    if (medicine.quantity < quantity_sold) {
      await client.query("ROLLBACK");
      res.status(400).json({
        detail: `Insufficient stock. Available: ${medicine.quantity}, Requested: ${quantity_sold}`,
      });
      return;
    }

    // Calculate total price
    const total_price = parseFloat(medicine.price) * quantity_sold;

    // Deduct stock
    await client.query(
      "UPDATE medicines SET quantity = quantity - $1 WHERE medicine_id = $2",
      [quantity_sold, medicine_id]
    );

    // Insert sale record
    const saleResult = await client.query(
      "INSERT INTO sales (medicine_id, quantity_sold, total_price) VALUES ($1, $2, $3) RETURNING sale_id, medicine_id, quantity_sold, total_price, sale_date",
      [medicine_id, quantity_sold, total_price]
    );

    // COMMIT transaction
    await client.query("COMMIT");

    const row = saleResult.rows[0];
    res.status(201).json({
      ...row,
      total_price: parseFloat(row.total_price),
      sale_date: row.sale_date instanceof Date
        ? row.sale_date.toISOString()
        : String(row.sale_date),
    });
  } catch (err) {
    // ROLLBACK on error
    await client.query("ROLLBACK");
    req.log.error({ err }, "Create sale error");
    res.status(500).json({ detail: "Internal server error" });
  } finally {
    client.release();
  }
});

// GET /sales — get recent sales with medicine name joined
router.get("/sales", async (req, res) => {
  try {
    // JOIN sales with medicines to get medicine name
    const result = await pool.query(
      `SELECT s.sale_id, m.name AS medicine_name, s.quantity_sold, s.total_price, s.sale_date
       FROM sales s
       JOIN medicines m ON s.medicine_id = m.medicine_id
       ORDER BY s.sale_date DESC
       LIMIT 100`
    );

    const sales = result.rows.map((row) => ({
      ...row,
      total_price: parseFloat(row.total_price),
      sale_date: row.sale_date instanceof Date
        ? row.sale_date.toISOString()
        : String(row.sale_date),
    }));

    res.json(sales);
  } catch (err) {
    req.log.error({ err }, "Get sales error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

export default router;
