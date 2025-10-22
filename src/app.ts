import pdfRoutes from './routes/pdf/pdf.routes';
import bulletinPdfRoutes from './routes/pdf/bulletin-pdf.routes';
import paiementRoutes from './routes/paiement/paiement.routes';
import cyclepaieRoutes from './routes/cyclepaie/cyclepaie.routes';
import bulletinRoutes from './routes/bulletin/bulletin.routes';
import dashboardRoutes from './routes/dashboard.routes';
import pointageRoutes from './routes/pointage/pointage.routes';
import express from 'express';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import entrepriseRoutes from './routes/entreprise.routes';
import employeRoutes from './routes/employe.routes';
import superadminRoutes from './routes/superadmin.routes';
import utilisateurRoutes from './routes/utilisateur.routes';
import cors from 'cors';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// Route principale
app.get('/', (req, res) => {
  res.send('Bienvenue sur l’API Gestion des Salaires');
});



// Routes
app.use('/api/superadmin', superadminRoutes);
app.use('/api/utilisateurs', utilisateurRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/entreprises', entrepriseRoutes);
app.use('/api/employes', employeRoutes);
app.use('/api/pointage', pointageRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/bulletin', bulletinRoutes);
app.use('/api/cycles-paie', cyclepaieRoutes);
app.use('/api/paiement', paiementRoutes);
// Routes PDF - Utilisation d'une seule route pour éviter les conflits
app.use('/api/pdf', pdfRoutes);
app.use('/api/pdf', bulletinPdfRoutes);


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
