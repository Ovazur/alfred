# Serveur du foyer

Relie les téléphones d'un même foyer et envoie les notifications d'Alfred.

Les téléphones chiffrent tout avant l'envoi (AES-GCM 256). Ce serveur ne voit que du contenu chiffré, des heures d'envoi et les adresses de notification des téléphones. Il n'accepte qu'un seul foyer, créé par le premier téléphone.

[![Installer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Ovazur/alfred/tree/main/serveur)
