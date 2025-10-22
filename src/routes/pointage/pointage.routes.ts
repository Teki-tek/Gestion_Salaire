import express from 'express';
import { PointageRepository } from '../../repositories/pointage.repository';
import { PointageValidation, PointageArriveeValidation, PointageDepartValidation } from '../../validations/pointage.validation';
import { TextesApplication } from '../../enums/textes.enum';

const router = express.Router();
const pointageRepo = new PointageRepository();

// Créer un pointage
router.post('/', async (req, res) => {
  const validation = PointageValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const data = {
      ...req.body,
      date: new Date(req.body.date),
      ...(req.body.heureArrivee ? { heureArrivee: new Date(`${req.body.date}T${req.body.heureArrivee}`) } : {}),
      ...(req.body.heureDepart ? { heureDepart: new Date(`${req.body.date}T${req.body.heureDepart}`) } : {}),
    };
  // Supprimer entrepriseId si présent (non supporté par Prisma)
  const { entrepriseId, ...pointageData } = data;
  const nouvelPointage = await pointageRepo.creerPointage(pointageData);
  return res.status(201).json({ message: 'Pointage créé avec succès', pointage: nouvelPointage });
  } catch (error) {
    console.error('Erreur lors de la création du pointage:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Enregistrer une arrivée
router.post('/arrivee', async (req, res) => {
  const validation = PointageArriveeValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const data = {
      ...req.body,
      date: new Date(req.body.date),
      heureArrivee: new Date(`${req.body.date}T${req.body.heureArrivee}`),
      statut: req.body.statut || 'PRESENT'
    };

    const nouvelPointage = await pointageRepo.creerPointage(data);
    return res.status(201).json({ message: 'Arrivée enregistrée avec succès', pointage: nouvelPointage });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Enregistrer un départ
router.put('/depart/:id', async (req, res) => {
  const validation = PointageDepartValidation.safeParse({ pointageId: Number(req.params.id), ...req.body });
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const pointageId = Number(req.params.id);
    const pointage = await pointageRepo.trouverParId(pointageId);

    if (!pointage) {
      return res.status(404).json({ message: 'Pointage non trouvé' });
    }

    const heureDepart = new Date(`${pointage.date.toISOString().split('T')[0]}T${req.body.heureDepart}`);
    const heureArrivee = pointage.heureArrivee || new Date(pointage.date);

    // Calculer les heures travaillées
    const diffMs = heureDepart.getTime() - heureArrivee.getTime();
    const totalHeures = diffMs / (1000 * 60 * 60);

    const data = {
      heureDepart,
      totalHeures: Math.max(0, totalHeures)
    };

    const pointageMisAJour = await pointageRepo.mettreAJourPointage(pointageId, data);
    return res.status(200).json({ message: 'Départ enregistré avec succès', pointage: pointageMisAJour });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister tous les pointages
router.get('/', async (req, res) => {
  try {
    const pointages = await pointageRepo.listerPointages();
    return res.status(200).json(pointages);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister les pointages d'un employé
router.get('/employe/:employeId', async (req, res) => {
  try {
    const employeId = Number(req.params.employeId);
    const pointages = await pointageRepo.listerPointagesParEmploye(employeId);
    return res.status(200).json(pointages);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister les pointages d'une entreprise
router.get('/entreprise/:entrepriseId', async (req, res) => {
  try {
    const entrepriseId = Number(req.params.entrepriseId);
    const pointages = await pointageRepo.listerPointagesParEntreprise(entrepriseId);
    return res.status(200).json(pointages);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Obtenir un pointage par ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pointage = await pointageRepo.trouverParId(id);

    if (!pointage) {
      return res.status(404).json({ message: 'Pointage non trouvé' });
    }

    return res.status(200).json(pointage);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Mettre à jour un pointage
router.put('/:id', async (req, res) => {
  const validation = PointageValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const id = Number(req.params.id);
    const pointageMisAJour = await pointageRepo.mettreAJourPointage(id, req.body);
    return res.status(200).json({ message: 'Pointage mis à jour avec succès', pointage: pointageMisAJour });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Supprimer un pointage
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pointageRepo.supprimerPointage(id);
    return res.status(200).json({ message: 'Pointage supprimé avec succès' });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Calculer les heures travaillées d'un employé pour une période
router.get('/heures/employe/:employeId', async (req, res) => {
  try {
    const employeId = Number(req.params.employeId);
    const { dateDebut, dateFin } = req.query;

    if (!dateDebut || !dateFin) {
      return res.status(400).json({ message: 'Les dates de début et de fin sont requises' });
    }

    const totalHeures = await pointageRepo.calculerHeuresTravaillees(
      employeId,
      new Date(dateDebut as string),
      new Date(dateFin as string)
    );

    return res.status(200).json({ employeId, totalHeures, periode: { dateDebut, dateFin } });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;