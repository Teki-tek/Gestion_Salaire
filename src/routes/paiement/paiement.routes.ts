import express, { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { TextesApplication } from '../../enums/textes.enum';
import jwt from 'jsonwebtoken';

const router = express.Router();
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

// Lister tous les paiements
router.get('/', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const utilisateur = (req as any).utilisateur;
    let whereClause: any = {};

    if (utilisateur.role !== 'SUPER_ADMIN') {
      // Pour les autres rôles, filtrer par entreprise de l'utilisateur
      // On doit récupérer l'entrepriseId via les relations
      const utilisateurData = await prisma.utilisateur.findUnique({
        where: { id: utilisateur.id },
        select: { entrepriseId: true }
      });
      if (!utilisateurData) {
        return res.status(404).json({ message: 'Utilisateur non trouvé.' });
      }
      whereClause = {
        bulletin: {
          employe: {
            entrepriseId: utilisateurData.entrepriseId
          }
        }
      };
    }

    const paiements = await prisma.paiement.findMany({
      where: whereClause,
      include: {
        bulletin: {
          include: {
            employe: {
              select: { nomComplet: true }
            }
          }
        }
      },
      orderBy: { datePaiement: 'desc' }
    });

    // Formater les données pour le frontend
    const paiementsFormates = paiements.map(paiement => ({
      id: paiement.id,
      bulletinId: paiement.bulletinId,
      montant: paiement.montant,
      modePaiement: paiement.modePaiement,
      datePaiement: paiement.datePaiement.toISOString().split('T')[0], // Format YYYY-MM-DD
      employeNom: paiement.bulletin.employe.nomComplet
    }));

    return res.json(paiementsFormates);
  } catch (error) {
    console.error('Erreur paiement:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Enregistrer un paiement
router.post('/', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { bulletinId, montant, modePaiement } = req.body;
    // Ajoute la logique métier pour enregistrer le paiement et mettre à jour le statut du bulletin
    // Exemple simplifié :
    const paiement = await prisma.paiement.create({
      data: { bulletinId, montant, modePaiement }
    });
    await prisma.bulletin.update({
      where: { id: bulletinId },
      data: { statut: 'PAYE' }
    });
    return res.status(201).json({ message: 'Paiement enregistré.', paiement });
  } catch (error) {
    console.error('Erreur paiement:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Récupérer les paiements par bulletinId
router.get('/:bulletinId', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.bulletinId);
    const paiements = await prisma.paiement.findMany({ where: { bulletinId } });
    return res.json(paiements);
  } catch (error) {
    console.error('Erreur paiement:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
