const express = require('express');
const app = express();

app.get('/', (req, res) => {
  res.send('Test OK');
});

const PORT = 4001;
console.log('Avant listen');
app.listen(PORT, () => {
  console.log('Serveur test écoute sur le port', PORT);
});
console.log('Après listen');
