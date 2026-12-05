/* ---------- Les 20 poèmes (domaine public) ---------- */
const POEMS_RAW = [
 { id: 'mignonne', title: 'Mignonne, allons voir si la rose', author: 'Pierre de Ronsard', year: 1550, text: `Mignonne, allons voir si la rose
Qui ce matin avait déclose
Sa robe de pourpre au soleil,
A point perdu cette vesprée
Les plis de sa robe pourprée,
Et son teint au vôtre pareil.

Las ! voyez comme en peu d'espace,
Mignonne, elle a dessus la place,
Las ! las ! ses beautés laissé choir !
Ô vraiment marâtre Nature,
Puisqu'une telle fleur ne dure
Que du matin jusques au soir !

Donc, si vous me croyez, mignonne,
Tandis que votre âge fleuronne
En sa plus verte nouveauté,
Cueillez, cueillez votre jeunesse :
Comme à cette fleur la vieillesse
Fera ternir votre beauté.` },
 { id: 'ulysse', title: 'Heureux qui, comme Ulysse…', author: 'Joachim du Bellay', year: 1558, text: `Heureux qui, comme Ulysse, a fait un beau voyage,
Ou comme cestui-là qui conquit la toison,
Et puis est retourné, plein d'usage et raison,
Vivre entre ses parents le reste de son âge !

Quand reverrai-je, hélas, de mon petit village
Fumer la cheminée, et en quelle saison
Reverrai-je le clos de ma pauvre maison,
Qui m'est une province, et beaucoup davantage ?

Plus me plaît le séjour qu'ont bâti mes aïeux,
Que des palais romains le front audacieux,
Plus que le marbre dur me plaît l'ardoise fine :

Plus mon Loire gaulois, que le Tibre latin,
Plus mon petit Liré, que le mont Palatin,
Et plus que l'air marin la douceur angevine.` },
 { id: 'labe', title: 'Je vis, je meurs', author: 'Louise Labé', year: 1555, text: `Je vis, je meurs ; je me brûle et me noie ;
J'ai chaud extrême en endurant froidure :
La vie m'est et trop molle et trop dure.
J'ai grands ennuis entremêlés de joie.

Tout à un coup je ris et je larmoie,
Et en plaisir maint grief tourment j'endure ;
Mon bien s'en va, et à jamais il dure ;
Tout en un coup je sèche et je verdoie.

Ainsi Amour inconstamment me mène ;
Et, quand je pense avoir plus de douleur,
Sans y penser je me trouve hors de peine.

Puis, quand je crois ma joie être certaine,
Et être au haut de mon désiré heur,
Il me remet en mon premier malheur.` },
 { id: 'cigale', title: 'La Cigale et la Fourmi', author: 'Jean de La Fontaine', year: 1668, text: `La Cigale, ayant chanté
Tout l'été,
Se trouva fort dépourvue
Quand la bise fut venue :
Pas un seul petit morceau
De mouche ou de vermisseau.

Elle alla crier famine
Chez la Fourmi sa voisine,
La priant de lui prêter
Quelque grain pour subsister
Jusqu'à la saison nouvelle.
« Je vous paierai, lui dit-elle,
Avant l'août, foi d'animal,
Intérêt et principal. »

La Fourmi n'est pas prêteuse :
C'est là son moindre défaut.
« Que faisiez-vous au temps chaud ?
Dit-elle à cette emprunteuse.

— Nuit et jour à tout venant
Je chantais, ne vous déplaise.
— Vous chantiez ? j'en suis fort aise.
Eh bien ! dansez maintenant. »` },
 { id: 'corbeau', title: 'Le Corbeau et le Renard', author: 'Jean de La Fontaine', year: 1668, text: `Maître Corbeau, sur un arbre perché,
Tenait en son bec un fromage.
Maître Renard, par l'odeur alléché,
Lui tint à peu près ce langage :

« Hé ! bonjour, Monsieur du Corbeau.
Que vous êtes joli ! que vous me semblez beau !
Sans mentir, si votre ramage
Se rapporte à votre plumage,
Vous êtes le Phénix des hôtes de ces bois. »

À ces mots le Corbeau ne se sent pas de joie ;
Et pour montrer sa belle voix,
Il ouvre un large bec, laisse tomber sa proie.

Le Renard s'en saisit, et dit : « Mon bon Monsieur,
Apprenez que tout flatteur
Vit aux dépens de celui qui l'écoute :
Cette leçon vaut bien un fromage, sans doute. »

Le Corbeau, honteux et confus,
Jura, mais un peu tard, qu'on ne l'y prendrait plus.` },
 { id: 'lac', title: 'Le Lac', author: 'Alphonse de Lamartine', year: 1820, text: `Ainsi, toujours poussés vers de nouveaux rivages,
Dans la nuit éternelle emportés sans retour,
Ne pourrons-nous jamais sur l'océan des âges
Jeter l'ancre un seul jour ?

Ô lac ! l'année à peine a fini sa carrière,
Et près des flots chéris qu'elle devait revoir,
Regarde ! je viens seul m'asseoir sur cette pierre
Où tu la vis s'asseoir !

Tu mugissais ainsi sous ces roches profondes,
Ainsi tu te brisais sur leurs flancs déchirés,
Ainsi le vent jetait l'écume de tes ondes
Sur ses pieds adorés.

Un soir, t'en souvient-il ? nous voguions en silence ;
On n'entendait au loin, sur l'onde et sous les cieux,
Que le bruit des rameurs qui frappaient en cadence
Tes flots harmonieux.

Tout à coup des accents inconnus à la terre
Du rivage charmé frappèrent les échos ;
Le flot fut attentif, et la voix qui m'est chère
Laissa tomber ces mots :

« Ô temps ! suspends ton vol, et vous, heures propices !
Suspendez votre cours :
Laissez-nous savourer les rapides délices
Des plus beaux de nos jours !

« Assez de malheureux ici-bas vous implorent,
Coulez, coulez pour eux ;
Prenez avec leurs jours les soins qui les dévorent ;
Oubliez les heureux.

« Mais je demande en vain quelques moments encore,
Le temps m'échappe et fuit ;
Je dis à cette nuit : Sois plus lente ; et l'aurore
Va dissiper la nuit.

« Aimons donc, aimons donc ! de l'heure fugitive,
Hâtons-nous, jouissons !
L'homme n'a point de port, le temps n'a point de rive ;
Il coule, et nous passons ! »

Temps jaloux, se peut-il que ces moments d'ivresse,
Où l'amour à longs flots nous verse le bonheur,
S'envolent loin de nous de la même vitesse
Que les jours de malheur ?

Eh quoi ! n'en pourrons-nous fixer au moins la trace ?
Quoi ! passés pour jamais ! quoi ! tout entiers perdus !
Ce temps qui les donna, ce temps qui les efface,
Ne nous les rendra plus !

Éternité, néant, passé, sombres abîmes,
Que faites-vous des jours que vous engloutissez ?
Parlez : nous rendrez-vous ces extases sublimes
Que vous nous ravissez ?

Ô lac ! rochers muets ! grottes ! forêt obscure !
Vous, que le temps épargne ou qu'il peut rajeunir,
Gardez de cette nuit, gardez, belle nature,
Au moins le souvenir !

Qu'il soit dans ton repos, qu'il soit dans tes orages,
Beau lac, et dans l'aspect de tes riants coteaux,
Et dans ces noirs sapins, et dans ces rocs sauvages
Qui pendent sur tes eaux.

Qu'il soit dans le zéphyr qui frémit et qui passe,
Dans les bruits de tes bords par tes bords répétés,
Dans l'astre au front d'argent qui blanchit ta surface
De ses molles clartés.

Que le vent qui gémit, le roseau qui soupire,
Que les parfums légers de ton air embaumé,
Que tout ce qu'on entend, l'on voit ou l'on respire,
Tout dise : Ils ont aimé !` },
 { id: 'tristesse', title: 'Tristesse', author: 'Alfred de Musset', year: 1840, text: `J'ai perdu ma force et ma vie,
Et mes amis et ma gaieté ;
J'ai perdu jusqu'à la fierté
Qui faisait croire à mon génie.

Quand j'ai connu la Vérité,
J'ai cru que c'était une amie ;
Quand je l'ai comprise et sentie,
J'en étais déjà dégoûté.

Et pourtant elle est éternelle,
Et ceux qui se sont passés d'elle
Ici-bas ont tout ignoré.

Dieu parle, il faut qu'on lui réponde.
Le seul bien qui me reste au monde
Est d'avoir quelquefois pleuré.` },
 { id: 'desdichado', title: 'El Desdichado', author: 'Gérard de Nerval', year: 1854, text: `Je suis le Ténébreux, — le Veuf, — l'Inconsolé,
Le Prince d'Aquitaine à la Tour abolie :
Ma seule Étoile est morte, — et mon luth constellé
Porte le Soleil noir de la Mélancolie.

Dans la nuit du Tombeau, Toi qui m'as consolé,
Rends-moi le Pausilippe et la mer d'Italie,
La fleur qui plaisait tant à mon cœur désolé,
Et la treille où le Pampre à la Rose s'allie.

Suis-je Amour ou Phébus ?… Lusignan ou Biron ?
Mon front est rouge encor du baiser de la Reine ;
J'ai rêvé dans la Grotte où nage la Sirène…

Et j'ai deux fois vainqueur traversé l'Achéron :
Modulant tour à tour sur la lyre d'Orphée
Les soupirs de la Sainte et les cris de la Fée.` },
 { id: 'demain', title: 'Demain, dès l\'aube…', author: 'Victor Hugo', year: 1856, text: `Demain, dès l'aube, à l'heure où blanchit la campagne,
Je partirai. Vois-tu, je sais que tu m'attends.
J'irai par la forêt, j'irai par la montagne.
Je ne puis demeurer loin de toi plus longtemps.

Je marcherai les yeux fixés sur mes pensées,
Sans rien voir au dehors, sans entendre aucun bruit,
Seul, inconnu, le dos courbé, les mains croisées,
Triste, et le jour pour moi sera comme la nuit.

Je ne regarderai ni l'or du soir qui tombe,
Ni les voiles au loin descendant vers Harfleur,
Et quand j'arriverai, je mettrai sur ta tombe
Un bouquet de houx vert et de bruyère en fleur.` },
 { id: 'saadi', title: 'Les Roses de Saadi', author: 'Marceline Desbordes-Valmore', year: 1860, text: `J'ai voulu ce matin te rapporter des roses ;
Mais j'en avais tant pris dans mes ceintures closes
Que les nœuds trop serrés n'ont pu les contenir.

Les nœuds ont éclaté. Les roses envolées
Dans le vent, à la mer s'en sont toutes allées.
Elles ont suivi l'eau pour ne plus revenir.

La vague en a paru rouge et comme enflammée.
Ce soir, ma robe encore en est tout embaumée…
Respires-en sur moi l'odorant souvenir.` },
 { id: 'albatros', title: 'L\'Albatros', author: 'Charles Baudelaire', year: 1861, text: `Souvent, pour s'amuser, les hommes d'équipage
Prennent des albatros, vastes oiseaux des mers,
Qui suivent, indolents compagnons de voyage,
Le navire glissant sur les gouffres amers.

À peine les ont-ils déposés sur les planches,
Que ces rois de l'azur, maladroits et honteux,
Laissent piteusement leurs grandes ailes blanches
Comme des avirons traîner à côté d'eux.

Ce voyageur ailé, comme il est gauche et veule !
Lui, naguère si beau, qu'il est comique et laid !
L'un agace son bec avec un brûle-gueule,
L'autre mime, en boitant, l'infirme qui volait !

Le Poète est semblable au prince des nuées
Qui hante la tempête et se rit de l'archer ;
Exilé sur le sol au milieu des huées,
Ses ailes de géant l'empêchent de marcher.` },
 { id: 'harmonie', title: 'Harmonie du soir', author: 'Charles Baudelaire', year: 1857, text: `Voici venir les temps où vibrant sur sa tige
Chaque fleur s'évapore ainsi qu'un encensoir ;
Les sons et les parfums tournent dans l'air du soir ;
Valse mélancolique et langoureux vertige !

Chaque fleur s'évapore ainsi qu'un encensoir ;
Le violon frémit comme un cœur qu'on afflige ;
Valse mélancolique et langoureux vertige !
Le ciel est triste et beau comme un grand reposoir.

Le violon frémit comme un cœur qu'on afflige,
Un cœur tendre, qui hait le néant vaste et noir !
Le ciel est triste et beau comme un grand reposoir ;
Le soleil s'est noyé dans son sang qui se fige.

Un cœur tendre, qui hait le néant vaste et noir,
Du passé lumineux recueille tout vestige !
Le soleil s'est noyé dans son sang qui se fige…
Ton souvenir en moi luit comme un ostensoir !` },
 { id: 'invitation', title: 'L\'Invitation au voyage', author: 'Charles Baudelaire', year: 1857, text: `Mon enfant, ma sœur,
Songe à la douceur
D'aller là-bas vivre ensemble !
Aimer à loisir,
Aimer et mourir
Au pays qui te ressemble !

Les soleils mouillés
De ces ciels brouillés
Pour mon esprit ont les charmes
Si mystérieux
De tes traîtres yeux,
Brillant à travers leurs larmes.

Là, tout n'est qu'ordre et beauté,
Luxe, calme et volupté.

Des meubles luisants,
Polis par les ans,
Décoreraient notre chambre ;
Les plus rares fleurs
Mêlant leurs odeurs
Aux vagues senteurs de l'ambre,

Les riches plafonds,
Les miroirs profonds,
La splendeur orientale,
Tout y parlerait
À l'âme en secret
Sa douce langue natale.

Là, tout n'est qu'ordre et beauté,
Luxe, calme et volupté.

Vois sur ces canaux
Dormir ces vaisseaux
Dont l'humeur est vagabonde ;
C'est pour assouvir
Ton moindre désir
Qu'ils viennent du bout du monde.

— Les soleils couchants
Revêtent les champs,
Les canaux, la ville entière,
D'hyacinthe et d'or ;
Le monde s'endort
Dans une chaude lumière.

Là, tout n'est qu'ordre et beauté,
Luxe, calme et volupté.` },
 { id: 'reve', title: 'Mon rêve familier', author: 'Paul Verlaine', year: 1866, text: `Je fais souvent ce rêve étrange et pénétrant
D'une femme inconnue, et que j'aime, et qui m'aime,
Et qui n'est, chaque fois, ni tout à fait la même
Ni tout à fait une autre, et m'aime et me comprend.

Car elle me comprend, et mon cœur, transparent
Pour elle seule, hélas ! cesse d'être un problème
Pour elle seule, et les moiteurs de mon front blême,
Elle seule les sait rafraîchir, en pleurant.

Est-elle brune, blonde ou rousse ? — Je l'ignore.
Son nom ? Je me souviens qu'il est doux et sonore
Comme ceux des aimés que la Vie exila.

Son regard est pareil au regard des statues,
Et, pour sa voix, lointaine, et calme, et grave, elle a
L'inflexion des voix chères qui se sont tues.` },
 { id: 'automne', title: 'Chanson d\'automne', author: 'Paul Verlaine', year: 1866, text: `Les sanglots longs
Des violons
De l'automne
Blessent mon cœur
D'une langueur
Monotone.

Tout suffocant
Et blême, quand
Sonne l'heure,
Je me souviens
Des jours anciens
Et je pleure ;

Et je m'en vais
Au vent mauvais
Qui m'emporte
Deçà, delà,
Pareil à la
Feuille morte.` },
 { id: 'pleure', title: 'Il pleure dans mon cœur', author: 'Paul Verlaine', year: 1874, text: `Il pleure dans mon cœur
Comme il pleut sur la ville ;
Quelle est cette langueur
Qui pénètre mon cœur ?

Ô bruit doux de la pluie
Par terre et sur les toits !
Pour un cœur qui s'ennuie,
Ô le chant de la pluie !

Il pleure sans raison
Dans ce cœur qui s'écœure.
Quoi ! nulle trahison ?…
Ce deuil est sans raison.

C'est bien la pire peine
De ne savoir pourquoi
Sans amour et sans haine
Mon cœur a tant de peine !` },
 { id: 'brise', title: 'Brise marine', author: 'Stéphane Mallarmé', year: 1866, text: `La chair est triste, hélas ! et j'ai lu tous les livres.
Fuir ! là-bas fuir ! Je sens que des oiseaux sont ivres
D'être parmi l'écume inconnue et les cieux !
Rien, ni les vieux jardins reflétés par les yeux

Ne retiendra ce cœur qui dans la mer se trempe
Ô nuits ! ni la clarté déserte de ma lampe
Sur le vide papier que la blancheur défend
Et ni la jeune femme allaitant son enfant.

Je partirai ! Steamer balançant ta mâture,
Lève l'ancre pour une exotique nature !
Un Ennui, désolé par les cruels espoirs,
Croit encore à l'adieu suprême des mouchoirs !

Et, peut-être, les mâts, invitant les orages,
Sont-ils de ceux qu'un vent penche sur les naufrages
Perdus, sans mâts, sans mâts, ni fertiles îlots…
Mais, ô mon cœur, entends le chant des matelots !` },
 { id: 'conquerants', title: 'Les Conquérants', author: 'José-Maria de Heredia', year: 1893, text: `Comme un vol de gerfauts hors du charnier natal,
Fatigués de porter leurs misères hautaines,
De Palos de Moguer, routiers et capitaines
Partaient, ivres d'un rêve héroïque et brutal.

Ils allaient conquérir le fabuleux métal
Que Cipango mûrit dans ses mines lointaines,
Et les vents alizés inclinaient leurs antennes
Aux bords mystérieux du monde Occidental.

Chaque soir, espérant des lendemains épiques,
L'azur phosphorescent de la mer des Tropiques
Enchantait leur sommeil d'un mirage doré ;

Ou, penchés à l'avant des blanches caravelles,
Ils regardaient monter en un ciel ignoré
Du fond de l'Océan des étoiles nouvelles.` },
 { id: 'dormeur', title: 'Le Dormeur du val', author: 'Arthur Rimbaud', year: 1870, text: `C'est un trou de verdure où chante une rivière,
Accrochant follement aux herbes des haillons
D'argent ; où le soleil, de la montagne fière,
Luit : c'est un petit val qui mousse de rayons.

Un soldat jeune, bouche ouverte, tête nue,
Et la nuque baignant dans le frais cresson bleu,
Dort ; il est étendu dans l'herbe, sous la nue,
Pâle dans son lit vert où la lumière pleut.

Les pieds dans les glaïeuls, il dort. Souriant comme
Sourirait un enfant malade, il fait un somme :
Nature, berce-le chaudement : il a froid.

Les parfums ne font pas frissonner sa narine ;
Il dort dans le soleil, la main sur sa poitrine,
Tranquille. Il a deux trous rouges au côté droit.` },
 { id: 'boheme', title: 'Ma Bohème', author: 'Arthur Rimbaud', year: 1870, text: `Je m'en allais, les poings dans mes poches crevées ;
Mon paletot aussi devenait idéal ;
J'allais sous le ciel, Muse ! et j'étais ton féal ;
Oh ! là ! là ! que d'amours splendides j'ai rêvées !

Mon unique culotte avait un large trou.
— Petit-Poucet rêveur, j'égrenais dans ma course
Des rimes. Mon auberge était à la Grande-Ourse.
— Mes étoiles au ciel avaient un doux frou-frou

Et je les écoutais, assis au bord des routes,
Ces bons soirs de septembre où je sentais des gouttes
De rosée à mon front, comme un vin de vigueur ;

Où, rimant au milieu des ombres fantastiques,
Comme des lyres je tirais les élastiques
De mes souliers blessés, un pied près de mon cœur !` },
];
/* strophes, apostrophes typographiques, du plus court au plus long */
const POEMS = POEMS_RAW.map(p => ({ ...p, title: p.title.replace(/'/g, '’'), stanzas: p.text.replace(/'/g, '’').split(/\n\s*\n/).map(s => s.split('\n').map(l => l.trim()).filter(Boolean)) }))
  .sort((a, b) => a.text.length - b.text.length);

/* ---------- Poésie : apprendre par cœur sans clic ni voix ----------
   Boule de neige minutée : lire, réciter avec les initiales, vérifier, puis sans aide.
   Révisions espacées (J+1, 3, 7, 14, 30, 60). Pause automatique pendant les efforts durs. */
/* Apprentissage mains libres : briques communes aux poèmes et aux cartes mémoire. */
const STUDY = {
  IVL: [0, 1, 3, 7, 14, 30, 60], // jours avant la révision suivante, selon le niveau
  due: lvl => Date.now() + STUDY.IVL[lvl] * 864e5 - 3 * 36e5, // 3 h de marge : la révision tombe le soir prévu
  // pendant un effort dur (≥ 95 % de FTP), tout se met en attente ; renvoie true tant qu'il faut attendre
  gate(st, r, hard, onResume) {
    if (r.paused || r.cd > 0) return true;
    if (hard) { if (!st.hold) { st.hold = true; st.el = 0; st.dirty = true; } return true; }
    if (st.hold) { st.hold = false; st.el = 0; st.dirty = true; if (onResume) onResume(); }
    return false;
  },
  holdMsg: what => `Effort ! ${what}, reprise à la récup.`,
};
const IVL = STUDY.IVL;
const PSPD = { lente: 1.35, normale: 1, rapide: .8 };
const lineT = l => (1.6 + l.length * .085) * (PSPD[prefs.pSpeed] || 1);           // secondes pour dire un vers
const sumT = ls => ls.reduce((a, l) => a + lineT(l), 0);
const hintOf = l => l.replace(/[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+/g, w => w[0] + '·'.repeat(Math.min(w.length - 1, 5)));
const pget = () => store.get('poems', { cur: null, p: {} });
const pset = P => store.set('poems', P);
function pState(P, id) { const po = POEMS.find(x => x.id === id); P.p[id] = P.p[id] || { st: [] }; const s = P.p[id].st; while (s.length < po.stanzas.length) s.push({ lvl: 0, due: 0, n: 0 }); return P.p[id]; }
const poemDone = (P, po) => { const q = P.p[po.id]; return !!q && q.st.length >= po.stanzas.length && q.st.every(s => s.lvl >= 3); };
function curPoem(P) { const c = POEMS.find(x => x.id === P.cur); if (c && !poemDone(P, c)) return c; return POEMS.find(x => !poemDone(P, x)) || POEMS[0]; }
/* prochain travail : une révision échue en priorité, sinon la strophe nouvelle suivante */
function nextJob(P, skip) {
  const now = Date.now(), due = [];
  for (const po of POEMS) { const q = P.p[po.id]; if (!q) continue; q.st.forEach((s, i) => { if (s.lvl > 0 && s.due <= now && !skip.has(po.id + i)) due.push({ po, i, s }); }); }
  due.sort((a, b) => a.s.due - b.s.due);
  if (due.length) return { po: due[0].po, i: due[0].i, review: true };
  const po = curPoem(P), q = pState(P, po.id), i = q.st.findIndex((s, k) => s.lvl === 0 && !skip.has(po.id + k));
  return i < 0 ? null : { po, i, review: false };
}
function stepsFor(job, P) {
  const L = job.po.stanzas[job.i], S = [], q = pState(P, job.po.id);
  const st = (k, upto, label, dur, focus) => S.push({ k, upto, label, dur, focus });
  if (!job.review) {
    st('full', L.length - 1, 'Lis la strophe deux fois, tranquillement', sumT(L) * 2 + 2);
    for (let i = 0; i < L.length; i++) {
      st('learn', i, `Lis le vers ${i + 1}`, lineT(L[i]) * 1.8 + 1, i);
      st('hint', i, i ? `Récite les vers 1 à ${i + 1}, aidé des initiales` : 'Récite le vers 1, aidé des initiales', sumT(L.slice(0, i + 1)) * 1.25 + 1.5);
      st('check', i, 'Vérifie', 2.5 + i * .4);
    }
  } else if (q.st[job.i].lvl < 3) {
    st('hint', L.length - 1, 'Révision : récite avec les initiales', sumT(L) * 1.25 + 1.5);
    st('check', L.length - 1, 'Vérifie', 3);
  }
  st('blank', L.length - 1, job.review ? 'Révision : récite la strophe sans aide' : 'Récite la strophe sans aide', sumT(L) * 1.3 + 2);
  st('check', L.length - 1, 'Vérifie', 3.5);
  if (!job.review && job.i > 0 && q.st[job.i - 1].lvl > 0) { st('chain', L.length - 1, `Enchaîne les strophes ${job.i} et ${job.i + 1} sans aide`, (sumT(job.po.stanzas[job.i - 1]) + sumT(L)) * 1.3 + 2); st('chaincheck', L.length - 1, 'Vérifie', 5); }
  return S;
}
/* à appeler à chaque image pendant la séance */
function poemStep(r, dt, hard) {
  if (!r.poem) return;
  const ps = r.ps || (r.ps = { job: null, steps: [], si: 0, el: 0, skip: new Set(), done: 0 });
  if (!ps.job) {
    const P = pget(); ps.job = nextJob(P, ps.skip);
    if (!ps.job) { ps.idle = true; return; }
    ps.idle = false; ps.steps = stepsFor(ps.job, P); ps.si = 0; ps.el = 0; ps.dirty = true;
  }
  if (STUDY.gate(ps, r, hard)) return;
  ps.el += dt;
  const cur = ps.steps[ps.si];
  if (ps.el >= cur.dur) {
    ps.si++; ps.el = 0; ps.dirty = true;
    if (ps.si >= ps.steps.length) { // strophe terminée
      const P = pget(), q = pState(P, ps.job.po.id), s = q.st[ps.job.i];
      s.lvl = Math.min(6, s.lvl + 1); s.n++; s.due = STUDY.due(s.lvl);
      if (!ps.job.review) P.cur = ps.job.po.id;
      pset(P); store.set('poemsAt', Date.now());
      ps.skip.add(ps.job.po.id + ps.job.i); ps.done++; r.poemDone = (r.poemDone || 0) + 1;
      toast(ps.job.review ? 'Strophe révisée ✓' : `Strophe ${ps.job.i + 1} de « ${ps.job.po.title} » apprise ✓`);
      ps.job = null;
    }
  }
}
function paintPoem(r) {
  const box = $('#poem'); if (!box) return;
  const on = !!(r && r.poem && !r.done); box.classList.toggle('hide', !on);
  $('#dash').classList.toggle('withpoem', on || !!(r && r.geo && !r.done)); $('#ride').classList.toggle('study', on || !!(r && r.geo && !r.done));
  if (!on) return;
  const ps = r.ps;
  if (!ps || ps.idle || !ps.job) { if (ps && ps.dirty !== 'idle') { box.innerHTML = '<p class="plab">Tout est su ou révisé pour aujourd’hui. Bravo ! Profite de la route.</p>'; ps.dirty = 'idle'; } return; }
  const cur = ps.steps[ps.si] || ps.steps[ps.steps.length - 1];
  $('#poem').style.setProperty('--pf', (ps.hold ? 0 : clamp(ps.el / cur.dur, 0, 1)).toFixed(3));
  if (!ps.dirty) return; ps.dirty = false;
  const po = ps.job.po, L = po.stanzas[ps.job.i];
  let lines;
  if (cur.k === 'full' || cur.k === 'check' || cur.k === 'chaincheck') lines = (cur.k === 'chaincheck' ? [...po.stanzas[ps.job.i - 1], '', ...L] : L.slice(0, cur.upto + 1)).map(l => l ? `<p class="pl ${cur.k === 'full' ? '' : 'ok'}">${esc(l)}</p>` : '<p class="pl sp"></p>');
  else if (cur.k === 'learn') lines = L.slice(0, cur.upto + 1).map((l, i) => `<p class="pl ${i === cur.focus ? 'focus' : 'hint'}">${esc(i === cur.focus ? l : hintOf(l))}</p>`);
  else if (cur.k === 'hint') lines = L.slice(0, cur.upto + 1).map(l => `<p class="pl hint">${esc(hintOf(l))}</p>`);
  else { const n = cur.k === 'chain' ? po.stanzas[ps.job.i - 1].length + 1 + L.length : L.length; lines = Array.from({ length: n }, () => '<p class="pl blank"><i></i></p>'); }
  const head = `<div class="phead"><b>${esc(po.title)}</b><span>${esc(po.author)} · strophe ${ps.job.i + 1}/${po.stanzas.length}${ps.job.review ? ' · révision' : ''}</span></div>`;
  box.innerHTML = head + (ps.hold ? `<p class="plab hold">${STUDY.holdMsg('Le poème t’attend')}</p>` : `<p class="plab">${esc(cur.label)}</p>`) + `<div class="plines">${lines.join('')}</div><div class="pbar"><i></i></div>`;
}
/* accueil : la liste des poèmes */
function paintPoems() {
  const P = pget(), c = curPoem(P), now = Date.now();
  let dueN = 0, learned = 0, total = 0;
  for (const po of POEMS) { const q = P.p[po.id]; total += po.stanzas.length; if (q) for (const s of q.st) { if (s.lvl > 0) learned++; if (s.lvl > 0 && s.due <= now) dueN++; } }
  $('#poemSum').textContent = `${learned} strophe${learned > 1 ? 's' : ''} apprise${learned > 1 ? 's' : ''} sur ${total}` + (dueN ? ` · ${dueN} révision${dueN > 1 ? 's' : ''} à faire` : '');
  $('#poemList').innerHTML = POEMS.map(po => {
    const q = P.p[po.id], n = q ? q.st.filter(s => s.lvl > 0).length : 0, su = poemDone(P, po), isC = po.id === c.id;
    return `<button data-poem="${po.id}" class="${isC ? 'on' : ''}"><span><b>${esc(po.title)}</b><small>${esc(po.author)} · ${po.stanzas.length} strophe${po.stanzas.length > 1 ? 's' : ''}</small></span><em>${su ? 'Su ✓' : isC ? 'En cours' : n ? `${n}/${po.stanzas.length}` : ''}</em><i style="width:${n / po.stanzas.length * 100}%"></i></button>`;
  }).join('');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-poem]'); if (!b) return;
  const P = pget(); P.cur = b.dataset.poem; pset(P); store.set('poemsAt', Date.now()); paintPoems();
});
