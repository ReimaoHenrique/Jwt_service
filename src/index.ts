import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { withAccelerate } from "@prisma/extension-accelerate";
import cors from "cors";

const app = express();
const prisma = new PrismaClient().$extends(withAccelerate());

// Middlewares
app.use(express.json());
app.use(cors());

// Rota de teste
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "API funcionando!" });
});

// Rota para listar usuários
app.get("/api/users", async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany();
    res.status(200).json(users);
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    res.status(500).json({ error: "Erro ao buscar usuários" });
  }
});

export default app;
