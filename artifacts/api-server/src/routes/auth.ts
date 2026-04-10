import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

// POST /login — verify admin credentials using raw SQL
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ detail: "Username and password are required" });
    return;
  }

  try {
    // Raw SQL query with parameterized inputs to prevent SQL injection
    const result = await pool.query(
      "SELECT id, username FROM admin WHERE username = $1 AND password = $2",
      [username, password]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ detail: "Invalid username or password" });
      return;
    }

    res.json({
      success: true,
      message: "Login successful",
      username: result.rows[0].username,
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ detail: "Internal server error" });
  }
});

export default router;
