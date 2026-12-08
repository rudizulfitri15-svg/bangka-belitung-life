const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;
const players = new Map();

app.use(express.static("public"));
app.get("/health", (_req, res) => res.json({ ok: true, players: players.size }));

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function snapshot() {
  return Object.fromEntries([...players.entries()].map(([id, p]) => [id, p]));
}

io.on("connection", socket => {
  socket.on("join", rawName => {
    const name = String(rawName || "Pemain").trim().slice(0, 18) || "Pemain";
    const colors = ["#ff8a65", "#64b5f6", "#81c784", "#ba68c8", "#ffd54f", "#4db6ac"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    players.set(socket.id, { id: socket.id, name, x: 420 + Math.random() * 100, y: 300 + Math.random() * 80, color, direction: "down" });
    socket.emit("welcome", { id: socket.id, players: snapshot() });
    socket.broadcast.emit("playerJoined", players.get(socket.id));
    io.emit("count", players.size);
  });

  socket.on("move", data => {
    const p = players.get(socket.id);
    if (!p || !data) return;
    p.x = clamp(Number(data.x) || p.x, 28, 1172);
    p.y = clamp(Number(data.y) || p.y, 28, 772);
    if (["up", "down", "left", "right"].includes(data.direction)) p.direction = data.direction;
    socket.broadcast.emit("playerMoved", p);
  });

  socket.on("chat", raw => {
    const p = players.get(socket.id);
    if (!p) return;
    const message = String(raw || "").trim().slice(0, 180);
    if (!message) return;
    io.emit("chat", { name: p.name, message, id: socket.id, time: Date.now() });
  });

  socket.on("disconnect", () => {
    if (players.delete(socket.id)) {
      io.emit("playerLeft", socket.id);
      io.emit("count", players.size);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`Bangka Belitung Life berjalan di port ${PORT}`));
