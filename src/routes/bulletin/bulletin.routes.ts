// (route déplacée plus bas)
// Lister tous les bulletins d'une entreprise (après déclaration de router)
import express, { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { TextesApplication } from '../../enums/textes.enum';

const router = express.Router();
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

// Créer un bulletin de paie
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { employeId, cyclePaieId, brut, deductions, net } = req.body;
    const nouveauBulletin = await prisma.bulletin.create({
      data: { employeId, cyclePaieId, brut, deductions, net, statut: 'BROUILLON' }
    });
    return res.status(201).json({ message: 'Bulletin créé.', bulletin: nouveauBulletin });
  } catch (error) {
    console.error('Erreur bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister les bulletins d'un cycle de paie
router.get('/cycle/:cyclePaieId', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const cyclePaieId = Number(req.params.cyclePaieId);
    const bulletins = await prisma.bulletin.findMany({ where: { cyclePaieId } });
    return res.json(bulletins);
  } catch (error) {
    console.error('Erreur bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Obtenir un bulletin par ID
router.get('/detail/:id', verifierRole(['ADMIN', 'SUPER_ADMIN', 'CAISSIER']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.id);
    const bulletin = await prisma.bulletin.findUnique({
      where: { id: bulletinId },
      include: { employe: true, cyclePaie: true }
    });

    if (!bulletin) {
      return res.status(404).json({ message: 'Bulletin non trouvé.' });
    }

    return res.json(bulletin);
  } catch (error) {
    console.error('Erreur bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister les bulletins d'un employé
router.get('/employe/:employeId', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const employeId = Number(req.params.employeId);
    const bulletins = await prisma.bulletin.findMany({
      where: { employeId },
      include: { cyclePaie: true }
    });
    return res.json(bulletins);
  } catch (error) {
    console.error('Erreur bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Activer/Désactiver le statut d'un bulletin
router.patch('/:id/toggle-statut', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.id);

    // Récupérer le bulletin actuel
    const bulletinActuel = await prisma.bulletin.findUnique({
      where: { id: bulletinId }
    });

    if (!bulletinActuel) {
      return res.status(404).json({ message: 'Bulletin non trouvé.' });
    }

    // Basculer le statut
    const nouveauxStatuts = ['BROUILLON', 'APPROUVE', 'CLOTURE'];
    const statutActuelIndex = nouveauxStatuts.indexOf(bulletinActuel.statut);
    const prochainStatut = nouveauxStatuts[(statutActuelIndex + 1) % nouveauxStatuts.length];

    const bulletinModifie = await prisma.bulletin.update({
      where: { id: bulletinId },
      data: { statut: prochainStatut }
    });

    return res.status(200).json({
      message: `Bulletin ${prochainStatut === 'APPROUVE' ? 'approuvé' : prochainStatut === 'CLOTURE' ? 'clôturé' : 'remis en brouillon'}.`,
      bulletin: bulletinModifie
    });
  } catch (error) {
    console.error('Erreur toggle statut bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Modifier un bulletin de paie
router.put('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.id);
    const { brut, deductions, net, statut } = req.body;

    // Validation des données
    if (brut === undefined || deductions === undefined || net === undefined) {
      return res.status(400).json({ message: 'Les champs brut, déductions et net sont obligatoires.' });
    }

    // Validation des valeurs numériques
    const brutNum = Number(brut);
    const deductionsNum = Number(deductions);
    const netNum = Number(net);

    if (isNaN(brutNum) || isNaN(deductionsNum) || isNaN(netNum)) {
      return res.status(400).json({ message: 'Les valeurs numériques sont invalides.' });
    }

    if (brutNum < 0 || deductionsNum < 0 || netNum < 0) {
      return res.status(400).json({ message: 'Les valeurs ne peuvent pas être négatives.' });
    }

    // Vérifier que le statut est valide
    const statutsValides = ['BROUILLON', 'APPROUVE', 'CLOTURE'];
    if (statut && !statutsValides.includes(statut)) {
      return res.status(400).json({ message: 'Statut invalide.' });
    }

    const bulletinModifie = await prisma.bulletin.update({
      where: { id: bulletinId },
      data: {
        brut: brutNum,
        deductions: deductionsNum,
        net: netNum,
        statut
      }
    });

    return res.status(200).json({ message: 'Bulletin modifié avec succès.', bulletin: bulletinModifie });
  } catch (error) {
    console.error('Erreur modification bulletin:', error);
    if (error instanceof Error && error.message.includes('not found')) {
      return res.status(404).json({ message: 'Bulletin non trouvé.' });
    }
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister tous les bulletins d'une entreprise
// Lister tous les bulletins d'une entreprise avec filtrage dynamique
router.get('/', verifierRole(['ADMIN', 'SUPER_ADMIN', 'CAISSIER']), async (req, res) => {
  // DEBUG: Affiche le token et l'utilisateur (utilisateur injecté par verifierRole)
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  const utilisateur = (req as any).utilisateur || {};
    
  try {
    console.log('DEBUG /api/bulletin params:', req.query);
    const entrepriseId = Number(req.query.entrepriseId);
    if (!entrepriseId) {
      return res.status(400).json({ message: "Paramètre entrepriseId requis" });
    }
    // Ajout des filtres optionnels
    const employeId = req.query.employeId ? Number(req.query.employeId) : undefined;
    const cyclePaieId = req.query.cyclePaieId ? Number(req.query.cyclePaieId) : undefined;
    const statut = req.query.statut ? String(req.query.statut) : undefined;

    // PATCH DEBUG : Afficher tous les bulletins de la table, sans filtrer par employé
    // Si ?all=1, retourne tous les bulletins, sinon filtre par entreprise
    const showAll = req.query.all === '1' || req.query.all === 'true';
    let where: any = {};
    if (!showAll) {
      // Filtrage par entreprise
      const employes = await prisma.employe.findMany({
        where: { entrepriseId },
        select: { id: true }
      });
      const employeIds = employes.map(e => e.id);
      if (employeIds.length === 0) {
        return res.json([]); // Aucun employé, donc aucun bulletin
      }
      where = { employeId: { in: employeIds } };
    }
    if (employeId) where.employeId = employeId;
    if (cyclePaieId) where.cyclePaieId = cyclePaieId;
    if (statut) where.statut = statut;

    const bulletins = await prisma.bulletin.findMany({
      where,
      include: { employe: true, cyclePaie: true }
    });

    // Formater les données pour le frontend
    const bulletinsFormates = bulletins.map(bulletin => {
      // Convertir le statut base de données vers le format frontend
      let statutFrontend = 'en_attente';
      switch(bulletin.statut) {
        case 'APPROUVE':
          statutFrontend = 'en_attente';
          break;
        case 'CLOTURE':
          statutFrontend = 'paye';
          break;
        case 'BROUILLON':
        default:
          statutFrontend = 'en_attente';
          break;
      }

      return {
        id: bulletin.id,
        employeId: bulletin.employeId,
        employeNom: bulletin.employe.nomComplet.split(' ')[0] || '',
        employePrenom: bulletin.employe.nomComplet.split(' ').slice(1).join(' ') || '',
        brut: bulletin.brut,
        deductions: bulletin.deductions,
        net: bulletin.net,
        statut: statutFrontend,
        periode: bulletin.cyclePaie ? `${bulletin.cyclePaie.dateDebut.toLocaleDateString()} - ${bulletin.cyclePaie.dateFin.toLocaleDateString()}` : '',
        mois: bulletin.cyclePaie ? bulletin.cyclePaie.dateDebut.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '',
        poste: bulletin.employe.poste,
        dateGeneration: bulletin.cyclePaie ? bulletin.cyclePaie.dateDebut.toISOString() : ''
      };
    });

    console.log('DEBUG /api/bulletin nb:', bulletins.length);
    return res.json(bulletinsFormates);
// Mettre à jour le statut d'un bulletin (pour les caissiers)
router.patch('/:id/statut', verifierRole(['ADMIN', 'CAISSIER', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.id);
    const { statut } = req.body;

    if (!statut || !['en_attente', 'paiement_partiel', 'paye'].includes(statut)) {
      return res.status(400).json({ message: 'Statut invalide' });
    }

    // Convertir le statut frontend vers le format base de données
    let statutDB = 'BROUILLON'; // valeur par défaut
    switch(statut) {
      case 'en_attente':
        statutDB = 'APPROUVE'; // Les bulletins approuvés sont en attente de paiement
        break;
      case 'paiement_partiel':
        statutDB = 'APPROUVE'; // Même statut pour les paiements partiels
        break;
      case 'paye':
        statutDB = 'CLOTURE'; // Les bulletins payés sont clôturés
        break;
    }

    const bulletinModifie = await prisma.bulletin.update({
      where: { id: bulletinId },
      data: { statut: statutDB }
    });

    return res.json({
      message: 'Statut mis à jour avec succès',
      bulletin: bulletinModifie
    });
  } catch (error) {
    console.error('Erreur mise à jour statut bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Supprimer un bulletin de paie
router.delete('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const bulletinId = Number(req.params.id);
    const bulletin = await prisma.bulletin.findUnique({ where: { id: bulletinId } });
    if (!bulletin) {
      return res.status(404).json({ message: 'Bulletin non trouvé.' });
    }
    await prisma.bulletin.delete({ where: { id: bulletinId } });
    return res.status(200).json({ message: 'Bulletin supprimé avec succès.' });
  } catch (error) {
    console.error('Erreur suppression bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});
  } catch (error) {
    console.error('Erreur bulletin:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
