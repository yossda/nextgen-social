import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, setDoc, getDoc, where, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDvqmcfoPJ7idWAuCLIgM16DjSjCr61fxk",
  authDomain: "nextgensocial-3c69f.firebaseapp.com",
  projectId: "nextgensocial-3c69f",
  storageBucket: "nextgensocial-3c69f.firebasestorage.app",
  messagingSenderId: "245985286646",
  appId: "1:245985286646:web:2440998dae8c193d5a0fd7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUsername = "";
let currentSnapData = null;
let stream;

// SEKTIONEN
window.showSection = (section) => {
    ["feed", "friends", "chat", "profile"].forEach(s => {
        document.getElementById(`section-${s}`).style.display = (s === section) ? 'block' : 'none';
    });
    if(section === 'profile') loadProfile();
    if(section === 'friends') loadFriendsData();
};

// AUTH
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        currentUsername = userDoc.exists() ? userDoc.data().username : "User";
        document.getElementById('app').style.display = 'block';
        document.getElementById('auth-container').style.display = 'none';
        loadFeed();
    } else {
        document.getElementById('app').style.display = 'none';
        document.getElementById('auth-container').style.display = 'flex';
    }
});

// POST ERSTELLEN MODAL
document.getElementById('btn-open-post-modal').onclick = () => document.getElementById('post-modal').style.display = 'flex';
document.getElementById('btn-close-post-modal').onclick = () => {
    document.getElementById('post-modal').style.display = 'none';
    currentSnapData = null;
    document.getElementById('snap-preview').innerHTML = "";
};

// KAMERA
document.getElementById('btn-open-camera').onclick = async () => {
    document.getElementById('camera-overlay').style.display = 'block';
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    document.getElementById('video').srcObject = stream;
};

document.getElementById('btn-take-photo').onclick = () => {
    const video = document.getElementById('video');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    currentSnapData = canvas.toDataURL('image/jpeg', 0.5);
    document.getElementById('snap-preview').innerHTML = `<img src="${currentSnapData}" style="width:100px; border-radius:10px;">`;
    stopCamera();
};

function stopCamera() {
    if(stream) stream.getTracks().forEach(t => t.stop());
    document.getElementById('camera-overlay').style.display = 'none';
}
document.getElementById('btn-close-camera').onclick = stopCamera;

// POSTEN
document.getElementById('btn-send-post').onclick = async () => {
    const text = document.getElementById('post-text').value;
    const privacy = document.getElementById('post-privacy').value;
    if(!text && !currentSnapData) return alert("Inhalt fehlt!");

    await addDoc(collection(db, "posts"), {
        username: currentUsername,
        text: text,
        image: currentSnapData,
        privacy: privacy,
        createdAt: serverTimestamp()
    });
    document.getElementById('btn-close-post-modal').click();
    document.getElementById('post-text').value = "";
};

// FEED & LÖSCHEN
function loadFeed() {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snap) => {
        const div = document.getElementById('feed');
        div.innerHTML = "";
        snap.forEach(d => {
            const data = d.data();
            if(data.privacy === "public" || data.username === currentUsername) {
                renderPost(div, d.id, data);
            }
        });
    });
}

function renderPost(container, id, data) {
    const isOwner = data.username === currentUsername;
    container.innerHTML += `
        <div class="post-card">
            <div class="post-header">
                <b>@${data.username}</b>
                ${isOwner ? `<button onclick="deletePost('${id}')" class="btn-del">🗑️</button>` : ''}
            </div>
            ${data.image ? `<img src="${data.image}">` : ''}
            <p>${data.text || ''}</p>
        </div>`;
}

window.deletePost = async (id) => {
    if(confirm("Beitrag löschen?")) await deleteDoc(doc(db, "posts", id));
};

// PROFIL
async function loadProfile() {
    document.getElementById('profile-name').innerText = "@" + currentUsername;
    
    // Freunde zählen
    const qF = query(collection(db, "friendships"), where("users", "array-contains", currentUsername), where("status", "==", "accepted"));
    onSnapshot(qF, (snap) => {
        document.getElementById('profile-friend-count').innerText = "Freunde: " + snap.size;
    });

    // Eigene Posts
    const qP = query(collection(db, "posts"), where("username", "==", currentUsername), orderBy("createdAt", "desc"));
    onSnapshot(qP, (snap) => {
        const div = document.getElementById('my-posts');
        div.innerHTML = "";
        snap.forEach(d => renderPost(div, d.id, d.data()));
    });
}

// NAVIGATION
document.getElementById('nav-feed').onclick = () => window.showSection('feed');
document.getElementById('nav-friends').onclick = () => window.showSection('friends');
document.getElementById('nav-profile').onclick = () => window.showSection('profile');

// (Restliche Freunde- & Chat-Logik wie vorher einfügen...)