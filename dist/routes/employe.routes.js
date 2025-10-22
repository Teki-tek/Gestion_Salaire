"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const employe_repository_1 = require("../repositories/employe.repository");
const employe_validation_1 = require("../validations/employe.validation");
const textes_enum_1 = require("../enums/textes.enum");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const router = express_1.default.Router();
const employeRepo = new employe_repository_1.EmployeRepository();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';
// Middleware de vérification du rôle
function verifierRole(roles) {
    return (req, res, next) => {
        let utilisateur = null;
        const authHeader = req.headers['authorization'];
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            try {
                const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
                if (typeof decoded === 'object' && decoded && 'role' in decoded) {
                    utilisateur = decoded;
                }
            }
            catch {
                return res.status(401).json({ message: textes_enum_1.TextesApplication.TOKEN_INVALIDE });
            }
        }
        if (!utilisateur || !roles.includes(utilisateur.role)) {
            return res.status(403).json({ message: textes_enum_1.TextesApplication.ACCES_REFUSE });
        }
        req.utilisateur = utilisateur;
        next();
    };
}
// Créer un employé
router.post('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    const validation = employe_validation_1.EmployeValidation.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({ message: validation.error.issues[0].message });
    }
    try {
        const nouvelEmploye = await employeRepo.creerEmploye(req.body);
        return res.status(201).json({ message: textes_enum_1.TextesApplication.EMPLOYE_CREE, employe: nouvelEmploye });
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Lister tous les employés
router.get('/', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const utilisateur = req.utilisateur;
        let employes;
        if (utilisateur.role === 'SUPER_ADMIN') {
            employes = await employeRepo.listerEmployes();
        }
        else {
            // Pour les admins, filtrer par leur entreprise
            employes = await employeRepo.listerEmployesParEntreprise(utilisateur.entrepriseId);
        }
        return res.status(200).json(employes);
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
// Obtenir un employé par ID
router.get('/:id', verifierRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
    try {
        const employeId = Number(req.params.id);
        const employe = await employeRepo.trouverParId(employeId);
        if (!employe) {
            return res.status(404).json({ message: 'Employé non trouvé' });
        }
        // Vérifier que l'utilisateur a accès à cet employé (même entreprise)
        const utilisateur = req.utilisateur;
        if (utilisateur.role !== 'SUPER_ADMIN' && employe.entrepriseId !== utilisateur.entrepriseId) {
            return res.status(403).json({ message: textes_enum_1.TextesApplication.ACCES_REFUSE });
        }
        return res.status(200).json(employe);
    }
    catch (error) {
        return res.status(500).json({ message: textes_enum_1.TextesApplication.ERREUR_CONNEXION });
    }
});
exports.default = router;
