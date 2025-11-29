// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyC3vOLYjZBtycVDCWt_ypboPVcD6Evjqgw",
    authDomain: "mini-hackathon-1fc1b.firebaseapp.com",
    projectId: "mini-hackathon-1fc1b",
    storageBucket: "mini-hackathon-1fc1b.firebasestorage.app",
    messagingSenderId: "166865316068",
    appId: "1:166865316068:web:8b4e977eaaddaa0bd7e4f1",
    measurementId: "G-B0BJG0VFSP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
