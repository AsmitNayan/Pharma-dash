import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

// Helper to compute status for a medicine row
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

// GET /medicines — fetch all medicines, optional ?search= filter
router.get("/medicines", async (req, res) => {
  const search = req.query.search as string | undefined;

  try {
    let result;
    if (search && search.trim()) {
      // Raw SQL with ILIKE for case-insensitive search
      result = await pool.query(
        "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines WHERE name ILIKE $1 ORDER BY name",
        [`%${search.trim()}%`]
      );
    } else {
      result = await pool.query(
        "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines ORDER BY name"
      );
    }

    const medicines = result.rows.map((row) => ({
      ...row,
      price: parseFloat(row.price),
      expiry_date: row.expiry_date instanceof Date
        ? row.expiry_date.toISOString().split("T")[0]
        : String(row.expiry_date),
      status: computeStatus(row.quantity, row.expiry_date),
    }));

    res.json(medicines);
  } catch (err) {
    req.log.error({ err }, "Get medicines error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

// POST /medicines — insert new medicine
router.post("/medicines", async (req, res) => {
  const { name, price, quantity, expiry_date } = req.body;

  if (!name || price === undefined || quantity === undefined || !expiry_date) {
    res.status(400).json({ detail: "All fields are required" });
    return;
  }

  try {
    const result = await pool.query(
      "INSERT INTO medicines (name, price, quantity, expiry_date) VALUES ($1, $2, $3, $4) RETURNING medicine_id, name, price, quantity, expiry_date",
      [name, price, quantity, expiry_date]
    );

    const row = result.rows[0];
    res.status(201).json({
      ...row,
      price: parseFloat(row.price),
      expiry_date: row.expiry_date instanceof Date
        ? row.expiry_date.toISOString().split("T")[0]
        : String(row.expiry_date),
      status: computeStatus(row.quantity, row.expiry_date),
    });
  } catch (err) {
    req.log.error({ err }, "Create medicine error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

// GET /medicines/:id — fetch single medicine
router.get("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ detail: "Invalid medicine ID" });
    return;
  }

  try {
    const result = await pool.query(
      "SELECT medicine_id, name, price, quantity, expiry_date FROM medicines WHERE medicine_id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ detail: "Medicine not found" });
      return;
    }

    const row = result.rows[0];
    res.json({
      ...row,
      price: parseFloat(row.price),
      expiry_date: row.expiry_date instanceof Date
        ? row.expiry_date.toISOString().split("T")[0]
        : String(row.expiry_date),
      status: computeStatus(row.quantity, row.expiry_date),
    });
  } catch (err) {
    req.log.error({ err }, "Get medicine error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

// PUT /medicines/:id — update medicine
router.put("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ detail: "Invalid medicine ID" });
    return;
  }

  const { name, price, quantity, expiry_date } = req.body;

  // Build dynamic update query with only provided fields
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIdx = 1;

  if (name !== undefined) { updates.push(`name = $${paramIdx++}`); values.push(name); }
  if (price !== undefined) { updates.push(`price = $${paramIdx++}`); values.push(price); }
  if (quantity !== undefined) { updates.push(`quantity = $${paramIdx++}`); values.push(quantity); }
  if (expiry_date !== undefined) { updates.push(`expiry_date = $${paramIdx++}`); values.push(expiry_date); }

  if (updates.length === 0) {
    res.status(400).json({ detail: "No fields to update" });
    return;
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE medicines SET ${updates.join(", ")} WHERE medicine_id = $${paramIdx} RETURNING medicine_id, name, price, quantity, expiry_date`,
      values
    );

    if (result.rows.length === 0) {
      res.status(404).json({ detail: "Medicine not found" });
      return;
    }

    const row = result.rows[0];
    res.json({
      ...row,
      price: parseFloat(row.price),
      expiry_date: row.expiry_date instanceof Date
        ? row.expiry_date.toISOString().split("T")[0]
        : String(row.expiry_date),
      status: computeStatus(row.quantity, row.expiry_date),
    });
  } catch (err) {
    req.log.error({ err }, "Update medicine error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

// DELETE /medicines/:id — delete medicine
router.delete("/medicines/:id", async (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ detail: "Invalid medicine ID" });
    return;
  }

  try {
    const result = await pool.query(
      "DELETE FROM medicines WHERE medicine_id = $1 RETURNING medicine_id",
      [id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ detail: "Medicine not found" });
      return;
    }

    res.json({ success: true, message: "Medicine deleted successfully" });
  } catch (err) {
    req.log.error({ err }, "Delete medicine error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

export default router;
