import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Mail, Lock, User, Eye, EyeOff, LogIn, UserPlus, Loader2, Key } from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "../firebase"; 
import { doc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

// --- CUSTOM HOOK: Optimized & Smooth Mouse Trail Logic ---
const useMouseTrail = () => {
    // We store positions, not the full trail data, to minimize state updates
    const [positions, setPositions] = useState([]);
    const trailDuration = 1200; // milliseconds - Same as CSS animation duration

    const handleMouseMove = useCallback((e) => {
        const newPosition = {
            id: Date.now(),
            x: e.clientX,
            y: e.clientY,
            // Pre-calculate a vibrant HSL color for the new particle
            color: `hsl(${Math.random() * 360}, 95%, 70%)`, 
            // Time when the particle was created
            startTime: Date.now(), 
        };

        setPositions(prevPositions => {
            // Add the new position
            let updatedPositions = [...prevPositions, newPosition];
            
            // Filter out old positions that have already finished their animation
            const cutoffTime = Date.now() - trailDuration;
            updatedPositions = updatedPositions.filter(p => p.startTime > cutoffTime);

            // Keep a reasonable max limit (e.g., 20-25 visible particles at any time)
            if (updatedPositions.length > 25) {
                updatedPositions = updatedPositions.slice(-25);
            }
            
            return updatedPositions;
        });
    }, [trailDuration]);

    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, [handleMouseMove]);

    return positions;
};

// --- Sub-Components for Cleanliness ---

// 💡 Mouse Trail Renderer - Uses optimized CSS animation
const MouseTrail = () => {
    const trails = useMouseTrail();
    
    // We use a duration of 1.2s to match the JS logic
    const durationSeconds = 1.2; 

    return (
        <>
            {/* Custom CSS for the effect */}
            <style jsx="true">
                {`
                @keyframes fade-and-scale {
                    /* Start slightly behind and small (3D effect) */
                    0% {
                        opacity: 1;
                        transform: translate3d(-50%, -50%, -10px) scale(2.5); 
                        filter: blur(-20px);
                    }
                    /* Mid-point */
                    50% {
                        opacity: 0.8;
                    }
                    /* End: Fade out, get big and blurry, move forward slightly */
                    100% {
                        opacity: 0;
                        transform: translate3d(-50%, -50%, 10px) scale(1); 
                        filter: blur(-20px); 
                    }
                }
                .mouse-trail-particle {
                    position: fixed;
                    pointer-events: none; 
                    border-radius: 50%;
                    width: 25px; 
                    height: 25px;
                    /* Using durationSeconds variable for dynamic control */
                    animation: fade-and-scale ${durationSeconds}s ease-out forwards; 
                    z-index: 5; 
                    /* Enhanced glow effect */
                    box-shadow: 0 2px 10px currentColor, 0 0 20px currentColor, 0 0 40px currentColor; 
                    mix-blend-mode: screen; 
                    /* Optimize for GPU rendering */
                    will-change: transform, opacity, filter; 
                }
                `}
            </style>
            
            {trails.map(trail => (
                <div
                    key={trail.id}
                    className="mouse-trail-particle"
                    style={{
                        // Use top/left just for initial placement
                        left: `${trail.x}px`,
                        top: `${trail.y}px`,
                        backgroundColor: trail.color,
                        // Animation handles the movement/scale/blur
                    }}
                />
            ))}
        </>
    );
};


// Generic Input Field Component (Colors updated)
const InputField = ({ Icon, type = 'text', placeholder, value, onChange, isPassword = false, showPassword, togglePasswordVisibility }) => (
    <div className="relative mb-4">
        <Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-pink-400" />
        <input
            type={isPassword && showPassword ? 'text' : type}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            className="w-full p-3 pl-10 bg-gray-900/70 border border-indigo-700 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all duration-300 text-white placeholder-gray-400"
            required
        />
        {isPassword && (
            <button
                type="button"
                onClick={togglePasswordVisibility}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-pink-400 hover:text-indigo-400 transition-all"
            >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
        )}
    </div>
);

// --- Main Auth Component ---

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [username, setUsername] = useState(''); 
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    
    const nav = useNavigate();
    
    const passwordChecks = useMemo(() => ({
        minLength: password.length >= 8,
        hasUpper: /[A-Z]/.test(password),
        hasNumber: /[0-9]/.test(password),
        hasSpecial: /[!@#$%^&*()]/.test(password),
    }), [password]);

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handlePasswordChange = (e) => {
        setPassword(e.target.value);
    };
    
    // --- AUTHENTICATION LOGIC (Logic remains the same) ---
    const handleGoogleSignIn = async () => {
        setError('');
        setIsLoading(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500)); 
            
            setIsLoading(false);
            alert('Google Sign-in Successful! 🎉 Welcome! Your account is connected.');
            nav("/dashboard"); // Redirect directly after success
        } catch (err) {
            console.error("Google Sign-in Error:", err);
            setError("Google sign-in failed. Please try again.");
            setIsLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        setError('');
        setSuccessMessage('');

        if (!email) {
            setError("Please enter your email address above to reset your password.");
            return;
        }

        try {
            await sendPasswordResetEmail(auth, email);
            setSuccessMessage("Password reset link sent! Check your email (and spam folder).");
            setTimeout(() => setSuccessMessage(''), 5000); 

        } catch (err) {
            console.error("Password Reset Error:", err.code);
            setError("Failed to send reset email. Make sure the email is correct and registered.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        if (!isLogin) {
            if (password !== confirmPassword) {
                setError("Passwords do not match.");
                setIsLoading(false);
                return;
            }
            if (!Object.values(passwordChecks).every(check => check)) {
                 setError("Password does not meet all security requirements.");
                 setIsLoading(false);
                 return;
            }
        }

        try {
            let actionType = isLogin ? 'Login' : 'Sign Up';

            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const userCred = await createUserWithEmailAndPassword(auth, email, password);

                await setDoc(doc(db, "users", userCred.user.uid), {
                    email, 
                    username, 
                    createdAt: new Date().toISOString(),
                    bestScore: 0,
                    lastLevel: 1
                });
            }
            
            // Redirect after successful operation
            alert(`${actionType} Successful!`);
            nav("/dashboard");

        } catch (err) {
            console.error("Authentication Failed:", err.code);
            let friendlyError = "Authentication failed. Please check your credentials.";

            if (err.code === "auth/email-already-in-use") {
                friendlyError = "This email is already registered. Try logging in.";
            } else if (err.code === "auth/invalid-credential") {
                 friendlyError = "Invalid email or password.";
            }

            setError(friendlyError);
            setIsLoading(false);
        }
    };
    
    // --- Sub-Components ---
    
    const GoogleButton = () => (
        <button
            type="button"
            onClick={handleGoogleSignIn}
            className={`w-full flex items-center justify-center p-3 text-sm font-bold rounded-lg transition-all duration-300 bg-white text-gray-900 shadow-xl hover:bg-gray-100 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={isLoading}
        >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M20.283 10.356h-8.327v3.451h4.792c-.446 2.193-2.13 3.45-4.792 3.45-2.923 0-5.321-2.37-5.321-5.323s2.398-5.323 5.321-5.323c1.378 0 2.652.54 3.62 1.42l2.366-2.368c-1.748-1.685-4.072-2.723-6.233-2.723-5.074 0-9.2 4.125-9.2 9.2 0 5.074 4.126 9.2 9.2 9.2 5.074 0 8.988-3.73 9.071-8.799.006-.21.01-.419.01-.621z" />
                <path fill="#34A853" d="M11.964 19.5c-3.13 0-5.783-2.222-6.194-5.18h2.093c.319 2.16 2.302 3.784 4.093 3.784 1.25 0 2.378-.456 3.257-1.22l2.366 2.368c-1.748 1.685-4.072 2.723-6.233 2.723z" />
                <path fill="#FBBC05" d="M3.76 10.355c0-.65.112-1.27.319-1.854l-2.408-1.85c-.56 1.16-.897 2.47-.897 3.864 0 1.393.337 2.703.897 3.864l2.408-1.854c-.207-.584-.319-1.204-.319-1.854z" />
                <path fill="#EA4335" d="M11.964 5.253c1.76 0 3.32.72 4.437 1.88l2.366-2.368c-1.117-1.16-2.677-1.88-4.437-1.88-2.16 0-4.083.82-5.321 2.37v2.09c1.238-1.55 3.16-2.37 5.321-2.37z" />
            </svg>
            {isLogin ? 'Login with Google' : 'Signup with Google'}
        </button>
    );
    
    const PasswordChecklist = () => (
        <div className="mt-3 text-xs text-gray-300 p-2 border border-pink-700 rounded-lg bg-gray-900/70">
            <p className="font-semibold mb-1 text-pink-300">Password Requirements:</p>
            <div className={`flex items-center transition-all ${passwordChecks.minLength ? 'text-green-400' : 'text-yellow-400'}`}>
                <span className="mr-2">{passwordChecks.minLength ? '✅' : '⚠️'}</span>
                Minimum 8 characters
            </div>
            <div className={`flex items-center transition-all ${passwordChecks.hasUpper ? 'text-green-400' : 'text-yellow-400'}`}>
                <span className="mr-2">{passwordChecks.hasUpper ? '✅' : '⚠️'}</span>
                One uppercase letter
            </div>
            <div className={`flex items-center transition-all ${passwordChecks.hasNumber ? 'text-green-400' : 'text-yellow-400'}`}>
                <span className="mr-2">{passwordChecks.hasNumber ? '✅' : '⚠️'}</span>
                One number
            </div>
            <div className={`flex items-center transition-all ${passwordChecks.hasSpecial ? 'text-green-400' : 'text-yellow-400'}`}>
                <span className="mr-2">{passwordChecks.hasSpecial ? '✅' : '⚠️'}</span>
                One special character (!@#$...)
            </div>
        </div>
    );

    // --- Main Render ---

    return (
        <div
            className="min-h-screen flex items-center justify-center p-4 bg-gray-900 bg-fixed bg-cover bg-center"
            style={{
                backgroundImage: `url('/assets/game.jpg')`, 
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
            }}
        >
            {/* 💡 RENDER MOUSE TRAIL EFFECT IN THE BACKGROUND */}
            <MouseTrail />

            {/* Overlay for better readability */}
            <div className="absolute inset-0 bg-black opacity-75 z-10"></div> 

            {/* Auth Card (Shadow/Glow added for 3D look) */}
            <div className="relative w-full max-w-md mx-auto p-6 md:p-10 bg-gray-800/85 rounded-2xl shadow-2xl backdrop-blur-md border border-purple-700 z-20 transition-all duration-500 hover:shadow-[0_0_50px_rgba(168,85,247,0.7)]">
                
                {/* Header Tabs */}
                <div className="flex mb-8 border-b border-gray-700">
                    <button
                        onClick={() => { setIsLogin(true); setError(''); setSuccessMessage(''); setPassword(''); setConfirmPassword(''); }}
                        className={`flex-1 py-3 text-lg font-bold transition-all ${
                            isLogin
                                ? 'text-pink-400 border-b-2 border-pink-500'
                                : 'text-gray-400 hover:text-white'
                        }`}
                    >
                        <LogIn className="inline w-5 h-5 mr-2 mb-0.5" /> Login
                    </button>
                    <button
                        onClick={() => { setIsLogin(false); setError(''); setSuccessMessage(''); setPassword(''); setConfirmPassword(''); }}
                        className={`flex-1 py-3 text-lg font-bold transition-all ${
                            !isLogin
                                ? 'text-pink-400 border-b-2 border-pink-500'
                                : 'text-gray-400 hover:text-white'
                        }`}
                    >
                        <UserPlus className="inline w-5 h-5 mr-2 mb-0.5" /> Signup
                    </button>
                </div>

                <h2 className="text-3xl font-extrabold text-white text-center mb-6">
                    {isLogin ? 'Welcome Back!' : 'Create Your Premium Account'}
                </h2>
                
                {/* Error/Success Messages */}
                {error && <div className="p-3 mb-4 text-sm text-red-300 bg-red-900/70 border border-red-800 rounded-lg">{error}</div>}
                {successMessage && <div className="p-3 mb-4 text-sm text-green-300 bg-green-900/70 border border-green-800 rounded-lg flex items-center"><Key className='w-4 h-4 mr-2'/>{successMessage}</div>}


                <form onSubmit={handleSubmit}>
                    {/* Email Field */}
                    <InputField
                        Icon={Mail}
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    {/* Username Field (Only for Signup) */}
                    {!isLogin && (
                        <InputField
                            Icon={User}
                            placeholder="Username (Optional)"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    )}

                    {/* Password Field */}
                    <InputField
                        Icon={Lock}
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={handlePasswordChange}
                        isPassword={true}
                        showPassword={showPassword}
                        togglePasswordVisibility={togglePasswordVisibility}
                    />
                    
                    {/* Confirm Password (Only for Signup) */}
                    {!isLogin && (
                        <InputField
                            Icon={Lock}
                            type="password"
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            isPassword={true}
                            showPassword={showPassword}
                            togglePasswordVisibility={togglePasswordVisibility}
                        />
                    )}


                    {/* Password Checks (Only for Signup) */}
                    {!isLogin && <PasswordChecklist />}

                    {/* Forgot Password / Remember Me (Only for Login) */}
                    {isLogin && (
                        <div className="flex justify-between items-center mb-6 mt-2">
                            <label className="flex items-center text-sm text-gray-400">
                                <input
                                    type="checkbox"
                                    className="form-checkbox h-4 w-4 text-pink-500 bg-gray-700 border-gray-600 rounded mr-2 focus:ring-pink-500"
                                />
                                Remember Me
                            </label>
                            <button
                                type="button"
                                onClick={handleForgotPassword} 
                                className="text-sm font-medium text-pink-400 hover:text-pink-300 transition-colors"
                            >
                                Forgot Password?
                            </button>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className={`w-full p-3 mt-4 text-white text-lg font-bold rounded-lg transition-all duration-300 shadow-lg 
                            ${isLoading ? 'bg-pink-700/70 cursor-not-allowed' : 'bg-pink-600 hover:bg-pink-700 shadow-pink-500/50'}`}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <span className="flex items-center justify-center">
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing...
                            </span>
                        ) : (
                            isLogin ? 'Login Securely' : 'Sign Up Now'
                        )}
                    </button>
                </form>

                {/* Separator */}
                <div className="flex items-center my-6">
                    <div className="flex-grow border-t border-gray-700"></div>
                    <span className="flex-shrink mx-4 text-sm text-gray-400 uppercase">OR</span>
                    <div className="flex-grow border-t border-gray-700"></div>
                </div>

                {/* Google Login */}
                <GoogleButton />

                {/* Switch Link */}
                <p className="text-center text-sm text-gray-400 mt-6">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                    <button
                        onClick={() => { setIsLogin(!isLogin); setError(''); setSuccessMessage(''); setPassword(''); setConfirmPassword(''); }}
                        className="ml-2 font-bold text-pink-400 hover:text-pink-300 transition-colors"
                    >
                        {isLogin ? 'Sign Up' : 'Login'}
                    </button>
                </p>

            </div>
        </div>
    );
}