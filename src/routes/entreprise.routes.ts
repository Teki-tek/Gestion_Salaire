import express from 'express';
import { EntrepriseRepository } from '../repositories/entreprise.repository';
import { EntrepriseAdminValidation } from '../validations/entreprise.validation';
import { TextesApplication } from '../enums/textes.enum';

const router = express.Router();
const entrepriseRepo = new EntrepriseRepository();

// Créer une entreprise et son administrateur
router.post('/', async (req, res) => {
  const validation = EntrepriseAdminValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const { entreprise, admin } = req.body;
    const resultat = await entrepriseRepo.creerEntrepriseAvecAdmin(entreprise, admin);
    return res.status(201).json({ message: TextesApplication.ENTREPRISE_CREEE, ...resultat });
  } catch (error) {
    console.error('Erreur création entreprise:', error);
    return res.status(500).json({ message: TextesApplication.ERREUR_INSCRIPTION });
  }
});


// Lister toutes les entreprises
router.get('/', async (req, res) => {
  try {
    const entreprises = await entrepriseRepo.listerEntreprises();
    return res.status(200).json(entreprises);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Récupérer une entreprise par son ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'ID invalide.' });
    }
  const entreprise = await entrepriseRepo.trouverParId(id);
    if (!entreprise) {
      return res.status(404).json({ message: 'Entreprise non trouvée.' });
    }
    return res.status(200).json(entreprise);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
});

export default router;
