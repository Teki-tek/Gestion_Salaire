import express from 'express';
import { PrismaClient } from '@prisma/client';
import { TextesApplication } from '../../enums/textes.enum';
import { StatutEntreprise } from '../../enums/statut-entreprise.enum';

const router = express.Router();
const prisma = new PrismaClient();

// Middleware de vérification du rôle
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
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

// Dashboard Super-Admin : stats globales et demandes
router.get('/superadmin', verifierRole(['SUPER_ADMIN']), async (req, res) => {
  try {
    const totalEntreprises = await prisma.entreprise.count();
    const enAttente = await prisma.entreprise.count({ where: { statut: StatutEntreprise.EN_ATTENTE } });
    const approuvees = await prisma.entreprise.count({ where: { statut: StatutEntreprise.APPROUVEE } });
    const rejetees = await prisma.entreprise.count({ where: { statut: StatutEntreprise.REJETEE } });
    return res.json({ totalEntreprises, enAttente, approuvees, rejetees });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Dashboard Admin : stats entreprise
router.get('/admin/:entrepriseId', verifierRole(['ADMIN']), async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);
    const entreprise = await prisma.entreprise.findUnique({ where: { id: entrepriseId } });
    const employesActifs = await prisma.employe.count({ where: { entrepriseId, actif: true } });
    const employesTotal = await prisma.employe.count({ where: { entrepriseId } });

    // Calcul de la masse salariale : somme des salaires nets des employés actifs
    const masseSalarialeResult = await prisma.bulletin.aggregate({
      _sum: { net: true },
      where: {
        employe: { entrepriseId, actif: true }
      }
    });
    const masseSalariale = masseSalarialeResult._sum.net || 0;

    // Calcul du montant payé : somme des paiements effectués
    const montantPayeResult = await prisma.paiement.aggregate({
      _sum: { montant: true },
      where: {
        bulletin: {
          employe: { entrepriseId }
        }
      }
    });
    const montantPaye = montantPayeResult._sum.montant || 0;

    // Montant restant à payer
    const montantRestant = masseSalariale - montantPaye;

    // Nombre de bulletins générés ce mois-ci
    const debutMois = new Date();
    debutMois.setDate(1);
    debutMois.setHours(0, 0, 0, 0);
    const bulletinsGen = await prisma.bulletin.count({
      where: {
        employe: { entrepriseId },
        cyclePaie: { dateDebut: { gte: debutMois } }
      }
    });

    return res.json({
      entreprise,
      employesActifs,
      employesTotal,
      masseSalariale,
      montantPaye,
      montantRestant,
      bulletinsGen
    });
  } catch (error) {
    console.error('Erreur dashboard admin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Route pour l'évolution de la masse salariale sur 6 mois
router.get('/admin/:entrepriseId/evolution', verifierRole(['ADMIN']), async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);

    const now = new Date();
    const evolution = [];

    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

      const result = await prisma.bulletin.aggregate({
        _sum: { net: true },
        where: {
          employe: { entrepriseId, actif: true },
          cyclePaie: {
            dateDebut: { gte: monthStart, lte: monthEnd }
          }
        }
      });

      const monthName = monthStart.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
      evolution.push({
        month: monthName,
        value: result._sum.net || 0
      });
    }

    return res.json(evolution);
  } catch (error) {
    console.error('Erreur évolution dashboard:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
