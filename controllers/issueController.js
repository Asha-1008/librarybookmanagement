import { pool } from "../db.js";

export const issueBook = async (req, res, next) => {
  try {
    const { book_id, user_id } = req.body;

    const [book] = await pool.query("SELECT available FROM books WHERE book_id = ?", [book_id]);
    if (!book.length || !book[0].available) {
      return res.status(400).json({ message: "Book not available" });
    }

    await pool.query(
      "INSERT INTO issued_books (book_id, user_id, issue_date, due_date) VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))",
      [book_id, user_id]
    );
    await pool.query("UPDATE books SET available = 0 WHERE book_id = ?", [book_id]);

    res.json({ message: "Book issued successfully" });
  } catch (error) {
    next(error);
  }
};

export const returnBook = async (req, res, next) => {
  try {
    const { book_id, user_id } = req.body;
    await pool.query("UPDATE issued_books SET return_date = NOW() WHERE book_id = ? AND user_id = ?", [
      book_id,
      user_id,
    ]);
    await pool.query("UPDATE books SET available = 1 WHERE book_id = ?", [book_id]);
    res.json({ message: "Book returned successfully" });
  } catch (error) {
    next(error);
  }
};
