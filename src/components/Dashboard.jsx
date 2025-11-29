import React, { useState, useEffect } from 'react';
import { 
    User, Trophy, Zap, Clock, RefreshCw, BookOpen, Play, LogOut,
    TrendingUp, TrendingDown, CheckCircle, Monitor, Loader2 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase'; // Import auth and db
import { signOut, onAuthStateChanged } from 'firebase/auth'; 
import { doc, getDoc } from 'firebase/firestore';

// 💡 FIX: Defined MAX_LEVELS here to resolve the ReferenceError.
const MAX_LEVELS = 10; 

// --- Utility Functions and Components ---
const formatLastPlayed = (dateString) => {
    if (!dateString) return "Never";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const StatItem = ({ label, value, Icon, color }) => (
    <div className="flex justify-between items-center py-2 border-b border-gray-700/50 last:border-b-0">
        <span className="flex items-center text-gray-300">
            <Icon className={`w-4 h-4 mr-2 ${color}`} /> {label}
        </span>
        <span className={`font-semibold text-white`}>
            {value}
        </span>
    </div>
);

const StatCard = ({ title, value, Icon, color }) => (
    <div className="bg-gray-800/70 p-6 rounded-xl shadow-2xl border border-gray-700/50 hover:bg-gray-700/80 transition-all duration-300 transform hover:scale-[1.02] cursor-pointer">
        <Icon className={`w-8 h-8 ${color} mb-3`} />
        <h3 className="text-sm uppercase tracking-wider text-gray-400">{title}</h3>
        <p className="text-3xl font-bold mt-1 text-white">
            {value}
        </p>
    </div>
);

const mockAiSummary = {
    correctHits: 95,
    reactionTime: "450ms",
    comparison: "improved", 
    suggestion: "Try focusing more on the upper-right area next time. You missed 3 blue balloons there.",
};


// --- Main Dashboard Component ---

export default function Dashboard() {
    const nav = useNavigate();
    const [userData, setUserData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // 💡 EFFECT TO FETCH USER DATA AND LISTEN FOR AUTH STATE CHANGES
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                // User is logged in, now fetch their latest data
                try {
                    const docRef = doc(db, "users", user.uid);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        setUserData({
                            email: user.email,
                            uid: user.uid,
                            ...docSnap.data()
                        });
                    } else {
                        // Fallback data if no Firestore record exists
                        setUserData({
                            email: user.email,
                            uid: user.uid,
                            lastPlayed: null, 
                            lastLevel: 1,
                            bestScore: 0,
                            currentUsername: user.email.split('@')[0], 
                        });
                    }
                } catch (error) {
                    console.error("Error fetching Firestore user data:", error);
                    setUserData(null);
                }
            } else {
                // User is signed out -> Redirect
                setUserData(null);
                nav('/'); 
            }
            setIsLoading(false);
        });

        return () => unsubscribe(); // Cleanup subscription on component unmount
    }, [nav]); 

    // Handle sign out
    const handleSignOut = async () => {
        try {
            setIsLoading(true);
            await signOut(auth);
            // Redirection is handled by onAuthStateChanged listener
        } catch (error) {
            console.error("Sign Out Error:", error);
            alert("Error signing out. Please try again.");
            setIsLoading(false);
        }
    };

    const handleStartGame = () => {
        nav('/game'); 
    };
    
    // Show Loading Screen
    if (isLoading || !userData) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
                <div className="flex flex-col items-center text-white">
                    <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mb-3" />
                    <p className="text-xl font-semibold">Loading Player Hub...</p>
                </div>
            </div>
        );
    }
    
    // Destructure required data from the actual state
    const { 
        email, 
        uid, 
        lastPlayed = null, 
        lastLevel = 1, 
        bestScore = 0, 
        currentUsername = email.split('@')[0] 
    } = userData;

    // --- Main Render ---

    return (
        <div 
            className="min-h-screen p-4 md:p-10 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white font-sans"
        >
            <div className="max-w-7xl mx-auto">
                
                {/* 1. Header and User Info (Premium Style) */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 pb-4 border-b border-pink-500/50">
                    <div className="flex items-center space-x-4 mb-4 md:mb-0 bg-gray-800/50 p-3 rounded-xl border border-indigo-500/50 shadow-lg">
                        <div className="w-14 h-14 bg-indigo-500 rounded-full flex items-center justify-center text-2xl font-bold border-4 border-yellow-400/80 shadow-inner">
                            {currentUsername[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="text-sm font-light text-purple-300 tracking-wider">Player ID: **{uid}**</p> 
                            <h1 className="text-3xl font-extrabold tracking-tight text-white">
                                **{currentUsername}**
                            </h1>
                        </div>
                    </div>
                    
                    <button
                        onClick={handleSignOut}
                        className="flex items-center py-2 px-6 bg-red-700 rounded-full font-bold uppercase text-sm hover:bg-red-800 transition duration-300 shadow-xl shadow-red-500/50 transform hover:scale-105"
                        disabled={isLoading}
                    >
                        <LogOut className="w-4 h-4 mr-2" /> Sign Out
                    </button>
                </header>

                {/* 2. Main Layout (Game Info Vertical Card & Stats Grid) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* LEFT COLUMN: Vertical Game Info Card */}
                    <div className="lg:col-span-1 bg-gray-800/80 p-6 rounded-2xl shadow-2xl border-t-4 border-indigo-400 h-fit">
                        <h2 className="text-2xl font-extrabold mb-4 flex items-center text-yellow-400">
                            <BookOpen className="w-6 h-6 mr-3" /> Game Manual
                        </h2>
                        
                        <div className="space-y-4 text-gray-300">
                            <p className="font-semibold text-lg text-white">Task: Color Reaction Test</p>
                            
                            <div className="bg-gray-700/50 p-3 rounded-lg border-l-4 border-purple-500">
                                <p className="font-medium text-purple-300 mb-1">How to Play:</p>
                                <ul className="list-disc list-inside text-sm ml-2 space-y-1">
                                    <li>Click the balloon that matches the **Target Color** in the HUD.</li>
                                    <li>Balloons change color rapidly.</li>
                                    <li>**Max 3 Chances** are allowed.</li>
                                </ul>
                            </div>
                            
                            <div className="bg-gray-700/50 p-3 rounded-lg border-l-4 border-green-500">
                                <p className="font-medium text-green-300 mb-1">Difficulty:</p>
                                <ul className="list-disc list-inside text-sm ml-2 space-y-1">
                                    <li>Color change speed increases with **Level**.</li>
                                    {/* 💡 MAX_LEVELS is used here */}
                                    <li>Game has **{MAX_LEVELS}** total levels.</li>
                                </ul>
                            </div>
                        </div>

                        {/* Start Game Button (Embedded) */}
                        <div className="mt-8">
                            <button
                                onClick={handleStartGame}
                                className="w-full py-3 px-6 text-xl font-bold text-white bg-green-500 rounded-xl shadow-xl shadow-green-500/40 hover:bg-green-600 transition duration-300 transform hover:scale-[1.03] flex items-center justify-center"
                            >
                                <Play className="w-6 h-6 mr-3" /> Start Game
                            </button>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Stats and Analysis */}
                    <div className="lg:col-span-2 space-y-8">
                        
                        {/* 2A. Core Stats Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            
                            <StatCard title="Best Score" value={bestScore.toLocaleString()} Icon={Trophy} color="text-yellow-400" />
                            <StatCard title="Last Level" value={`Level ${lastLevel}`} Icon={Zap} color="text-pink-400" />
                            <StatCard title="Last Played" value={formatLastPlayed(lastPlayed)} Icon={Clock} color="text-indigo-400" />
                        </div>

                        {/* 2B. AI Analysis / Player Performance Summary */}
                        <div className="bg-gray-800/80 p-6 rounded-2xl shadow-2xl border-l-4 border-r-4 border-purple-600">
                            <h2 className="text-2xl font-bold mb-5 flex items-center text-purple-400">
                                <Monitor className="w-6 h-6 mr-3" /> Player Performance Summary
                            </h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                
                                {/* Metrics Column */}
                                <div>
                                    <h4 className="text-lg font-semibold mb-3 text-indigo-300">Key Metrics (Last Session)</h4>
                                    <StatItem label="Correct Target Hits" value={mockAiSummary.correctHits} Icon={CheckCircle} color="text-green-500" />
                                    <StatItem label="Reaction Time" value={mockAiSummary.reactionTime} Icon={Zap} color="text-yellow-500" />
                                    <StatItem 
                                        label="Vs. Previous Session" 
                                        value={mockAiSummary.comparison === 'improved' ? 'Improved' : 'Worsened'} 
                                        Icon={mockAiSummary.comparison === 'improved' ? TrendingUp : TrendingDown} 
                                        color={mockAiSummary.comparison === 'improved' ? 'text-green-500' : 'text-red-500'}
                                    />
                                </div>

                                {/* Suggestion Column */}
                                <div>
                                    <h4 className="text-lg font-semibold mb-3 text-pink-300">AI-Generated Suggestion</h4>
                                    <div className="bg-gray-700/50 p-4 rounded-lg border border-pink-500/50 shadow-inner">
                                        <p className="italic text-gray-200 leading-relaxed">
                                            "{mockAiSummary.suggestion}"
                                        </p>
                                    </div>
                                    <div className="mt-4 flex items-center text-sm text-gray-400">
                                        <RefreshCw className='w-4 h-4 mr-2'/>
                                        Analyze your performance to improve your score!
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2C. Quick Action Button (Alternative placement) */}
                         <div className="mt-6 text-center lg:hidden">
                            <button
                                onClick={handleStartGame}
                                className="w-full py-3 px-12 text-xl font-bold text-white bg-green-500 rounded-xl shadow-xl shadow-green-500/40 hover:bg-green-600 transition duration-300 transform hover:scale-[1.03] flex items-center justify-center"
                            >
                                <Play className="w-6 h-6 mr-3" /> Play Now!
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}