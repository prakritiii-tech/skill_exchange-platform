<!DOCTYPE html>
<html>
<head>
  <title>SkillX</title>

  <script src="https://cdn.socket.io/4.7.2/socket.io.min.js"></script>

  <style>
    body { font-family: Arial; margin:0; background:#f4f6f9; }

    .navbar {
      display:flex; justify-content:space-between;
      padding:15px 30px; background:#111; color:#fff;
    }

    .nav-links span { margin:0 10px; cursor:pointer; }

    .container { padding:20px; max-width:900px; margin:auto; }

    .section { display:none; }
    .active { display:block; }

    input, button {
      width:100%; padding:10px; margin:5px 0;
      border-radius:6px; border:1px solid #ccc;
    }

    button { background:#111; color:#fff; cursor:pointer; }

    .card {
      background:#fff; padding:10px; margin:10px 0;
      border-radius:8px; cursor:pointer; transition:0.2s;
    }
    .hero {
  text-align:center;
  margin-bottom:30px;
}

.hero h1 {
  font-size:32px;
}

.hero p {
  color:#555;
  max-width:600px;
  margin:auto;
}

/* SLIDER */
.slider {
  overflow:hidden;
  border-radius:10px;
  margin:20px 0;
}

.slides {
  display:flex;
  transition:0.5s;
}

.slides img {
  width:100%;
  height:300px;
  object-fit:cover;
}

/* USER SLIDER */
.user-slider {
  display:flex;
  overflow-x:auto;
  gap:10px;
  padding:10px 0;
}

.user-card {
  min-width:150px;
  background:#fff;
  border-radius:10px;
  padding:10px;
  text-align:center;
  box-shadow:0 2px 5px rgba(0,0,0,0.1);
}

.user-card img {
  width:80px;
  height:80px;
  border-radius:50%;
}

/* FOOTER */
footer {
  margin-top:40px;
  text-align:center;
  padding:15px;
  background:#111;
  color:#fff;
}

    .card:hover { transform:scale(1.02); }

    #chatBox {
      height:350px; overflow-y:auto;
      background:#fff; padding:10px;
      display:flex; flex-direction:column;
    }
    

    .msg {
      padding:8px; margin:5px;
      border-radius:8px; max-width:70%;
    }

    .me { background:#d1ffd6; align-self:flex-end; }
    .other { background:#e3f2fd; align-self:flex-start; }
  </style>
</head>

<body>

<div class="navbar">
  <b>SkillX 🚀</b>
  <div class="nav-links">
    <span onclick="show('home')">Home</span>
    <span onclick="show('matches')">Matches</span>
    <span onclick="show('chat')">Chat</span>
    <span onclick="show('profile')">Profile</span>
    <span onclick="show('auth')">Login</span>
  </div>
</div>

<div class="container">

<div id="home" class="section active">

  <!-- HERO -->
  <div class="hero">
    <h1>Welcome to SkillX 🚀</h1>
    <p>
      Learn new skills, connect with talented people, and grow together. 
      SkillX helps you exchange knowledge and build meaningful collaborations.
    </p>
  </div>

  <!-- IMAGE SLIDER -->
<div class="slider">
  <img id="sliderImage" src="https://picsum.photos/900/300?random=1">
</div>
  <!-- TOP USERS -->
  <h2>Top Users 🌟</h2>
  <div class="user-slider" id="userSlider">
    <!-- dynamic users -->
  </div>

  <!-- FOOTER -->
  <footer>
    <p>© 2026 SkillX | Learn • Share • Grow 🚀</p>
  </footer>

</div>
<div id="auth" class="section">
  <h3>Login</h3>
  <input id="loginEmail" placeholder="Email">
  <input id="loginPassword" type="password" placeholder="Password">
  <button onclick="login()">Login</button>

  <h3>Register</h3>
  <input id="name" placeholder="Name">
  <input id="email" placeholder="Email">
  <input id="password" type="password" placeholder="Password">
  <button onclick="register()">Register</button>
</div>

<div id="matches" class="section">
  <h2>Matches</h2>
  <button onclick="getMatches()">Load Matches</button>
  <div id="matchList"></div>
</div>

<div id="chat" class="section">
  <h2>Chat</h2>
  <input id="receiverId" placeholder="User ID">
  <input id="msg" placeholder="Type message...">
  <button onclick="sendMessage()">Send</button>
  <button onclick="loadMessages()">Load Old Messages</button>
  <div id="chatBox"></div>
</div>

<div id="profile" class="section">
  <h2>Profile</h2>
  <p id="userName"></p>
  <p id="userEmail"></p>

  <input id="offered" placeholder="Skills Offered">
  <input id="wanted" placeholder="Skills Wanted">
  <button onclick="updateSkills()">Update</button>
</div>

</div>

<script>
  // IMAGE SLIDER AUTO
let index = 0;

setInterval(() => {
  const slides = document.getElementById("slides");
  index = (index + 1) % 3;
  slides.style.transform = `translateX(-${index * 100}%)`;
}, 3000);
function loadTopUsers(){
  const users = [
    {name:"Aman", img:"https://i.pravatar.cc/100?img=1"},
    {name:"Riya", img:"https://i.pravatar.cc/100?img=2"},
    {name:"Rahul", img:"https://i.pravatar.cc/100?img=3"},
    {name:"Sneha", img:"https://i.pravatar.cc/100?img=4"}
  ];

  userSlider.innerHTML = "";

  users.forEach(u=>{
    userSlider.innerHTML += `
      <div class="user-card">
        <img src="${u.img}">
        <h4>${u.name}</h4>
      </div>
    `;
  });
}

// call on load
loadTopUsers();
const API = "http://localhost:5000";
const socket = io("http://localhost:5000");

// ================= ELEMENTS =================
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");

const receiverId = document.getElementById("receiverId");
const msg = document.getElementById("msg");

const chatBox = document.getElementById("chatBox");
const matchList = document.getElementById("matchList");

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");

const offered = document.getElementById("offered");
const wanted = document.getElementById("wanted");

// ================= STATE =================
let userId = localStorage.getItem("userId") || "";

// ================= UI =================
function show(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ================= AUTO LOGIN =================
window.onload = () => {
  if(localStorage.getItem("token")){
    show("profile");
    socket.emit("join", userId);
  }
};

// ================= REGISTER =================
async function register() {
  try {
    console.log(nameInput.value, emailInput.value, passwordInput.value);

    const res = await fetch(`${API}/register`, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({
        name: nameInput.value,
        email: emailInput.value,
        password: passwordInput.value
      })
    });

    const data = await res.json();
    if(!res.ok) throw new Error(data.message);

    alert("Registered Successfully ✅");

  } catch(e){
    alert(e.message);
  }
}

// ================= LOGIN =================
async function login() {
  const res = await fetch(`${API}/login`, {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({
      email: loginEmail.value,
      password: loginPassword.value
    })
  });

  const data = await res.json();

  if(!res.ok){
    alert(data.message);
    return;
  }

  localStorage.setItem("token", data.token);
  localStorage.setItem("userId", data.user._id);

  userId = data.user._id;

  userName.innerText = data.user.name;
  userEmail.innerText = data.user.email;

  socket.emit("join", userId);

  alert("Login successful 🎉");
}

// ================= MATCHES =================
async function getMatches() {
  const res = await fetch(`${API}/matches`, {
    headers:{
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });

  const data = await res.json();
  matchList.innerHTML = "";

  data.forEach(u=>{
    matchList.innerHTML += `
      <div class="card" onclick="selectUser('${u._id}')">
        <b>${u.name}</b><br>
        Offers: ${u.skillsOffered}<br>
        Wants: ${u.skillsWanted}
      </div>`;
  });
}

function selectUser(id){
  receiverId.value = id;
  show("chat");
}

// ================= CHAT =================
function sendMessage(){
  if(!msg.value) return;

  socket.emit("sendMessage", {
    senderId: userId,
    receiverId: receiverId.value,
    message: msg.value
  });

  msg.value = "";
}

socket.on("receiveMessage", addMessage);

function addMessage(m){
  const div = document.createElement("div");
  div.className = "msg " + (m.senderId === userId ? "me" : "other");
  div.innerText = m.message;

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

async function loadMessages(){
  const res = await fetch(`${API}/messages/${receiverId.value}`, {
    headers:{
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });

  const data = await res.json();
  chatBox.innerHTML = "";
  data.forEach(addMessage);
}

msg.addEventListener("keypress", (e)=>{
  if(e.key === "Enter") sendMessage();
});

// ================= PROFILE =================
async function updateSkills(){
  await fetch(`${API}/update-skills`,{
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`
    },
    body: JSON.stringify({
      skillsOffered: offered.value.split(','),
      skillsWanted: wanted.value.split(',')
    })
  });

  alert("Updated ✅");
}
</script>

</body>
</html>