"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const paiement_routes_1 = __importDefault(require("./routes/paiement/paiement.routes"));
const cyclepaie_routes_1 = __importDefault(require("./routes/cyclepaie/cyclepaie.routes"));
const bulletin_routes_1 = __importDefault(require("./routes/bulletin/bulletin.routes"));
const dashboard_routes_1 = __importDefault(require("./routes/dashboard/dashboard.routes"));
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const entreprise_routes_1 = __importDefault(require("./routes/entreprise.routes"));
const employe_routes_1 = __importDefault(require("./routes/employe.routes"));
const superadmin_routes_1 = __importDefault(require("./routes/superadmin.routes"));
const utilisateur_routes_1 = __importDefault(require("./routes/utilisateur.routes"));
const cors_1 = __importDefault(require("cors"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use((0, cors_1.default)());
// Route principale
app.get('/', (req, res) => {
    res.send('Bienvenue sur l’API Gestion des Salaires');
});
// Routes
app.use('/api/superadmin', superadmin_routes_1.default);
app.use('/api/utilisateurs', utilisateur_routes_1.default);
app.use('/api/auth', auth_routes_1.default);
app.use('/api/entreprises', entreprise_routes_1.default);
app.use('/api/employes', employe_routes_1.default);
app.use('/api/dashboard', dashboard_routes_1.default);
app.use('/api/bulletin', bulletin_routes_1.default);
app.use('/api/cyclepaie', cyclepaie_routes_1.default);
app.use('/api/paiement', paiement_routes_1.default);
// app.use('/api/pdf', pdfRoutes);
// app.use('/api/pdf', bulletinPdfRoutes);
const PORT = process.env.PORT || 4000;
console.log('Avant app.listen');
const server = app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
});
console.log('Après app.listen');
// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    // Ne pas arrêter le serveur, juste loguer l'erreur
});
// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    // Ne pas arrêter le serveur, juste loguer l'erreur
});
// Log exit code
process.on('exit', (code) => {
    console.log('Process exited with code:', code);
});
