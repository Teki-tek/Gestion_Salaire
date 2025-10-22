"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UtilisateurRepository = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class UtilisateurRepository {
    async creerUtilisateur(data) {
        return prisma_1.default.utilisateur.create({ data });
    }
    async trouverParEmail(email) {
        return prisma_1.default.utilisateur.findUnique({ where: { email } });
    }
    async trouverParId(id) {
        return prisma_1.default.utilisateur.findUnique({ where: { id } });
    }
    async listerUtilisateurs() {
        return prisma_1.default.utilisateur.findMany();
    }
}
exports.UtilisateurRepository = UtilisateurRepository;
