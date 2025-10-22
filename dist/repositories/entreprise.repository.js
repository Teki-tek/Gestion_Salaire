"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntrepriseRepository = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class EntrepriseRepository {
    async creerEntrepriseAvecAdmin(entrepriseData, adminData) {
        return await prisma_1.default.$transaction(async (tx) => {
            const nouvelleEntreprise = await tx.entreprise.create({ data: entrepriseData });
            const adminEntrepriseId = adminData.entrepriseId ? Number(adminData.entrepriseId) : nouvelleEntreprise.id;
            const nouvelAdmin = await tx.utilisateur.create({
                data: {
                    ...adminData,
                    role: 'ADMIN',
                    entrepriseId: adminEntrepriseId
                }
            });
            return { entreprise: nouvelleEntreprise, admin: nouvelAdmin };
        });
    }
    async trouverParId(id) {
        return prisma_1.default.entreprise.findUnique({ where: { id } });
    }
    async listerEntreprises() {
        return prisma_1.default.entreprise.findMany();
    }
    async mettreAJourEntreprise(id, data) {
        return prisma_1.default.entreprise.update({ where: { id }, data });
    }
    async supprimerEntreprise(id) {
        await prisma_1.default.entreprise.delete({ where: { id } });
    }
}
exports.EntrepriseRepository = EntrepriseRepository;
