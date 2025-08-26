// src/firebase.js
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, update, set, runTransaction, onDisconnect } from "firebase/database";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCyK8c8MkceMZwArM0MzjJ_9FP-wdbcAHI",
  authDomain: "trivia-game-79e1b.firebaseapp.com",
  databaseURL: "https://trivia-game-79e1b-default-rtdb.firebaseio.com",
  projectId: "trivia-game-79e1b",
  storageBucket: "trivia-game-79e1b.firebasestorage.app",
  messagingSenderId: "916985314831",
  appId: "1:916985314831:web:6772df7f55235f58876d7a",
  measurementId: "G-N4H2MW1CY7"
};

const app   = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

// анонимный вход (гость)
export const authReady = signInAnonymously(auth);

// реэкспорт утилит БД
export { ref, set, update, onValue, runTransaction, onDisconnect };
