import { useState } from "react";
import Landing from "./components/Landing";
import MainPage from "./components/MainPage";
import TogetherPage from "./components/TogetherPage";
import WaveBuddy from "./components/WaveBuddy";
import type { Level } from "../../shared/types";

export default function App() {
  const [view, setView] = useState<"landing" | "main" | "together">("landing");
  const [level, setLevel] = useState<Level>("beginner");

  return (
    <div style={{ background: "#050510", minHeight: "100vh" }}>
      {view === "landing" && <Landing onStart={() => setView("main")} />}
      {view === "main" && (
        <MainPage
          level={level}
          setLevel={setLevel}
          onBack={() => setView("landing")}
          onTogether={() => setView("together")}
        />
      )}
      {view === "together" && <TogetherPage onBack={() => setView("main")} />}
      <WaveBuddy />
    </div>
  );
}
