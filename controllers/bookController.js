import { pool } from "../db.js";

export const getBooks = async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM books");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const addBook = async (req, res, next) => {
  try {
    const { title, author, genre } = req.body;
    await pool.query("INSERT INTO books (title, author, genre, available) VALUES (?, ?, ?, ?)", [
      title,
      author,
      genre,
      1,
    ]);
    res.status(201).json({ message: "Book added successfully" });
  } catch (error) {
    next(error);
  }
};

export const updateBook = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, author, genre } = req.body;
    await pool.query("UPDATE books SET title=?, author=?, genre=? WHERE book_id=?", [
      title,
      author,
      genre,
      id,
    ]);
    res.json({ message: "Book updated successfully" });
  } catch (error) {
    next(error);
  }
};

export const deleteBook = async (req, res, next) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM books WHERE book_id=?", [id]);
    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    next(error);
  }
};
