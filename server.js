const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// ==========================
// UPLOADS FOLDER
// ==========================

if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "uploads")
  )
);

// ==========================
// HTTP SERVER + SOCKET
// ==========================

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

// ==========================
// DATABASE
// ==========================

mongoose.connect(
  process.env.MONGO_URI
)
.then(() => {
  console.log("MongoDB Connected ✅");
})
.catch(err => {
  console.log(err);
});

// ==========================
// MULTER
// ==========================

const storage =
multer.diskStorage({

  destination: (
    req,
    file,
    cb
  ) => {

    cb(
      null,
      "uploads/"
    );

  },

  filename: (
    req,
    file,
    cb
  ) => {

    cb(
      null,
      Date.now() +
      path.extname(
        file.originalname
      )
    );

  }

});

const upload =
multer({ storage });

// ==========================
// USER MODEL
// ==========================

const UserSchema =
new mongoose.Schema({

  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    unique: true,
    required: true
  },

  password: {
    type: String,
    required: true
  },

  bio: {
    type: String,
    default: ""
  },

  profilePic: {
    type: String,
    default: ""
  },

  skillsOffered: {
    type: [String],
    default: []
  },

  skillsWanted: {
    type: [String],
    default: []
  },

  isOnline: {
    type: Boolean,
    default: false
  }

},
{
  timestamps: true
});

// ==========================
// MESSAGE MODEL
// ==========================

const MessageSchema =
new mongoose.Schema({

  senderId: String,

  receiverId: String,

  message: {
    type: String,
    default: ""
  },

  image: {
    type: String,
    default: ""
  }

},
{
  timestamps: true
});

const User =
mongoose.model(
  "User",
  UserSchema
);

const Message =
mongoose.model(
  "Message",
  MessageSchema
);
// ==========================
// POST MODEL
// ==========================

const PostSchema = new mongoose.Schema({
  userId: String,

  userName: String,

  userProfilePic: {
    type: String,
    default: ""
  },

  text: {
    type: String,
    default: ""
  },

  image: {
    type: String,
    default: ""
  }

}, {
  timestamps: true
});

const Post = mongoose.model(
  "Post",
  PostSchema
);
// ==========================
// AUTH MIDDLEWARE
// ==========================

const auth = (
  req,
  res,
  next
) => {

  const header =
  req.headers.authorization;

  if (!header) {

    return res.status(401)
    .json({
      message:
      "No token provided"
    });

  }

  const token =
  header.split(" ")[1];

  try {

    const decoded =
    jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user =
    decoded;

    next();

  }

  catch (err) {

    return res.status(401)
    .json({
      message:
      "Invalid token"
    });

  }

};

// ==========================
// REGISTER
// ==========================

app.post(
  "/register",
  async (req, res) => {

    try {

      const {
        name,
        email,
        password
      } = req.body;

      if (
        !name ||
        !email ||
        !password
      ) {

        return res
        .status(400)
        .json({
          message:
          "All fields required"
        });

      }

      const existing =
      await User.findOne({
        email
      });

      if (existing) {

        return res
        .status(400)
        .json({
          message:
          "User already exists"
        });

      }

      const hash =
      await bcrypt.hash(
        password,
        10
      );

      const user =
      await User.create({

        name,
        email,
        password: hash

      });

      const userData =
      user.toObject();

      delete userData.password;

      res.json({

        success: true,
        user: userData

      });

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// LOGIN
// ==========================

app.post(
  "/login",
  async (req, res) => {

    try {

      const {
        email,
        password
      } = req.body;

      const user =
      await User.findOne({
        email
      });

      if (!user) {

        return res
        .status(400)
        .json({
          message:
          "User not found"
        });

      }

      const match =
      await bcrypt.compare(
        password,
        user.password
      );

      if (!match) {

        return res
        .status(400)
        .json({
          message:
          "Wrong password"
        });

      }

      const token =
      jwt.sign(

        {
          id: user._id
        },

        process.env.JWT_SECRET,

        {
          expiresIn: "7d"
        }

      );

      const userData =
      user.toObject();

      delete userData.password;

      res.json({

        token,
        user: userData

      });

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// CURRENT USER
// ==========================

app.get(
  "/me",
  auth,
  async (
    req,
    res
  ) => {

    try {

      const user =
      await User
      .findById(
        req.user.id
      )
      .select(
        "-password"
      );

      if (!user) {

        return res
        .status(404)
        .json({
          message:
          "User not found"
        });

      }

      res.json(user);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);
// ==========================
// UPDATE PROFILE
// ==========================

app.post(
  "/update-profile",
  auth,
  upload.single("profilePic"),
  async (req, res) => {

    try {

      const updates = {};

      if (req.body.bio !== undefined) {
        updates.bio = req.body.bio;
      }

      if (req.body.skillsOffered) {
        updates.skillsOffered =
        JSON.parse(
          req.body.skillsOffered
        );
      }

      if (req.body.skillsWanted) {
        updates.skillsWanted =
        JSON.parse(
          req.body.skillsWanted
        );
      }

      if (req.file) {

        updates.profilePic =
        "/uploads/" +
        req.file.filename;

      }

      const user =
      await User.findByIdAndUpdate(

        req.user.id,

        updates,

        {
          new: true
        }

      ).select("-password");

      res.json(user);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// GET ALL USERS
// ==========================

app.get(
  "/users",
  auth,
  async (req, res) => {

    try {

      const users =
      await User.find({

        _id: {
          $ne: req.user.id
        }

      })
      .select("-password");

      res.json(users);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// MATCHES
// ==========================

app.get(
  "/matches",
  auth,
  async (req, res) => {

    try {

      const currentUser =
      await User.findById(
        req.user.id
      );

      const matches =
      await User.find({

        _id: {
          $ne:
          currentUser._id
        },

        skillsOffered: {
          $in:
          currentUser.skillsWanted
        },

        skillsWanted: {
          $in:
          currentUser.skillsOffered
        }

      })
      .select("-password");

      res.json(matches);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// SEND MESSAGE API
// ==========================

app.post(
  "/send-message",
  auth,
  upload.single("image"),
  async (req, res) => {

    try {

      const {
        receiverId,
        message
      } = req.body;

      const newMsg =
      await Message.create({

        senderId:
        req.user.id,

        receiverId,

        message:
        message || "",

        image:
        req.file
        ? "/uploads/" +
          req.file.filename
        : ""

      });

      res.json(newMsg);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);

// ==========================
// GET CHAT
// ==========================

app.get(
  "/messages/:id",
  auth,
  async (req, res) => {

    try {

      const messages =
      await Message.find({

        $or: [

          {
            senderId:
            req.user.id,

            receiverId:
            req.params.id
          },

          {
            senderId:
            req.params.id,

            receiverId:
            req.user.id
          }

        ]

      })
      .sort({
        createdAt: 1
      });

      res.json(messages);

    }

    catch (err) {

      res.status(500)
      .json({
        error:
        err.message
      });

    }

  }
);
// ==========================
// CREATE POST
// ==========================

app.post(
  "/posts",
  auth,
  upload.single("image"),
  async (req, res) => {

    try {

      const user =
      await User.findById(req.user.id);

      const post =
      await Post.create({

        userId: user._id,

        userName: user.name,

        userProfilePic:
        user.profilePic || "",

        text:
        req.body.text || "",

        image:
        req.file
        ? "/uploads/" + req.file.filename
        : ""

      });

      res.json(post);

    }

    catch(err){

      res.status(500).json({
        error: err.message
      });

    }

  }
);
// ==========================
// GET FEED
// ==========================

app.get(
  "/posts",
  auth,
  async (req,res)=>{

    try{

      const posts =
      await Post.find()
      .sort({createdAt:-1});

      res.json(posts);

    }

    catch(err){

      res.status(500).json({
        error:err.message
      });

    }

  }
);
// ==========================
// USER POSTS
// ==========================

app.get(
  "/user-posts/:id",
  auth,
  async (req,res)=>{

    try{

      const posts =
      await Post.find({
        userId:req.params.id
      })
      .sort({createdAt:-1});

      res.json(posts);

    }

    catch(err){

      res.status(500).json({
        error:err.message
      });

    }

  }
);
// ==========================
// SOCKET.IO
// ==========================

let onlineUsers = {};

io.on(
  "connection",
  socket => {

    console.log(
      "Socket Connected:",
      socket.id
    );

    // ======================
    // USER JOIN
    // ======================

    socket.on(
      "join",
      async userId => {

        onlineUsers[userId] =
        socket.id;

        try {

          await User
          .findByIdAndUpdate(
            userId,
            {
              isOnline: true
            }
          );

        } catch(err) {
          console.log(err);
        }

        io.emit(
          "onlineUsers",
          onlineUsers
        );

      }
    );

    // ======================
    // SEND MESSAGE
    // 
    socket.on("receiveMessage", message => {

  if(message.senderId === userId){
    return;
  }

  if(
    currentChatUser &&
    (
      message.senderId === currentChatUser ||
      message.receiverId === currentChatUser
    )
  ){
    addMessage(message);
  }

});

    // ======================
    // DISCONNECT
    // ======================

    socket.on(
      "disconnect",
      async () => {

        try {

          for (
            let userId
            in onlineUsers
          ) {

            if (

              onlineUsers[
                userId
              ] === socket.id

            ) {

              delete onlineUsers[
                userId
              ];

              await User
              .findByIdAndUpdate(
                userId,
                {
                  isOnline:false
                }
              );

            }

          }

          io.emit(
            "onlineUsers",
            onlineUsers
          );

          console.log(
            "Disconnected:",
            socket.id
          );

        }

        catch(err){

          console.log(err);

        }

      }
    );

  }
);

// ==========================
// HOME ROUTE
// ==========================

app.get("/", (req, res) => {

  res.send(
    "SkillX Backend Running 🚀"
  );

});

// ==========================
// START SERVER
// ==========================

const PORT =
process.env.PORT || 5000;

server.listen(
  PORT,
  () => {

    console.log(
      `Server running on port ${PORT} 🚀`
    );

  }
);