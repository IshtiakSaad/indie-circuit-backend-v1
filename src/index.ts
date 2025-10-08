import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const PORT = process.env.PORT || 5000;
const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());









app.post("/users", async (req, res) => {
  try {
    // Receives user data (JSON) from the frontend.
    const { id, name, email, role, field } = req.body; 

    //Checks if all required fields are present:
    if (!id || !name || !email || !role || !field) {
      return res.status(400).json({ error: "All fields are required" });
    }


    // Then checks if a user with the same id already exists:
    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }


    // If the user doesn’t exist, it creates a new one:
    const newUser = await prisma.user.upsert({
        where: { id },
        update: {}, // do nothing if exists
        create: { id, name, email, role, field },
    });

    res.status(201).json(newUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});











app.get("/users/:id", async (req, res) => {
  try {
    // Fetches a single user by their 'unique id'
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id } });
    
    
    // Returns the user object if found
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});






// Update Profile
app.patch("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, field } = req.body;

    // Nothing to update
    if (!name && !role && !field) {
      return res.status(400).json({ error: "Nothing to update" });
    }

    // Update only the provided fields
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(field && { field }),
      },
    });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error(error);
    if (error.code === "P2025") { // Prisma error for record not found
      return res.status(404).json({ error: "User not found" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
});







app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
