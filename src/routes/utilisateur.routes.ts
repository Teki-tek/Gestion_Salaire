import express, { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { UtilisateurValidation } from '../validations/utilisateur.validation';
import { TextesApplication } from '../enums/textes.enum';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const utilisateurRepo = new UtilisateurRepository();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Middleware de vérification du rôle
function verifierRole(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    let utilisateur: any = null;
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (typeof decoded === 'object' && decoded && 'role' in decoded) {
          utilisateur = decoded;
        }
      } catch {
        return res.status(401).json({ message: TextesApplication.TOKEN_INVALIDE });
      }
    }
    if (!utilisateur || !roles.includes(utilisateur.role)) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }
    (req as any).utilisateur = utilisateur;
    next();
  };
}

// Lister les utilisateurs
router.get('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const utilisateur = (req as any).utilisateur;
    const entrepriseId = req.query.entrepriseId as string;

    let whereClause: any = {};

    if (utilisateur.role !== 'SUPER_ADMIN') {
      // Pour les admins, filtrer par leur entreprise
      whereClause.entrepriseId = utilisateur.entrepriseId;
    } else if (entrepriseId) {
      // Pour les super-admins, possibilité de filtrer par entreprise
      whereClause.entrepriseId = Number(entrepriseId);
    }

    const utilisateurs = await prisma.utilisateur.findMany({
      where: whereClause,
      include: {
        entreprise: {
          select: { nom: true }
        }
      },
      orderBy: { id: 'desc' }
    });

    // Formater les données pour le frontend
    const utilisateursFormates = utilisateurs.map(utilisateur => ({
      id: utilisateur.id,
      prenom: utilisateur.prenom,
      nom: utilisateur.nom,
      email: utilisateur.email,
      role: utilisateur.role,
      entrepriseId: utilisateur.entrepriseId,
      entrepriseNom: utilisateur.entreprise?.nom,
      dateCreation: new Date().toISOString() // Temporaire, à remplacer par le bon champ
    }));

    return res.json(utilisateursFormates);
  } catch (error) {
    console.error('Erreur utilisateurs:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Création utilisateur (pour dashboard)
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const validation = UtilisateurValidation.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ message: validation.error.issues[0].message });
    }
    const { prenom, nom, email, motDePasse, role, entrepriseId } = req.body;

    // Vérifier que l'utilisateur a le droit de créer dans cette entreprise
    const utilisateur = (req as any).utilisateur;
    const finalEntrepriseId = entrepriseId || utilisateur.entrepriseId;

    if (utilisateur.role !== 'SUPER_ADMIN' && finalEntrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    const utilisateurExistant = await utilisateurRepo.trouverParEmail(email);
    if (utilisateurExistant) {
      return res.status(400).json({ message: 'Email déjà utilisé.' });
    }

    const hash = await bcrypt.hash(motDePasse, 10);
    const nouvelUtilisateur = await utilisateurRepo.creerUtilisateur({
      prenom,
      nom,
      email,
      motDePasse: hash,
      role,
      entrepriseId: finalEntrepriseId
    });

    return res.status(201).json({ message: TextesApplication.UTILISATEUR_CREE, utilisateur: nouvelUtilisateur });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: TextesApplication.ERREUR_INSCRIPTION });
  }
});

// Modifier un utilisateur
router.put('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const utilisateurId = Number(req.params.id);
    const { prenom, nom, email, role, entrepriseId } = req.body;

    // Vérifier que l'utilisateur a le droit de modifier cet utilisateur
    const utilisateur = (req as any).utilisateur;
    const utilisateurAModifier = await utilisateurRepo.trouverParId(utilisateurId);

    if (!utilisateurAModifier) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    if (utilisateur.role !== 'SUPER_ADMIN' && utilisateurAModifier.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    // Vérifier que l'utilisateur a le droit sur la nouvelle entreprise (si changement)
    if (entrepriseId && utilisateur.role !== 'SUPER_ADMIN' && entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    const utilisateurModifie = await utilisateurRepo.mettreAJourUtilisateur(utilisateurId, {
      prenom,
      nom,
      email,
      role,
      entrepriseId
    });

    return res.status(200).json({ message: 'Utilisateur modifié.', utilisateur: utilisateurModifie });
  } catch (error) {
    console.error('Erreur modification utilisateur:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Supprimer un utilisateur
router.delete('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const utilisateurId = Number(req.params.id);

    // Vérifier que l'utilisateur a le droit de supprimer cet utilisateur
    const utilisateur = (req as any).utilisateur;
    const utilisateurASupprimer = await utilisateurRepo.trouverParId(utilisateurId);

    if (!utilisateurASupprimer) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    if (utilisateur.role !== 'SUPER_ADMIN' && utilisateurASupprimer.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    await utilisateurRepo.supprimerUtilisateur(utilisateurId);
    return res.status(200).json({ message: 'Utilisateur supprimé.' });
  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
