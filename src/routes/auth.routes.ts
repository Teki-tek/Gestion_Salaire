import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { UtilisateurValidation } from '../validations/utilisateur.validation';
import { TextesApplication } from '../enums/textes.enum';

const router = express.Router();
const utilisateurRepo = new UtilisateurRepository();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Inscription
router.post('/inscription', async (req, res) => {
  try {
    const validation = UtilisateurValidation.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ message: validation.error.issues[0].message });
    }
    const { prenom, nom, email, motDePasse, role, entrepriseId } = req.body;
    const utilisateurExistant = await utilisateurRepo.trouverParEmail(email);
    if (utilisateurExistant) {
      return res.status(400).json({ message: 'Email déjà utilisé.' });
    }
    const hash = await bcrypt.hash(motDePasse, 10);
    const prismaRole = (role || '').toUpperCase();
    const nouvelUtilisateur = await utilisateurRepo.creerUtilisateur({ prenom, nom, email, motDePasse: hash, role: prismaRole, entrepriseId });
    return res.status(201).json({ message: TextesApplication.UTILISATEUR_CREE, utilisateur: nouvelUtilisateur });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: TextesApplication.ERREUR_INSCRIPTION });
  }
});

// Création utilisateur (pour dashboard)
router.post('/utilisateurs', async (req, res) => {
  try {
    const validation = UtilisateurValidation.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ message: validation.error.issues[0].message });
    }
    const { prenom, nom, email, motDePasse, role, entrepriseId } = req.body;
    const utilisateurExistant = await utilisateurRepo.trouverParEmail(email);
    if (utilisateurExistant) {
      return res.status(400).json({ message: 'Email déjà utilisé.' });
    }
    const hash = await bcrypt.hash(motDePasse, 10);
    const prismaRole = (role || '').toUpperCase();
    const nouvelUtilisateur = await utilisateurRepo.creerUtilisateur({ prenom, nom, email, motDePasse: hash, role: prismaRole, entrepriseId });
    return res.status(201).json({ message: TextesApplication.UTILISATEUR_CREE, utilisateur: nouvelUtilisateur });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: TextesApplication.ERREUR_INSCRIPTION });
  }
});

// Connexion
router.post('/connexion', async (req, res) => {
  try {
    const { email, motDePasse } = req.body;
    const utilisateur = await utilisateurRepo.trouverParEmail(email);
    if (!utilisateur) {
      return res.status(401).json({ message: TextesApplication.ERREUR_CONNEXION });
    }
    const match = await bcrypt.compare(motDePasse, utilisateur.motDePasse);
    if (!match) {
      return res.status(401).json({ message: TextesApplication.ERREUR_CONNEXION });
    }
    const token = jwt.sign(
      { id: utilisateur.id, role: utilisateur.role, entrepriseId: utilisateur.entrepriseId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    return res.status(200).json({ token, utilisateur });
  } catch (error) {
    console.error('Erreur lors de connexion:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
