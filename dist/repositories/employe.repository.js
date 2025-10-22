"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeRepository = void 0;
const client_1 = require("@prisma/client");
class EmployeRepository {
    getPrisma() {
        return new client_1.PrismaClient();
    }
    async creerEmploye(data) {
        const prisma = this.getPrisma();
        try {
            return await prisma.employe.create({ data });
        }
        finally {
            await prisma.$disconnect();
        }
    }
    async trouverParId(id) {
        const prisma = this.getPrisma();
        try {
            return await prisma.employe.findUnique({ where: { id } });
        }
        finally {
            await prisma.$disconnect();
        }
    }
    async listerEmployes() {
        const prisma = this.getPrisma();
        try {
            return await prisma.employe.findMany();
        }
        finally {
            await prisma.$disconnect();
        }
    }
    async listerEmployesParEntreprise(entrepriseId) {
        const prisma = this.getPrisma();
        try {
            return await prisma.employe.findMany({ where: { entrepriseId } });
        }
        finally {
            await prisma.$disconnect();
        }
    }
    async mettreAJourEmploye(id, data) {
        const prisma = this.getPrisma();
        try {
            return await prisma.employe.update({ where: { id }, data });
        }
        finally {
            await prisma.$disconnect();
        }
    }
    async supprimerEmploye(id) {
        const prisma = this.getPrisma();
        try {
            await prisma.employe.delete({ where: { id } });
        }
        finally {
            await prisma.$disconnect();
        }
    }
}
exports.EmployeRepository = EmployeRepository;
