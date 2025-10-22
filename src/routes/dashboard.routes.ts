import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Dashboard Admin
router.get('/admin', async (req, res) => {
  try {
    // Masse salariale totale
    const masseSalariale = await prisma.employe.aggregate({ _sum: { tauxSalaire: true } });
    // Montant payé
    const montantPaye = await prisma.paiement.aggregate({ _sum: { montant: true } });
    // Montant restant (somme des bulletins non payés)
    const bulletins = await prisma.bulletin.findMany();
    const montantRestant = bulletins.reduce((acc, b) => acc + (b.net || 0), 0) - (montantPaye._sum.montant || 0);
    // Employés actifs
    const employesActifs = await prisma.employe.count({ where: { actif: true } });
    // Evolution masse salariale (6 derniers mois)
    const evolution = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      const cycles = await prisma.cyclePaie.findMany({
        where: { dateFin: { gte: start, lte: end } },
        include: { bulletins: true },
      });
      const sum = cycles.reduce((acc, c) => acc + c.bulletins.reduce((a, b) => a + (b.brut || 0), 0), 0);
      evolution.push(sum);
    }
    // Prochains paiements (bulletins non payés)
    const prochainsPaiements = await prisma.bulletin.findMany({
      where: { statut: { not: 'payé' } },
      include: { employe: true, cyclePaie: true }
    });

    // Pointages du jour (pour dashboard caissier)
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const pointagesDuJour = await prisma.pointage.findMany({
      where: {
        date: {
          gte: today,
          lt: tomorrow
        }
      },
      include: { employe: true }
    });
    const pointagesFormat = pointagesDuJour.map(p => {
      let initiales = 'E';
      if (p.employe && p.employe.nomComplet) {
        const noms = p.employe.nomComplet.split(' ');
        if (noms.length >= 2) {
          initiales = noms[0][0] + noms[1][0];
        } else if (noms.length === 1) {
          initiales = noms[0][0];
        }
      }
      return {
        id: p.id,
        initiales,
        heureArrivee: p.heureArrivee ? p.heureArrivee.toTimeString().slice(0,5) : null,
        statut: p.statut,
        totalHeures: p.totalHeures || 0
      };
    });

    res.json({
      masseSalariale: masseSalariale._sum?.tauxSalaire || 0,
      montantPaye: montantPaye._sum?.montant || 0,
      montantRestant,
      employesActifs,
      evolution,
      prochainsPaiements: prochainsPaiements.map(b => ({
        id: b.id,
        nomEmploye: b.employe.nomComplet,
        montant: b.net,
        date: b.cyclePaie?.dateFin
      })),
      pointagesDuJour: pointagesFormat
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur dashboard admin', error });
  }
});

// Dashboard Caissier
router.get('/caissier/:entrepriseId', async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);

    if (!entrepriseId) {
      return res.status(400).json({ message: 'ID d\'entreprise requis' });
    }

    // Récupérer les employés de l'entreprise
    const employes = await prisma.employe.findMany({
      where: { entrepriseId },
      select: { id: true }
    });
    const employeIds = employes.map(e => e.id);

    if (employeIds.length === 0) {
      return res.json({
        totalBulletins: 0,
        bulletinsPayes: 0,
        paiementsPartiels: 0,
        montantPaye: 0,
        montantRestant: 0,
        pointagesDuJour: []
      });
    }

    // Total bulletins
    const totalBulletins = await prisma.bulletin.count({
      where: { employeId: { in: employeIds } }
    });

    // Bulletins payés
    const bulletinsPayes = await prisma.bulletin.count({
      where: {
        employeId: { in: employeIds },
        statut: 'PAYE'
      }
    });

    // Montant total payé
    const montantPayeResult = await prisma.paiement.aggregate({
      where: {
        bulletin: {
          employeId: { in: employeIds }
        }
      },
      _sum: { montant: true }
    });

    // Montant total des bulletins (brut)
    const montantTotalBulletins = await prisma.bulletin.aggregate({
      where: { employeId: { in: employeIds } },
      _sum: { net: true }
    });

    const montantPaye = montantPayeResult._sum.montant || 0;
    const montantTotal = montantTotalBulletins._sum.net || 0;
    const montantRestant = montantTotal - montantPaye;

    // Paiements partiels (bulletins avec paiements mais pas complètement payés)
    const paiementsPartiels = await prisma.bulletin.count({
      where: {
        employeId: { in: employeIds },
        statut: 'PAIEMENT_PARTIEL',
        paiements: { some: {} }
      }
    });

    // Pointages du jour
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const pointagesDuJour = await prisma.pointage.findMany({
      where: {
        employeId: { in: employeIds },
        date: {
          gte: today,
          lt: tomorrow
        }
      },
      include: { employe: true }
    });

    const pointagesFormat = pointagesDuJour.map(p => {
      let initiales = 'E';
      if (p.employe && p.employe.nomComplet) {
        const noms = p.employe.nomComplet.split(' ');
        if (noms.length >= 2) {
          initiales = noms[0][0] + noms[1][0];
        } else if (noms.length === 1) {
          initiales = noms[0][0];
        }
      }
      return {
        id: p.id,
        initiales,
        heureArrivee: p.heureArrivee ? p.heureArrivee.toTimeString().slice(0,5) : null,
        statut: p.statut,
        totalHeures: p.totalHeures || 0
      };
    });

    res.json({
      totalBulletins,
      bulletinsPayes,
      paiementsPartiels,
      montantPaye,
      montantRestant,
      pointagesDuJour: pointagesFormat
    });
  } catch (error) {
    console.error('Erreur dashboard caissier:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Dashboard SuperAdmin
router.get('/superadmin', async (req, res) => {
  try {
    const entreprises = await prisma.entreprise.count();
    const utilisateurs = await prisma.utilisateur.count();
    const masseSalarialeGlobale = await prisma.employe.aggregate({ _sum: { tauxSalaire: true } });
    const montantTotalPaye = await prisma.paiement.aggregate({ _sum: { montant: true } });
    // Evolution globale (6 derniers mois)
    const evolutionGlobale = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      const cycles = await prisma.cyclePaie.findMany({
        where: { dateFin: { gte: start, lte: end } },
        include: { bulletins: true },
      });
      const sum = cycles.reduce((acc, c) => acc + c.bulletins.reduce((a, b) => a + (b.brut || 0), 0), 0);
      evolutionGlobale.push(sum);
    }
    // Entreprises en attente
    const entreprisesEnAttente = await prisma.entreprise.findMany({ where: { statut: 'EN_ATTENTE' } });
    res.json({
      entreprises,
      utilisateurs,
      masseSalarialeGlobale: masseSalarialeGlobale._sum?.tauxSalaire || 0,
      montantTotalPaye: montantTotalPaye._sum?.montant || 0,
      evolutionGlobale,
      entreprisesEnAttente: entreprisesEnAttente.map(e => ({ id: e.id, nom: e.nom })),
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur dashboard superadmin', error });
  }
});

export default router;
