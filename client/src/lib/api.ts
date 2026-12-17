export async function askAI(message: string): Promise<string> {
  const res = await fetch("/.netlify/functions/groq-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  return data.reply || "No reply";
}

export async function getRoom(roomId: string) {
  const res = await fetch("/.netlify/functions/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "info", roomId }),
  });
  return res.json();
}

export async function joinRoom(roomId: string, name: string) {
  const res = await fetch("/.netlify/functions/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "join", roomId, name }),
  });
  return res.json();
}
