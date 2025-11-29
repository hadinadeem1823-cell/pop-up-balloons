import React, { useState, useEffect, useCallback } from 'react';
import { 
    Target, 
    Heart, 
    Zap, 
    XCircle, 
    CheckCircle,
    Trophy, 
    LogOut,
    Award 
} from 'lucide-react'; 
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore'; 
// ⚠️ Ensure 'auth' and 'db' are correctly exported for actual saving
import { auth, db } from '../firebase'; 

// --- Configuration ---
const MAX_LIVES = 3;
const MAX_LEVELS = 10; 
const INITIAL_LEVEL = 1;
const BASE_SCORE_PER_POP = 15; // Increased score for challenging timing
const BALLOON_COUNT = 9; // Grid of 3x3

const COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Cyan', 'Magenta']; // More colors added

// --- Utility Functions ---
const getRandom = (array) => array[Math.floor(Math.random() * array.length)];

// Function to calculate difficulty factors
const getDifficulty = (level) => {
    // 💡 Color Change Speed (Interval in milliseconds)
    // Level 1: 1000ms (1 second)
    // Level 10: 200ms (Very fast)
    const BASE_INTERVAL = 700;
    const MIN_INTERVAL = 100;
    
    // Decrease interval time as level increases
    const intervalReduction = (level - 1) * ((BASE_INTERVAL - MIN_INTERVAL) / (MAX_LEVELS - 1));
    const colorChangeInterval = Math.max(MIN_INTERVAL, BASE_INTERVAL - intervalReduction);
    
    return { colorChangeInterval };
};

// Function to generate balloons for a level
const generateBalloons = () => {
    return Array.from({ length: BALLOON_COUNT }, (_, index) => ({
        id: index,
        // Start with a random color
        currentColor: getRandom(COLORS), 
        popped: false,
    }));
};

// --- Game Component ---

export default function Game() {
    const nav = useNavigate();
    
    const [level, setLevel] = useState(INITIAL_LEVEL);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(MAX_LIVES);
    const [targetColor, setTargetColor] = useState(getRandom(COLORS));
    const [balloons, setBalloons] = useState(generateBalloons());
    const [gameState, setGameState] = useState('playing'); 
    const [message, setMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // --- Core Logic: Start/Reset Level ---
    const startLevel = useCallback((newLevel) => {
        if (newLevel > MAX_LEVELS) {
            setGameState('game-won');
            setMessage(`CONGRATULATIONS! You beat all ${MAX_LEVELS} levels!`);
            // Save score data
            return;
        }

        setLevel(newLevel);
        setGameState('playing');
        
        const newTargetColor = getRandom(COLORS);
        setTargetColor(newTargetColor);
        // Reset balloons with new initial colors
        setBalloons(generateBalloons()); 
        
        setMessage(`Level ${newLevel} Started! Pop the **${newTargetColor}** balloon.`);

    }, [score]); 

    // Initial Level Start on mount
    useEffect(() => {
        if (gameState === 'playing' && level === INITIAL_LEVEL) {
            startLevel(INITIAL_LEVEL);
        }
    }, [startLevel, gameState, level]);


    // 💡 NEW LOGIC: Effect for Dynamic Color Change based on Level Difficulty
    useEffect(() => {
        if (gameState !== 'playing') return;
        
        const { colorChangeInterval } = getDifficulty(level);
        
        const intervalId = setInterval(() => {
            // Pick one random balloon to change its color
            setBalloons(prevBalloons => {
                // Ensure we have at least one target balloon
                let targetBalloonFound = false;
                
                // If there are less than 2 target balloons, force one to be the target
                if (prevBalloons.filter(b => b.currentColor === targetColor && !b.popped).length < 2) {
                    const nonTargetBalloons = prevBalloons.filter(b => b.currentColor !== targetColor && !b.popped);
                    if (nonTargetBalloons.length > 0) {
                        const randomBalloonToChange = getRandom(nonTargetBalloons);
                        return prevBalloons.map(b => 
                            b.id === randomBalloonToChange.id ? { ...b, currentColor: targetColor } : b
                        );
                    }
                }

                // Normal color rotation: Change one random balloon's color
                const randomIndex = Math.floor(Math.random() * BALLOON_COUNT);
                
                return prevBalloons.map((b, index) => {
                    if (index === randomIndex) {
                        const newColor = getRandom(COLORS);
                        return { ...b, currentColor: newColor };
                    }
                    return b;
                });
            });

        }, colorChangeInterval);

        // Cleanup interval on unmount or state change
        return () => clearInterval(intervalId);
    }, [level, gameState, targetColor]);


    // --- Core Logic: Handle Balloon Click ---
    const handlePopBalloon = (id, clickedColor) => {
        if (gameState !== 'playing') return;

        // The balloon must be the target color AT THE MOMENT OF CLICK
        const isTarget = clickedColor === targetColor;

        // 1. Update Balloon State (Pop it visually)
        setBalloons(prev => prev.map(b => (b.id === id ? { ...b, popped: true } : b)));
        
        // 2. Game Logic
        if (isTarget) {
            // Correct Hit
            const points = BASE_SCORE_PER_POP * level;
            setScore(s => s + points);
            setMessage(`+${points} POINTS! Excellent timing!`);

            // Check for level completion (e.g., pop 5 target balloons to clear a level)
            const targetPopsNeeded = 5; 
            const totalTargetPops = score / BASE_SCORE_PER_POP; 

            if (totalTargetPops >= targetPopsNeeded * level) { // Difficulty increases target pops needed
                setGameState('level-complete');
                setMessage(`LEVEL ${level} CLEARED! Total Score: ${score + points}`);
                setTimeout(() => startLevel(level + 1), 2000);
            }
        } else {
            // Incorrect Hit
            setLives(l => l - 1);
            setMessage(`WRONG COLOR! You popped a ${clickedColor} balloon. -1 Life.`);

            // Check for Game Over
            if (lives <= 1) {
                setGameState('game-over');
                setMessage(`GAME OVER! Final Score: ${score}.`);
                // Save final score
            }
        }
    };
    
    // --- Firestore Logic: Save Score (Skipped for brevity, but remains the same) ---
    const saveGameData = async (finalScore, finalLevel) => {
        const user = auth.currentUser;
        if (!user || isSaving) return;

        setIsSaving(true);
        try {
            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, {
                bestScore: finalScore, 
                lastLevel: finalLevel,
                lastPlayed: new Date().toISOString(),
            });
        } catch (error) {
            console.error("Error saving game data:", error);
        } finally {
            setIsSaving(false);
        }
    };


    // --- UI/Rendering Components ---

    const Balloon = ({ id, currentColor, popped }) => {
        // 💡 ADVANCED BALLOON STYLE: No movement, focused on color transition
        const baseColor = currentColor.toLowerCase();

        return (
            <div
                key={id}
                onClick={() => handlePopBalloon(id, currentColor)}
                className={`
                    w-20 h-24 rounded-t-full shadow-2xl cursor-pointer 
                    flex items-center justify-center text-white text-xs font-bold
                    transition-all duration-300 ease-in-out
                    ${popped ? 'opacity-0 scale-0' : 'opacity-100 scale-100'}
                    ${gameState !== 'playing' ? 'pointer-events-none' : ''}
                    balloon-3d-look
                `}
                style={{ 
                    backgroundColor: baseColor,
                    // Use CSS Variable for color transition effect
                    transitionProperty: 'background-color, transform, opacity', 
                }}
            >
                <div className="absolute top-[90%] left-1/2 transform -translate-x-1/2 w-2 h-2 bg-gray-500 rounded-full z-10"></div>
                <div className="absolute top-[95%] left-1/2 transform -translate-x-1/2 w-[1px] h-[50px] bg-gray-400"></div>
            </div>
        );
    };

    // --- JSX Render ---
    
    const GameMessage = () => {
        // (Game Over, Level Complete, Game Won rendering remains the same)
        if (gameState === 'game-over') {
            return (
                <div className="bg-red-800/90 border-4 border-red-500 p-8 rounded-xl text-center shadow-2xl animate-pulse">
                    <XCircle className="w-16 h-16 text-red-300 mx-auto mb-4" />
                    <h2 className="text-4xl font-extrabold text-white">GAME OVER!</h2>
                    <p className="text-xl mt-2 text-red-200">Final Score: **{score}**</p>
                    <button
                        onClick={() => nav('/dashboard')}
                        className="mt-6 py-3 px-8 bg-white text-red-700 font-bold rounded-full hover:bg-gray-100 transition shadow-md"
                    >
                        Go to Dashboard
                    </button>
                </div>
            );
        }
        
        if (gameState === 'level-complete') {
            return (
                <div className="bg-green-800/90 border-4 border-green-500 p-8 rounded-xl text-center shadow-2xl animate-pulse">
                    <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
                    <h2 className="text-4xl font-extrabold text-white">LEVEL {level} CLEARED!</h2>
                    <p className="text-xl mt-2 text-green-200">Starting next level shortly...</p>
                </div>
            );
        }

        if (gameState === 'game-won') {
            return (
                <div className="bg-yellow-800/90 border-4 border-yellow-500 p-8 rounded-xl text-center shadow-2xl">
                    <Award className="w-16 h-16 text-yellow-300 mx-auto mb-4 animate-bounce" />
                    <h2 className="text-4xl font-extrabold text-white">🏆 YOU WON THE GAME! 🏆</h2>
                    <p className="text-xl mt-2 text-yellow-200">Final Score: **{score}**</p>
                    <button
                        onClick={() => nav('/dashboard')}
                        className="mt-6 py-3 px-8 bg-white text-yellow-700 font-bold rounded-full hover:bg-gray-100 transition shadow-md"
                    >
                        View High Score
                    </button>
                </div>
            );
        }
        
        return null; 
    };


    return (
        <div className="min-h-screen bg-gray-900 flex flex-col relative overflow-hidden">
            
            {/* Custom CSS for 3D Balloon Look (No floating animation needed now) */}
            <style>
                {`
                .balloon-3d-look {
                    border-radius: 50% 50% 40% 40% / 60% 60% 40% 40%;
                    box-shadow: 
                        inset -5px -5px 10px rgba(0,0,0,0.3), 
                        inset 5px 5px 10px rgba(255,255,255,0.4); 
                }
                `}
            </style>

            {/* Top Game HUD (Heads-Up Display) */}
            <header className="sticky top-0 z-10 p-4 md:p-6 bg-gray-800/90 backdrop-blur-sm shadow-xl flex justify-between items-center border-b-2 border-indigo-600">
                
                {/* 1. Score & Level */}
                <div className="flex items-center space-x-6 text-white">
                    <div className="flex items-center">
                        <Zap className="w-6 h-6 text-yellow-400 mr-2" />
                        <span className="text-xl font-bold uppercase">Level: {level} / {MAX_LEVELS}</span>
                    </div>
                    <div className="flex items-center">
                        <Trophy className="w-6 h-6 text-green-400 mr-2" />
                        <span className="text-xl font-bold">Score: {score}</span>
                    </div>
                </div>

                {/* 2. Target Color */}
                <div className="bg-indigo-700/80 p-3 rounded-xl shadow-lg border border-indigo-400 flex items-center transform scale-105">
                    <Target className="w-6 h-6 text-white mr-3" />
                    <span className="text-lg md:text-2xl font-extrabold text-white">
                        Target: <span className={`font-mono px-2 rounded-md`} style={{ backgroundColor: targetColor.toLowerCase(), color: targetColor === 'Yellow' ? 'black' : 'white' }}>
                            {targetColor.toUpperCase()}
                        </span>
                    </span>
                </div>

                {/* 3. Lives & Exit */}
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1">
                        {[...Array(MAX_LIVES)].map((_, i) => (
                            <Heart 
                                key={i} 
                                className={`w-6 h-6 transition-colors duration-300 ${i < lives ? 'text-red-500 fill-red-500' : 'text-gray-600'}`} 
                            />
                        ))}
                    </div>
                    <button
                        onClick={() => nav('/dashboard')}
                        className="py-2 px-4 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition duration-300 text-sm font-medium"
                    >
                        <LogOut className="w-4 h-4 inline-block mr-1"/> Exit
                    </button>
                </div>
            </header>

            {/* Game Area */}
            <main className="flex-1 relative w-full overflow-hidden bg-gray-900 flex items-center justify-center">
                
                {/* Global Message Overlay */}
                {message && gameState === 'playing' && (
                    <div 
                        className={`absolute top-20 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-full text-white font-semibold shadow-2xl transition-all duration-500 z-20 
                        ${message.includes('POINTS') ? 'bg-green-600' : 'bg-red-600'}`}
                    >
                        {message}
                    </div>
                )}

                {/* Modal Overlay for Game Over / Level Complete / Game Won */}
                {(gameState !== 'playing') && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
                        <GameMessage />
                    </div>
                )}

                {/* Balloon Grid Rendering Area */}
                <div className="grid grid-cols-3 gap-6 p-10 bg-gray-800/50 rounded-xl shadow-2xl">
                    {balloons.map(b => !b.popped && (
                        <Balloon 
                            key={b.id} 
                            {...b} 
                        />
                    ))}
                </div>
                
            </main>
        </div>
    );
}