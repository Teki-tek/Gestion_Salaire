import express from 'express';
import { EntrepriseRepository } from '../repositories/entreprise.repository';
import { TextesApplication } from '../enums/textes.enum';
import { StatutEntreprise } from '../enums/statut-entreprise.enum';

const router = express.Router();
const entrepriseRepo = new EntrepriseRepository();

// Lister les entreprises en attente
router.get('/demandes', async (req, res) => {
  try {
    const entreprises = await entrepriseRepo.listerEntreprises();
    const enAttente = entreprises.filter(e => e.statut === StatutEntreprise.EN_ATTENTE);
    return res.status(200).json(enAttente);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Approuver ou rejeter une entreprise
router.post('/demande/:id', async (req, res) => {
  const { id } = req.params;
  const { approuver } = req.body;
  try {
    const statut = approuver ? StatutEntreprise.APPROUVEE : StatutEntreprise.REJETEE;
    const entreprise = await entrepriseRepo.mettreAJourEntreprise(Number(id), { statut });
    return res.status(200).json({ message: approuver ? TextesApplication.ENTREPRISE_APPROUVEE : TextesApplication.ENTREPRISE_REJETEE, entreprise });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
