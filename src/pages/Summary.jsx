// src/pages/Summary.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Summary() {
  const navigate = useNavigate();
  const [levelData, setLevelData] = useState(null);

  useEffect(() => {
    // Get level data from localStorage
    const data = localStorage.getItem("levelData");
    if (data) {
      setLevelData(JSON.parse(data)); // Parse and set data to state
    } else {
      navigate("/login"); // Redirect if no level data is found (i.e., the user hasn't played yet)
    }
  }, [navigate]);

  if (!levelData) return <div>Loading...</div>; // Show loading message until data is retrieved

  return (
    <div className="p-6 bg-white rounded shadow-lg max-w-md mx-auto mt-10">
      <h2 className="text-2xl font-bold mb-4">Level {levelData.level} Summary</h2>
      <p className="text-lg">Hits: {levelData.hits}</p>
      <p className="text-lg">Misses: {levelData.misses}</p>
      <p className="text-lg">Avg Reaction Time: {levelData.avgReactionTime}s</p>
      <p className="text-lg">Score: {levelData.score}</p>

      <div className="mt-4">
        <button
          onClick={() => navigate("/game")} // Navigate back to the game
          className="px-4 py-2 bg-indigo-600 text-white rounded"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}
