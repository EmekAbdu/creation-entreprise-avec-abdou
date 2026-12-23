// Essai unique d'envoi, retiré juste après
import { prevenirAdmin } from './api/_mail.js';
if (process.env.SMTP_PASS) console.log('ESSAI E-MAIL :', await prevenirAdmin('Essai : les e-mails de toutavendre fonctionnent', "Bonjour,\n\nCe message confirme que le site toutavendre.fr peut envoyer des e-mails.\nVous recevrez ici une alerte quand une photo sera à vérifier.\n\nVous n'avez rien à faire.\n\ntoutavendre.fr") ? 'envoyé' : 'échec');
