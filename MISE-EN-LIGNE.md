# Mettre Mosungi en ligne

Il y a trois adresses : la boutique, le livreur et le petit serveur qui cache la clé d'IA.
Tout se fait avec un compte [Cloudflare](https://dash.cloudflare.com/sign-up), dans le terminal de VS Code.

Sous Windows, si PowerShell bloque `npm` ou `npx`, écrivez `npm.cmd` et `npx.cmd`.

## 1. Réserver les deux adresses

```
npx wrangler login
npx wrangler pages project create mosungi --production-branch main
npx wrangler pages project create wewa-express --production-branch main
```

Notez les deux adresses affichées. Si un nom est déjà pris, Cloudflare ajoute des lettres, par exemple `https://mosungi-a1b.pages.dev`.

## 2. Le serveur d'IA

1. Dans `serveur-ia/wrangler.toml`, mettez vos deux adresses dans `ALLOWED_ORIGINS`, sans `/` à la fin.
2. Envoyez le serveur, puis enregistrez la clé. Le terminal vous la demande : ne l'écrivez jamais dans un fichier.

```
cd serveur-ia
npx wrangler deploy
npx wrangler secret put LLM_KEY
cd ..
```

Notez l'adresse affichée, par exemple `https://mosungi-ia.votre-nom.workers.dev`.

**Quelle clé ?** Une clé Otari avec une limite de dépense (5 $ par exemple). Réglez cette limite sur otari.ai : c'est votre vraie protection.
Une clé gratuite de Google convient pour vos essais, pas pour un site public : ses conditions réservent l'offre gratuite à un usage professionnel et l'interdisent pour des visiteurs d'Europe.

## 3. Préparer et envoyer les deux sites

Remplacez les trois adresses par les vôtres. La troisième finit par `/v1`.

```
npm run online -- https://mosungi.pages.dev https://wewa-express.pages.dev https://mosungi-ia.votre-nom.workers.dev/v1
npx wrangler pages deploy dist/mosungi --project-name mosungi --branch main
npx wrangler pages deploy dist/wewa-express --project-name wewa-express --branch main
```

## 4. Vérifier

```
node outils/scripts/check_partner.mjs https://wewa-express.pages.dev/wewa_express --origin https://mosungi.pages.dev
```

Puis, dans une fenêtre de navigation privée :

- [ ] l'assistant répond sans demander de clé ;
- [ ] « Pondu et fufu pour 6, livré à Gombe, 25 000 FC » donne une liste et un total ;
- [ ] la carte « Contact Wewa Express » apparaît avant de contacter le livreur ;
- [ ] une fenêtre demande votre accord avant de remplir le panier et avant de commander ;
- [ ] le site marche aussi sur un téléphone.

Après une modification du projet, refaites l'étape 3. Laissez les sites en ligne et la clé approvisionnée jusqu'à la fin du jugement.
