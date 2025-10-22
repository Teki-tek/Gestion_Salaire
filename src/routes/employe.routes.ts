import express, { Request, Response, NextFunction } from 'express';
import { EmployeRepository } from '../repositories/employe.repository';
import { EmployeValidation } from '../validations/employe.validation';
import { TextesApplication } from '../enums/textes.enum';
import jwt from 'jsonwebtoken';

const router = express.Router();
const employeRepo = new EmployeRepository();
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
        // DEBUG: log du token décodé
        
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

// Créer un employé
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  const utilisateur = (req as any).utilisateur;
  const validation = EmployeValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  let data = validation.data;
  if (utilisateur.role === 'ADMIN') {
    if (!data.entrepriseId) {
      data.entrepriseId = utilisateur.entrepriseId;
    }
  } else if (utilisateur.role === 'SUPER_ADMIN') {
    if (!data.entrepriseId) {
      return res.status(400).json({ message: 'L\'ID de l\'entreprise est requis pour les super administrateurs.' });
    }
  }
  try {
    const nouvelEmploye = await employeRepo.creerEmploye(data);
    return res.status(201).json({ message: TextesApplication.EMPLOYE_CREE, employe: nouvelEmploye });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Lister tous les employés (ADMIN, SUPER_ADMIN, CAISSIER)
router.get('/', verifierRole(['ADMIN', 'SUPER_ADMIN', 'CAISSIER']), async (req, res) => {
  try {
    const utilisateur = (req as any).utilisateur;
    let employes;

    if (utilisateur.role === 'SUPER_ADMIN') {
      employes = await employeRepo.listerEmployes();
    } else {
      // Pour les admins et caissiers, filtrer par leur entreprise
      employes = await employeRepo.listerEmployesParEntreprise(utilisateur.entrepriseId);
    }

    return res.status(200).json(employes);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Obtenir un employé par ID (ADMIN, SUPER_ADMIN, CAISSIER)
router.get('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN', 'CAISSIER']), async (req, res) => {
  try {
    const employeId = Number(req.params.id);
    const employe = await employeRepo.trouverParId(employeId);

    if (!employe) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    // Vérifier que l'utilisateur a accès à cet employé (même entreprise)
    const utilisateur = (req as any).utilisateur;
    if (utilisateur.role !== 'SUPER_ADMIN' && employe.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    return res.status(200).json(employe);
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Modifier un employé
router.put('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  // DEBUG: log du corps de la requête
  
  const validation = EmployeValidation.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: validation.error.issues[0].message });
  }
  try {
    const employeId = Number(req.params.id);
    const employeExistant = await employeRepo.trouverParId(employeId);

    if (!employeExistant) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    // Vérifier que l'utilisateur a accès à cet employé (même entreprise)
    const utilisateur = (req as any).utilisateur;
    if (utilisateur.role !== 'SUPER_ADMIN' && employeExistant.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    const employeModifie = await employeRepo.mettreAJourEmploye(employeId, req.body);
    return res.status(200).json({ message: 'Employé modifié avec succès', employe: employeModifie });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Activer/Désactiver un employé
router.patch('/:id/statut', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const employeId = Number(req.params.id);
    const { actif } = req.body;

    if (typeof actif !== 'boolean') {
      return res.status(400).json({ message: 'Statut invalide. Utilisez true (actif) ou false (inactif)' });
    }

    const employeExistant = await employeRepo.trouverParId(employeId);

    if (!employeExistant) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    // Vérifier que l'utilisateur a accès à cet employé (même entreprise)
    const utilisateur = (req as any).utilisateur;
    if (utilisateur.role !== 'SUPER_ADMIN' && employeExistant.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    const employeModifie = await employeRepo.modifierStatutEmploye(employeId, actif);
    return res.status(200).json({ message: 'Statut employé modifié avec succès', employe: employeModifie });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

// Supprimer un employé
router.delete('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const employeId = Number(req.params.id);
    const employeExistant = await employeRepo.trouverParId(employeId);

    if (!employeExistant) {
      return res.status(404).json({ message: 'Employé non trouvé' });
    }

    // Vérifier que l'utilisateur a accès à cet employé (même entreprise)
    const utilisateur = (req as any).utilisateur;
    if (utilisateur.role !== 'SUPER_ADMIN' && employeExistant.entrepriseId !== utilisateur.entrepriseId) {
      return res.status(403).json({ message: TextesApplication.ACCES_REFUSE });
    }

    await employeRepo.supprimerEmploye(employeId);
    return res.status(200).json({ message: 'Employé supprimé avec succès' });
  } catch (error) {
    return res.status(500).json({ message: TextesApplication.ERREUR_CONNEXION });
  }
});

export default router;
