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





// Get all users (optionally filter by role)
app.get("/users", async (req, res) => {
  try {
    const { role } = req.query; // optional query parameter

    const users = await prisma.user.findMany({
      where: role ? { role: role.toString() } : {},
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});









// Create a Slot (Mentor)
app.post("/slots", async (req, res) => {
  try {
    const { mentorId, startTime, endTime } = req.body;

    if (!mentorId || !startTime || !endTime) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const slot = await prisma.slot.create({
      data: {
        mentorId,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
      },
    });

    res.status(201).json(slot);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});




// Get All Slots for a Mentor
app.get("/slots/mentor/:mentorId", async (req, res) => {
  try {
    const { mentorId } = req.params;

    const slots = await prisma.slot.findMany({
      where: { mentorId },
      include: { booking: true },
      orderBy: { startTime: "asc" },
    });

    res.status(200).json(slots);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});




// Book a Slot (Mentee)
app.post("/bookings", async (req, res) => {
  try {
    const { slotId, menteeId } = req.body;

    if (!slotId || !menteeId) {
      return res.status(400).json({ error: "slotId and menteeId are required" });
    }

    // Check if the slot exists and is available
    const slot = await prisma.slot.findUnique({ where: { id: slotId } });
    if (!slot) return res.status(404).json({ error: "Slot not found" });
    if (slot.isBooked) return res.status(400).json({ error: "Slot already booked" });

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        slotId,
        menteeId,
      },
    });

    // Mark slot as booked
    await prisma.slot.update({
      where: { id: slotId },
      data: { isBooked: true },
    });

    res.status(201).json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});


// Get All Bookings for a Mentee
app.get("/bookings/:menteeId", async (req, res) => {
  try {
    const { menteeId } = req.params;

    const bookings = await prisma.booking.findMany({
      where: { menteeId },
      include: {
        slot: {
          include: {
            mentor: {
              select: { name: true, email: true, field: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});




// DELETE /slots/:id
app.delete("/slots/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the slot exists
    const slot = await prisma.slot.findUnique({ where: { id } });
    if (!slot) {
      return res.status(404).json({ error: "Slot not found" });
    }

    // Optional: Prevent deletion if already booked
    if (slot.isBooked) {
      return res.status(400).json({ error: "Cannot delete a booked slot" });
    }

    // Delete the slot
    await prisma.slot.delete({ where: { id } });

    res.json({ message: "Slot deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});



app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
