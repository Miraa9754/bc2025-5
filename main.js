import http from "http";
import fs from "fs/promises";
import fsSync from "fs";
import path from "path";
import { Command } from "commander";
import superagent from "superagent";

// --- Командний рядок ---
const program = new Command();

program
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера")
  .requiredOption("-c, --cache <path>", "шлях до кешу");

program.parse(process.argv);
const options = program.opts();

// --- Створюємо теку кешу ---
await fs.mkdir(options.cache, { recursive: true });

// --- Сервер ---
const server = http.createServer(async (req, res) => {
  const code = req.url.slice(1); // наприклад, /200
  const filePath = path.join(options.cache, `${code}.jpg`);

  try {
    if (req.method === "GET") {
        if (fsSync.existsSync(filePath)) {
    const data = await fs.readFile(filePath);
    res.writeHead(200, { "Content-Type": "image/jpeg" });
    res.end(data);
  } else {
    try {
      const response = await superagent.get(`https://http.cat/${code}`);
      const image = response.body;
      await fs.writeFile(filePath, image);
      res.writeHead(200, { "Content-Type": "image/jpeg" });
      res.end(image);
    } catch (err) {
      res.writeHead(404);
      res.end("Not Found");
    }
  }

    } else if (req.method === "PUT") {
      // Записати файл у кеш
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      await fs.writeFile(filePath, body);
      res.writeHead(201);
      res.end("Created");

    } else if (req.method === "DELETE") {
      // Видалити файл з кешу
      if (fsSync.existsSync(filePath)) {
        await fs.unlink(filePath);
        res.writeHead(200);
        res.end("Deleted");
      } else {
        res.writeHead(404);
        res.end("File not found");
      }

    } else {
      // Якщо інший метод
      res.writeHead(405);
      res.end("Method Not Allowed");
    }

  } catch (err) {
    console.error("Server error:", err);
    res.writeHead(500);
    res.end("Server error");
  }
});

// --- Запуск сервера ---
server.listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});
