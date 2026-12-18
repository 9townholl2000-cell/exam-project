import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const booksRef = collection(db, "books");
const fields = ["title", "author", "year", "genre"];

const bookForm = document.querySelector("#book-form");
const tableBody = document.querySelector("#books-table");
const messageEl = document.querySelector("#books-message");

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function readBook(source) {
  return {
    title: source.title.trim(),
    author: source.author.trim(),
    year: Number(source.year),
    genre: source.genre.trim(),
  };
}

function createButton(text, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.className = `h-8 px-3 mr-1 text-sm font-semibold rounded-lg cursor-pointer
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`;
  return button;
}

function renderRow(id, book) {
  const row = document.createElement("tr");
  row.className = "border-b border-accent";

  const cells = fields.map((field) => {
    const cell = document.createElement("td");
    cell.className = "py-2 pr-2";
    cell.textContent = book[field];
    row.append(cell);
    return cell;
  });

  const actions = document.createElement("td");
  actions.className = "py-2 whitespace-nowrap";
  const editBtn = createButton("Изменить", "text-primary border border-primary");
  const deleteBtn = createButton("Удалить", "text-danger border border-danger");
  actions.append(editBtn, deleteBtn);
  row.append(actions);

  editBtn.addEventListener("click", async () => {
    const inputs = row.querySelectorAll("input");

    // первый клик превращает ячейки в поля ввода, второй (✓) сохраняет
    if (inputs.length === 0) {
      cells.forEach((cell, i) => {
        const input = document.createElement("input");
        input.type = fields[i] === "year" ? "number" : "text";
        input.value = book[fields[i]];
        input.setAttribute("aria-label", fields[i]);
        input.className = "w-full h-8 px-2 border border-accent rounded-lg";
        cell.replaceChildren(input);
      });
      editBtn.textContent = "✓";
      editBtn.setAttribute("aria-label", "Сохранить");
      return;
    }

    const values = Object.fromEntries(
      fields.map((field, i) => [field, inputs[i].value]),
    );
    const updated = readBook(values);
    if (!updated.title || !updated.author || !updated.genre || !updated.year) {
      showMessage("Заполните все поля");
      return;
    }

    hideMessage();
    editBtn.disabled = true;
    try {
      await updateDoc(doc(db, "books", id), updated);
      row.replaceWith(renderRow(id, updated));
    } catch {
      showMessage("Не удалось сохранить изменения");
      editBtn.disabled = false;
    }
  });

  deleteBtn.addEventListener("click", async () => {
    if (!confirm(`Удалить книгу «${book.title}»?`)) return;
    hideMessage();
    try {
      await deleteDoc(doc(db, "books", id));
      row.remove();
    } catch {
      showMessage("Не удалось удалить книгу");
    }
  });

  return row;
}

async function loadBooks() {
  try {
    const snapshot = await getDocs(booksRef);
    tableBody.replaceChildren(
      ...snapshot.docs.map((bookDoc) => renderRow(bookDoc.id, bookDoc.data())),
    );
  } catch {
    showMessage("Не удалось загрузить список книг");
  }
}

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const book = readBook(Object.fromEntries(new FormData(bookForm)));
  const submitBtn = bookForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const ref = await addDoc(booksRef, book);
    tableBody.append(renderRow(ref.id, book));
    bookForm.reset();
  } catch {
    showMessage("Не удалось добавить книгу");
  } finally {
    submitBtn.disabled = false;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./index.html";
    return;
  }

  const userSnap = await getDoc(doc(db, "users", user.uid));
  if (!userSnap.exists() || userSnap.data().role !== "admin") {
    await signOut(auth);
    window.location.href = "./index.html";
    return;
  }

  loadBooks();
});
