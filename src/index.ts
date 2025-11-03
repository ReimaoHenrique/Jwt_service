import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { withAccelerate } from "@prisma/extension-accelerate";
import cors from "cors";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { authMiddleware, AuthRequest } from "./middlewares/auth";
import { roleMiddleware } from "./middlewares/role";

const app = express();
const prisma = new PrismaClient().$extends(withAccelerate());
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined");
}

// Middlewares
app.use(express.json());
app.use(cors());

// Rota de teste
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "API funcionando!" });
});

// Rota de login
app.post("/api/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.password || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: '1h',
    });

    res.json({ token });
  } catch (error) {
    console.error("Erro ao fazer login:", error);
    res.status(500).json({ error: "Erro ao fazer login" });
  }
});

// Rota para criar usuários
app.post("/api/users", authMiddleware, roleMiddleware(['OWNER']), async (req: AuthRequest, res: Response) => {
  const { email, password, name, companyId, role } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);

  try {
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        company: { connect: { id: companyId } },
        role,
      },
    });
    res.status(201).json(newUser);
  } catch (error) {
    console.error("Erro ao criar usuário:", error);
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

// Rota para listar usuários
app.get("/api/users", authMiddleware, roleMiddleware(['OWNER', 'COLLABORATOR']), async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany();
    res.status(200).json(users);
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    res.status(500).json({ error: "Erro ao buscar usuários" });
  }
});

// Rota para deletar usuários
app.delete("/api/users/:id", authMiddleware, roleMiddleware(['OWNER']), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    await prisma.user.delete({ where: { id: parseInt(id) } });
    res.status(204).send();
  } catch (error) {
    console.error("Erro ao deletar usuário:", error);
    res.status(500).json({ error: "Erro ao deletar usuário" });
  }
});

export default app;
