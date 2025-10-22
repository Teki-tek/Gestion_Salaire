import express, { Request, Response, NextFunction, Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { TextesApplication } from '../../enums/textes.enum';

const router: Router = express.Router();
const prisma = new PrismaClient();

// Middleware de vérification du rôle (admin ou super-admin)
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

// Générer automatiquement les bulletins pour un cycle
router.post('/:id/generer-bulletins', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cycleId = Number(req.params.id);

    // Récupérer le cycle
    const cycle = await prisma.cyclePaie.findUnique({
      where: { id: cycleId },
      include: { entreprise: true }
    });

    if (!cycle) {
      return res.status(404).json({ message: 'Cycle de paie non trouvé.' });
    }

    // Récupérer tous les employés actifs de l'entreprise
    const employes = await prisma.employe.findMany({
      where: {
        entrepriseId: cycle.entrepriseId,
        actif: true
      }
    });

    if (employes.length === 0) {
      return res.status(400).json({ message: 'Aucun employé actif trouvé pour cette entreprise.' });
    }

    // Générer les bulletins automatiquement
    const bulletinsCrees = [];
    for (const employe of employes) {
      // Calculer le salaire selon le type de contrat
      let salaireBase = employe.tauxSalaire;

      // Pour les employés journaliers, le salaire peut varier selon les pointages
      if (employe.typeContrat === 'JOURNALIER' || employe.typeContrat === 'CDI') {
        // Récupérer les pointages du mois pour calculer le salaire réel
        const pointages = await prisma.pointage.findMany({
          where: {
            employeId: employe.id,
            date: {
              gte: cycle.dateDebut,
              lte: cycle.dateFin
            }
          }
        });

        // Calculer le nombre de jours travaillés
        const joursTravailles = pointages.length;
        const joursTotal = Math.ceil((new Date(cycle.dateFin).getTime() - new Date(cycle.dateDebut).getTime()) / (1000 * 60 * 60 * 24));

        if (joursTravailles > 0) {
          salaireBase = (employe.tauxSalaire / joursTotal) * joursTravailles;
        }
      }

      // Calculer les déductions (exemple: 10% pour charges sociales)
      const deductions = salaireBase * 0.1;
      const salaireNet = salaireBase - deductions;

      // Créer le bulletin
      const bulletin = await prisma.bulletin.create({
        data: {
          employeId: employe.id,
          cyclePaieId: cycleId,
          brut: salaireBase,
          deductions: deductions,
          net: salaireNet,
          statut: 'BROUILLON'
        }
      });

      bulletinsCrees.push(bulletin);
    }

    return res.status(201).json({
      message: `${bulletinsCrees.length} bulletins générés automatiquement pour le cycle ${cycle.nom}.`,
      bulletins: bulletinsCrees
    });
  } catch (error) {
    console.error('Erreur génération bulletins:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Créer un cycle de paie
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { entrepriseId, nom, typePeriode, dateDebut, dateFin } = req.body;
    // Conversion des dates si format YYYY-MM-DD
    const dateDebutISO = dateDebut && dateDebut.length === 10 ? new Date(dateDebut).toISOString() : dateDebut;
    const dateFinISO = dateFin && dateFin.length === 10 ? new Date(dateFin).toISOString() : dateFin;
    const nouveauCycle = await prisma.cyclePaie.create({
      data: { entrepriseId, nom, typePeriode, dateDebut: dateDebutISO, dateFin: dateFinISO, statut: 'BROUILLON' }
    });
    return res.status(201).json({ message: 'Cycle de paie créé.', cycle: nouveauCycle });
  } catch (error) {
  console.error('Erreur création cycle de paie:', error);
  return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION, details: typeof error === 'object' && error !== null && 'message' in error ? (error as any).message : String(error) });
  }
});

// Obtenir un cycle de paie par ID
router.get('/detail/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cycleId = Number(req.params.id);
    const cycle = await prisma.cyclePaie.findUnique({
      where: { id: cycleId },
      include: { entreprise: true }
    });

    if (!cycle) {
      return res.status(404).json({ message: 'Cycle de paie non trouvé.' });
    }

    return res.json(cycle);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister les cycles de paie d'une entreprise
router.get('/:entrepriseId', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);
    const cycles = await prisma.cyclePaie.findMany({
      where: { entrepriseId },
      orderBy: { dateDebut: 'desc' }
    });
    return res.json(cycles);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Modifier un cycle de paie (version simplifiée - supprimée car dupliquée)

// Activer/Désactiver un cycle de paie
router.patch('/:id/toggle-statut', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cycleId = Number(req.params.id);

    // Récupérer le cycle actuel
    const cycleActuel = await prisma.cyclePaie.findUnique({
      where: { id: cycleId }
    });

    if (!cycleActuel) {
      return res.status(404).json({ message: 'Cycle de paie non trouvé.' });
    }

    // Basculer le statut
    const nouveauxStatuts = ['BROUILLON', 'APPROUVE', 'CLOTURE'];
    const statutActuelIndex = nouveauxStatuts.indexOf(cycleActuel.statut);
    const prochainStatut = nouveauxStatuts[(statutActuelIndex + 1) % nouveauxStatuts.length];

    const cycleModifie = await prisma.cyclePaie.update({
      where: { id: cycleId },
      data: { statut: prochainStatut }
    });

    return res.status(200).json({
      message: `Cycle de paie ${prochainStatut === 'APPROUVE' ? 'activé' : prochainStatut === 'CLOTURE' ? 'clôturé' : 'remis en brouillon'}.`,
      cycle: cycleModifie
    });
  } catch (error) {
    console.error('Erreur toggle statut cycle:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Modifier un cycle de paie
router.put('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cycleId = Number(req.params.id);
    const { nom, typePeriode, dateDebut, dateFin, statut } = req.body;

    // Validation des données
    if (!nom || !typePeriode || !dateDebut || !dateFin) {
      return res.status(400).json({ message: 'Tous les champs sont obligatoires.' });
    }

    // Vérifier que les dates sont valides
    const dateDebutObj = new Date(dateDebut);
    const dateFinObj = new Date(dateFin);

    if (dateDebutObj >= dateFinObj) {
      return res.status(400).json({ message: 'La date de début doit être antérieure à la date de fin.' });
    }

    // Vérifier que le statut est valide
    const statutsValides = ['BROUILLON', 'APPROUVE', 'CLOTURE'];
    if (statut && !statutsValides.includes(statut)) {
      return res.status(400).json({ message: 'Statut invalide.' });
    }

    const cycleModifie = await prisma.cyclePaie.update({
      where: { id: cycleId },
      data: {
        nom,
        typePeriode,
        dateDebut: dateDebutObj.toISOString(),
        dateFin: dateFinObj.toISOString(),
        statut
      }
    });

    return res.status(200).json({ message: 'Cycle de paie modifié avec succès.', cycle: cycleModifie });
  } catch (error) {
    console.error('Erreur modification cycle:', error);
    if (error instanceof Error && error.message.includes('not found')) {
      return res.status(404).json({ message: 'Cycle de paie non trouvé.' });
    }
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Supprimer un cycle de paie
router.delete('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cycleId = Number(req.params.id);

    await prisma.cyclePaie.delete({
      where: { id: cycleId }
    });

    return res.status(200).json({ message: 'Cycle de paie supprimé.' });
  } catch (error) {
    console.error('Erreur suppression cycle:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
