export class Utilisateur {
  id!: number;
  prenom!: string;
  nom!: string;
  email!: string;
  motDePasse!: string;
  role!: string;
  entrepriseId?: number;
}
