// firebase-init.js — módulo único de inicialização (Firestore + Auth)
// Importado em <head> de index.html e login.html. Configure as chaves em firebase-config.js.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
    getFirestore, collection, addDoc, updateDoc, doc,
    onSnapshot, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
    getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const app = initializeApp(window.FIREBASE_CONFIG);

window.db   = getFirestore(app);
window.auth = getAuth(app);
window.fb     = { collection, addDoc, updateDoc, doc, onSnapshot, query, orderBy, serverTimestamp };
window.fbAuth = { signInWithEmailAndPassword, onAuthStateChanged, signOut };

window.dispatchEvent(new Event('firebase-ready'));
