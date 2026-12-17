import {
  BuiltinSigilId,
  MatrixSettings,
  Path22,
  PersistedAppState,
  SephirahDefinition,
  SphereCode,
  SphereProgress,
} from '../types/sephiroth';

export const SPHERE_ORDER: SphereCode[] = [
  'KE',
  'CH',
  'BI',
  'DA',
  'CS',
  'GE',
  'TI',
  'NE',
  'HO',
  'YE',
  'MA',
];

export const SEPHIROTH_DEFINITIONS: SephirahDefinition[] = [
  {
    id: 1,
    code: 'KE',
    name: 'Kether',
    hebrew: 'כתר',
    title: 'La Couronne',
    pillar: 'Équilibre',
    world: 'Atziluth',
    color: '#14B8A6',
    anchor: 'Sommet de la tête',
    description:
      "Unité fondamentale, dissolution de la séparation entre pensée, parole et acte. Humilité souveraine et silence originel d'où émane toute intention pure.",
    keyAptitudes: [
      'Alignement absolu entre pensée, parole et action',
      'Détachement lucide face aux fluctuations de l’ego',
      'Présence silencieuse et clarté sans effort',
      'Humilité souveraine au service du réel',
    ],
    strengths: [
      'Sérénité inébranlable',
      'Alignement absolu',
      'Détachement lucide',
      'Présence silencieuse',
    ],
    strongestAxis: 'Unité silencieuse et souveraineté intérieure',
    kliphahName: 'Thaumiel',
    kliphahTitle: 'Les Forces Duales en Conflit',
    weaknesses: [
      'Dualité fanatique (« nous contre eux »)',
      'Orgueil spirituel et sentiment de supériorité',
      'Dissociation de la réalité terrestre et quotidienne',
      'Dogmatisme absolu fermé à la remise en question',
    ],
    challenge51:
      'Agir pendant 24h en alignement total sans revendiquer aucun mérite, ni chercher à convaincre ou diviser.',
    somaticExercise:
      'Assis colonne droite, relâcher le cuir chevelu et la nuque, respiration silencieuse 5-2-7 pendant 2 minutes en sentant l’axe couronne-sol.',
    somaticDurationSec: 120,
    tikkounQuestion:
      'Où ai-je récemment confondu élévation spirituelle et fuite du réel, et quel acte humble restaure l’unité aujourd’hui ?',
    x: 320,
    y: 112,
  },
  {
    id: 2,
    code: 'CH',
    name: 'Chokhmah',
    hebrew: 'חכמה',
    title: 'La Sagesse',
    pillar: 'Miséricorde',
    world: 'Atziluth',
    color: '#F97316',
    anchor: 'Hémisphère cérébral droit',
    description:
      "Éclair d'intuition pure, impulsion créatrice originelle avant sa mise en mots ou en règles. Source de la vision vive qui précède la structure.",
    keyAptitudes: [
      'Perception directe de l’essentiel avant l’analyse',
      'Impulsion créatrice originale et non imitative',
      'Ouverture radicale à la nouveauté féconde',
      'Traduction rapide d’un éclair intuitif en direction',
    ],
    strengths: [
      'Lucidité instantanée',
      'Génie créatif',
      'Ouverture radicale au neuf',
      'Perception directe de l’essentiel',
    ],
    strongestAxis: 'Éclair de lucidité créatrice instantanée',
    kliphahName: 'Ghagiel',
    kliphahTitle: 'Les Entraves de la Confusion',
    weaknesses: [
      'Brillance stérile qui tourne à vide',
      'Confusion mentale et dispersion conceptuelle',
      'Idées géniales jamais incarnées dans la matière',
      'Sophisme séduisant mais déconnecté des faits',
    ],
    challenge51:
      'Capturer une intuition brute en 1 phrase, puis la traduire immédiatement en 1 action concrète dans Malkuth.',
    somaticExercise:
      'Regard périphérique ouvert (défocalisation douce sur un point neutre pendant 90s) pour calmer l’analyse linéaire et ouvrir la perception globale.',
    somaticDurationSec: 90,
    tikkounQuestion:
      'Quelle intuition récurrente ai-je laissée à l’état théorique, et quelle première preuve matérielle puis-je en livrer maintenant ?',
    x: 528,
    y: 232,
  },
  {
    id: 3,
    code: 'BI',
    name: 'Binah',
    hebrew: 'בינה',
    title: "L'Intelligence / Compréhension",
    pillar: 'Rigueur',
    world: 'Beriah',
    color: '#0EA5E9',
    anchor: 'Hémisphère cérébral gauche',
    description:
      'Compréhension systémique des lois, des cycles et des causes profondes. Donne une forme viable, durable et structurée aux intuitions brutes.',
    keyAptitudes: [
      'Lecture systémique des causes et conséquences',
      'Patience stratégique sur les cycles longs',
      'Architecture mentale rigoureuse et falsifiable',
      'Acceptation intelligente des limites réelles',
    ],
    strengths: [
      'Maturité lucide',
      'Patience stratégique',
      'Vision structurelle',
      'Acceptation intelligente des limites',
    ],
    strongestAxis: 'Architecture systémique des cycles profonds',
    kliphahName: 'Satariel',
    kliphahTitle: 'Le Voile qui Dissimule',
    weaknesses: [
      'Intellect devenu prison opaque et froide',
      'Dogmatisme rigide incapable d’évoluer',
      'Systèmes complexes qui coupent du réel vécu',
      'Cynisme de la tour d’ivoire',
    ],
    challenge51:
      'Déconstruire une de ses propres certitudes fortes en argumentant honnêtement le point de vue opposé.',
    somaticExercise:
      '3 minutes de silence visuel (yeux fermés, zéro écran), observation détachée du flux de pensées sans commenter ni juger.',
    somaticDurationSec: 180,
    tikkounQuestion:
      'Quelle certitude rigide me protège de l’inconfort, et quelle loi systémique m’apparaît quand je l’observe sans filtre ?',
    x: 112,
    y: 232,
  },
  {
    id: 11,
    code: 'DA',
    name: "Da'at",
    hebrew: 'דעת',
    title: 'La Connaissance (Sphère Cachée)',
    pillar: 'Équilibre',
    world: 'Beriah',
    color: '#38BDF8',
    anchor: 'Gorge / Nuque (Pont de l’Abîme)',
    description:
      "Sphère cachée située dans l'Abîme entre le triangle supérieur (Kether-Chokhmah-Binah) et Tiferet. Synthèse vivante où le savoir devient être incarné. S'illumine lorsque les sphères 10 à 4 atteignent ≥ 7.0/10.",
    keyAptitudes: [
      'Traversée lucide de l’Abîme sans perte de centre',
      'Synthèse immédiate entre intuition (Chokhmah) et forme (Binah)',
      'Parole créatrice pleinement habitée et responsable',
      'Intégration des paradoxes sans clivage',
    ],
    strengths: [
      'Connaissance directe incarnée',
      'Mémoire vivante des cycles',
      'Intégration de l’ombre sans peur',
      'Clarté dans l’incertitude totale',
    ],
    strongestAxis: 'Pont alchimique entre compréhension et réalité',
    kliphahName: 'Belial (Abîme)',
    kliphahTitle: 'Le Vide Sans Joug',
    weaknesses: [
      'Savoir accumulé sans transformation intérieure',
      'Dissociation froide face à l’inconnu',
      'Illusion d’omniscience et vertige nihiliste',
      'Rupture entre connaissance mentale et éthique vécue',
    ],
    challenge51:
      'Exposer une zone d’ignorance radicale dans un domaine important et l’explorer par l’expérience directe plutôt que par la théorie.',
    somaticExercise:
      'Relâchement cervical lent + 6 expirations vocalisées douces (« Hmmm ») en ressentant la résonance entre la gorge et le sternum (90s).',
    somaticDurationSec: 90,
    tikkounQuestion:
      'Quel savoir abstrait dois-je cesser de répéter pour enfin le vivre à travers le risque concret de l’Abîme ?',
    x: 320,
    y: 232,
    isHidden: true,
  },
  {
    id: 4,
    code: 'CS',
    name: 'Chesed',
    hebrew: 'חסד',
    title: 'La Bonté / Miséricorde',
    pillar: 'Miséricorde',
    world: 'Beriah',
    color: '#8B5CF6',
    anchor: 'Bras droit',
    description:
      'Expansion, générosité lucide, vision large, pardon actif et construction durable au service du collectif. Force d’abondance ordonnée.',
    keyAptitudes: [
      'Générosité souveraine sans attente de dette',
      'Leadership bienveillant et vision à long terme',
      'Pardon lucide qui libère l’énergie bloquée',
      'Création d’alliances fécondes et durables',
    ],
    strengths: [
      'Altruisme mature',
      'Leadership bienveillant',
      'Confiance constructive',
      "Ouverture d'esprit",
    ],
    strongestAxis: 'Expansion généreuse et construction durable',
    kliphahName: "Gha'agsheblah",
    kliphahTitle: 'Les Briseurs par Excès',
    weaknesses: [
      'Amour possessif ou étouffant',
      'Générosité intéressée cherchant contrôle ou gratitude',
      'Naïveté sans frontières ni discernement',
      'Dispersion dans le sauvetage compulsif d’autrui',
    ],
    challenge51:
      'Poser un acte de contribution concret et anonyme, sans attente de retour ni validation.',
    somaticExercise:
      'Ouverture thoracique consciente (bras ouverts, épaules basses) + 5 respirations profondes de gratitude sobre (90s).',
    somaticDurationSec: 90,
    tikkounQuestion:
      'Où ma générosité cache-t-elle un besoin d’approbation, et comment puis-je donner avec clarté et liberté totale ?',
    x: 426,
    y: 294,
  },
  {
    id: 5,
    code: 'GE',
    name: 'Geburah',
    hebrew: 'גבורה',
    title: 'La Force / Rigueur',
    pillar: 'Rigueur',
    world: 'Yetzirah',
    color: '#EAB308',
    anchor: 'Bras gauche',
    description:
      "Discernement tranchant, courage moral, justice, discipline ferme et art de poser des limites nettes. Feu purificateur qui taille l'inutile.",
    keyAptitudes: [
      'Courage moral face aux décisions impopulaires',
      'Limites saines exprimées avec calme absolu',
      'Élimination chirurgicale du superflu et des fuites',
      'Justice intérieure sans cruauté ni complaisance',
    ],
    strengths: [
      'Maîtrise de soi',
      "Protection de l'essentiel",
      'Courage face à la vérité',
      'Élimination du superflu',
    ],
    strongestAxis: 'Discernement tranchant et discipline souveraine',
    kliphahName: 'Golachab',
    kliphahTitle: 'Les Corps Enflammés',
    weaknesses: [
      'Colère destructrice et impulsivité brûlante',
      'Rigidité cruelle envers soi-même ou autrui',
      'Jugement impitoyable sans miséricorde',
      'Force brute exercée sans justice ni mesure',
    ],
    challenge51:
      'Dire un « non » clair et nécessaire avec calme absolu, sans agressivité ni culpabilité.',
    somaticExercise:
      'Contraction musculaire isométrique consciente (10s) suivie d’un relâchement total des épaules et mâchoires — 3 cycles complets (90s).',
    somaticDurationSec: 90,
    tikkounQuestion:
      'Quelle limite essentielle ai-je repoussée par peur du conflit, ou quelle dureté excessive dois-je convertir en rigueur juste ?',
    x: 214,
    y: 294,
  },
  {
    id: 6,
    code: 'TI',
    name: 'Tiferet',
    hebrew: 'תפארת',
    title: 'La Beauté',
    pillar: 'Équilibre',
    world: 'Yetzirah',
    color: '#FFD700',
    anchor: 'Cœur / Plexus (Centre du Corbeau)',
    description:
      "Centre d'harmonisation de tout l'Arbre. Réconcilie mental (Hod), émotion (Netzach), rigueur (Geburah) et bonté (Chesed) dans la justesse vivante.",
    keyAptitudes: [
      'Réconciliation des polarités sans compromis mou',
      'Discernement du cœur sous pression',
      'Rayonnement calme qui stabilise un système',
      'Synthèse esthétique, éthique et stratégique',
    ],
    strengths: [
      'Cohérence intérieure',
      'Rayonnement calme',
      'Discernement du cœur',
      'Capacité de synthèse',
    ],
    strongestAxis: 'Harmonisation solaire des polarités de l’Arbre',
    kliphahName: 'Thagirion',
    kliphahTitle: 'Les Disputeurs Solaires',
    weaknesses: [
      'Conflit perpétuel alimenté par le besoin d’exister',
      'Orgueil démesuré et narcissisme héroïque',
      'Besoin d’avoir raison à tout prix',
      'Allergie subtile à la paix et à la simplicité',
    ],
    challenge51:
      'Résoudre une tension interne ou relationnelle en choisissant la justesse plutôt que la victoire de l’ego.',
    somaticExercise:
      'Cohérence cardiaque 5s inspiration / 5s expiration pendant 3 minutes, main posée sur le sternum.',
    somaticDurationSec: 180,
    tikkounQuestion:
      'Dans mon conflit actuel le plus vif, à quoi ressemble l’action juste si je retire 100 % du besoin d’avoir raison ?',
    x: 320,
    y: 472,
  },
  {
    id: 7,
    code: 'NE',
    name: 'Netzach',
    hebrew: 'נצח',
    title: 'La Victoire',
    pillar: 'Miséricorde',
    world: 'Yetzirah',
    color: '#EC4899',
    anchor: 'Jambe droite',
    description:
      "Élan vital, désir créatif, émotions motrices, endurance et capacité à traverser les obstacles dans la durée jusqu'à l'accomplissement.",
    keyAptitudes: [
      'Canalisation de l’énergie émotionnelle en création',
      'Endurance tranquille face aux résistances',
      'Courage affectif et authenticité du désir',
      'Discipline de la dopamine et du rythme vital',
    ],
    strengths: [
      'Persévérance',
      'Passion canalisée',
      'Courage émotionnel',
      'Créativité vivante',
    ],
    strongestAxis: 'Endurance créatrice et élan vital canalisé',
    kliphahName: "A'arab Zaraq",
    kliphahTitle: 'Les Corbeaux de la Dispersion',
    weaknesses: [
      'Dispersion compulsive sur dix fronts sans clôture',
      'Addictions dopaminergiques et stimuli artificiels',
      'Passion sans boussole qui épuise le système nerveux',
      'Impulsivité affective non intégrée',
    ],
    challenge51:
      'Couper une source de dopamine artificielle pendant 48h et rediriger l’élan vers une création terminée.',
    somaticExercise:
      '3 minutes de mouvement dynamique rythmé (marche rapide ou posture martiale) en observant la chaleur vitale sans téléphone.',
    somaticDurationSec: 180,
    tikkounQuestion:
      'Quelle fuite dopaminergique siphonne mon feu créatif, et quelle œuvre précise puis-je mener à terme cette semaine ?',
    x: 524,
    y: 534,
  },
  {
    id: 8,
    code: 'HO',
    name: 'Hod',
    hebrew: 'הוד',
    title: 'La Splendeur',
    pillar: 'Rigueur',
    world: 'Yetzirah',
    color: '#F43F5E',
    anchor: 'Jambe gauche',
    description:
      "Intellect analytique, précision du langage, logique, modélisation et intégrité de la parole. Clarté mentale qui nomme le réel avec exactitude.",
    keyAptitudes: [
      'Modélisation claire de problèmes complexes',
      'Intégrité radicale de la parole et des engagements',
      'Synthèse écrite chirurgicale sans détour',
      'Distinction immédiate entre fait et interprétation',
    ],
    strengths: [
      'Pensée structurée',
      'Clarté verbale',
      'Capacité de synthèse',
      'Honnêteté intellectuelle',
    ],
    strongestAxis: 'Précision analytique et intégrité de la parole',
    kliphahName: 'Samaël',
    kliphahTitle: 'Le Poison de la Rationalisation',
    weaknesses: [
      'Parole manipulatrice et rhétorique défensive',
      'Mensonge subtil par omission ou exagération',
      'Cynisme froid servant à masquer la peur',
      'Sur-analyse paralysante au service de l’ego',
    ],
    challenge51:
      'Zéro exagération et zéro excuse défensive pendant 72h ; rédiger une synthèse écrite d’une vérité évitée.',
    somaticExercise:
      'Lecture à voix haute lente avec posture droite, articulation précise et expiration contrôlée pendant 90 secondes.',
    somaticDurationSec: 90,
    tikkounQuestion:
      'Quelle histoire élégante me suis-je racontée pour justifier une inaction, et quelle est la vérité nue en une phrase ?',
    x: 116,
    y: 534,
  },
  {
    id: 9,
    code: 'YE',
    name: 'Yesod',
    hebrew: 'יסוד',
    title: 'Le Fondement',
    pillar: 'Équilibre',
    world: 'Yetzirah',
    color: '#10B981',
    anchor: 'Bassin / Vitalité',
    description:
      "Subconscient, rêves, automatismes invisibles, imagination structurante et force de connexion. Interface entre l'intention intérieure et le monde physique.",
    keyAptitudes: [
      'Reprogrammation consciente des habitudes automatiques',
      'Lecture lucide des signaux intuitifs et oniriques',
      'Hygiène relationnelle et attachement sécure',
      'Imagination dirigée vers l’incarnation concrète',
    ],
    strengths: [
      'Intuition fiable',
      'Clarté intérieure',
      'Relations saines',
      'Maîtrise des habitudes',
    ],
    strongestAxis: 'Architecture consciente des automatismes profonds',
    kliphahName: 'Gamaliel',
    kliphahTitle: 'Les Illusions Obscènes',
    weaknesses: [
      "Fantasmes d'évasion déconnectés du présent",
      'Compulsions cachées et boucles nocturnes',
      'Illusions relationnelles et projections affectives',
      'Fondation psychique instable sous stress',
    ],
    challenge51:
      'Identifier 3 réflexes inconscients répétitifs et remplacer 1 automatisme toxique par un rituel conscient.',
    somaticExercise:
      'Respiration pelvienne profonde + relâchement conscient des hanches et du bas du dos pendant 2 minutes.',
    somaticDurationSec: 120,
    tikkounQuestion:
      'Quel automatisme invisible gouverne mes décisions quand je suis fatigué, et quel rituel de remplacement je scelle dès ce soir ?',
    x: 320,
    y: 556,
  },
  {
    id: 10,
    code: 'MA',
    name: 'Malkuth',
    hebrew: 'מלכות',
    title: 'Le Royaume',
    pillar: 'Équilibre',
    world: 'Assiyah',
    color: '#39FF14',
    anchor: 'Pieds',
    description:
      "Incarnation concrète, corps, environnement physique, discipline quotidienne et passage à l'action. Réceptacle final où toute lumière devient preuve tangible.",
    keyAptitudes: [
      'Exécution quotidienne disciplinée et mesurable',
      'Souveraineté sur le sommeil, le corps et l’espace',
      'Fiabilité matérielle et tenue stricte des promesses',
      'Ancrage sensoriel immédiat dans l’instant présent',
    ],
    strengths: [
      'Présence réelle',
      'Stabilité matérielle',
      'Fiabilité',
      'Concrétisation',
    ],
    strongestAxis: 'Incarnation matérielle et fiabilité concrète',
    kliphahName: 'Lilith',
    kliphahTitle: 'La Reine de la Survie Aveugle',
    weaknesses: [
      'Matérialisme radical fermé à toute transcendance',
      'Survie automatique en pilote réactif',
      'Obsession du mesurable vidée de sens',
      'Coupure de tout sens supérieur et fatigue chronique',
    ],
    challenge51:
      'Mettre en ordre une fondation physique mesurable (sommeil, espace de travail ou finance) et tenir un engagement 7 jours.',
    somaticExercise:
      '2 minutes debout pieds nus au sol, respiration abdominale lente 4-4-6, scan attentif des appuis plantaires.',
    somaticDurationSec: 120,
    tikkounQuestion:
      'Quelle fondation physique négligée sabote silencieusement mon énergie, et quel engagement 7 jours je valide ici ?',
    x: 320,
    y: 662,
  },
];

export const SEPHIROTH_MAP: Record<SphereCode, SephirahDefinition> = SEPHIROTH_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<SphereCode, SephirahDefinition>
);

// Authentic 22 Paths of the Kabbalistic Tree of Life (Kircher / Golden Dawn / Sefer Yetzirah alignment)
export const PATHS_22: Path22[] = [
  { id: 11, index: 1, hebrewLetter: 'א', letterName: 'Aleph', from: 'KE', to: 'CH', archetype: 'Le Souffle Originel', elementOrPlanet: 'Air', category: 'Mère', meaning: 'Impulsion primordiale unissant la Couronne à l’éclair de Sagesse.' },
  { id: 12, index: 2, hebrewLetter: 'ב', letterName: 'Beth', from: 'KE', to: 'BI', archetype: 'Le Sanctuaire de Forme', elementOrPlanet: 'Mercure', category: 'Double', meaning: 'Canalisation directe de l’unité vers la structure systémique.' },
  { id: 13, index: 3, hebrewLetter: 'ג', letterName: 'Gimel', from: 'KE', to: 'TI', archetype: 'La Traversée de l’Abîme', elementOrPlanet: 'Lune', category: 'Double', meaning: 'Axe central traversant Da’at entre le Cœur et la Couronne.' },
  { id: 14, index: 4, hebrewLetter: 'ד', letterName: 'Daleth', from: 'CH', to: 'BI', archetype: 'La Porte de Synthèse', elementOrPlanet: 'Vénus', category: 'Double', meaning: 'Union fertile de l’intuition créatrice et de la compréhension.' },
  { id: 15, index: 5, hebrewLetter: 'ה', letterName: 'Hé', from: 'CH', to: 'TI', archetype: 'La Fenêtre Solaire', elementOrPlanet: 'Bélier', category: 'Simple', meaning: 'Illumination du cœur par l’élan intuitif pur.' },
  { id: 16, index: 6, hebrewLetter: 'ו', letterName: 'Vav', from: 'CH', to: 'CS', archetype: 'Le Pilier de Transmission', elementOrPlanet: 'Taureau', category: 'Simple', meaning: 'Descente de la Sagesse vers la générosité structurante.' },
  { id: 17, index: 7, hebrewLetter: 'ז', letterName: 'Zayin', from: 'BI', to: 'TI', archetype: 'L’Épée du Discernement', elementOrPlanet: 'Gémeaux', category: 'Simple', meaning: 'Alignement de la lucidité systémique sur le centre cardiaque.' },
  { id: 18, index: 8, hebrewLetter: 'ח', letterName: 'Cheth', from: 'BI', to: 'GE', archetype: 'Le Rempart de Rigueur', elementOrPlanet: 'Cancer', category: 'Simple', meaning: 'Descente de la compréhension des lois vers la discipline ferme.' },
  { id: 19, index: 9, hebrewLetter: 'ט', letterName: 'Teth', from: 'CS', to: 'GE', archetype: 'La Force Maîtrisée', elementOrPlanet: 'Lion', category: 'Simple', meaning: 'Équilibre dynamique entre expansion bienveillante et limite juste.' },
  { id: 20, index: 10, hebrewLetter: 'י', letterName: 'Yod', from: 'CS', to: 'TI', archetype: 'La Main Silencieuse', elementOrPlanet: 'Vierge', category: 'Simple', meaning: 'Recentrage de la bonté dans la justesse du cœur.' },
  { id: 21, index: 11, hebrewLetter: 'כ', letterName: 'Kaph', from: 'CS', to: 'NE', archetype: 'La Roue d’Abondance', elementOrPlanet: 'Jupiter', category: 'Double', meaning: 'Lien entre vision généreuse et endurance créatrice.' },
  { id: 22, index: 12, hebrewLetter: 'ל', letterName: 'Lamed', from: 'GE', to: 'TI', archetype: 'La Balance de Vérité', elementOrPlanet: 'Balance', category: 'Simple', meaning: 'Transmutation de la force rigoureuse en harmonie juste.' },
  { id: 23, index: 13, hebrewLetter: 'מ', letterName: 'Mem', from: 'GE', to: 'HO', archetype: 'Les Eaux Profondes', elementOrPlanet: 'Eau', category: 'Mère', meaning: 'Connexion entre courage moral et intégrité intellectuelle.' },
  { id: 24, index: 14, hebrewLetter: 'נ', letterName: 'Nun', from: 'TI', to: 'NE', archetype: 'La Mue Alchimique', elementOrPlanet: 'Scorpion', category: 'Simple', meaning: 'Transformation des désirs bruts par la lumière du cœur.' },
  { id: 25, index: 15, hebrewLetter: 'ס', letterName: 'Samekh', from: 'TI', to: 'YE', archetype: 'L’Alambic de Tempérance', elementOrPlanet: 'Sagittaire', category: 'Simple', meaning: 'Purification du subconscient par la cohérence centrale.' },
  { id: 26, index: 16, hebrewLetter: 'ע', letterName: 'Ayin', from: 'TI', to: 'HO', archetype: 'Le Regard Sans Voile', elementOrPlanet: 'Capricorne', category: 'Simple', meaning: 'Clarté d’analyse éclairée par la droiture du cœur.' },
  { id: 27, index: 17, hebrewLetter: 'פ', letterName: 'Pé', from: 'NE', to: 'HO', archetype: 'La Parole Libérée', elementOrPlanet: 'Mars', category: 'Double', meaning: 'Dialogue équilibré entre élan émotionnel et précision mentale.' },
  { id: 28, index: 18, hebrewLetter: 'צ', letterName: 'Tsadé', from: 'NE', to: 'YE', archetype: 'L’Étoile Directrice', elementOrPlanet: 'Verseau', category: 'Simple', meaning: 'Ancrage des élans créatifs dans des rituels durables.' },
  { id: 29, index: 19, hebrewLetter: 'ק', letterName: 'Qoph', from: 'NE', to: 'MA', archetype: 'Le Seuil Corporel', elementOrPlanet: 'Poissons', category: 'Simple', meaning: 'Incarnation de l’endurance vitale dans les gestes matériels.' },
  { id: 30, index: 20, hebrewLetter: 'ר', letterName: 'Resh', from: 'HO', to: 'YE', archetype: 'Le Miroir Solaire', elementOrPlanet: 'Soleil', category: 'Double', meaning: 'Clarté analytique appliquée aux automatismes inconscients.' },
  { id: 31, index: 21, hebrewLetter: 'ש', letterName: 'Shin', from: 'HO', to: 'MA', archetype: 'Le Feu d’Incarnation', elementOrPlanet: 'Feu', category: 'Mère', meaning: 'Passage direct du modèle mental exact à l’exécution concrète.' },
  { id: 32, index: 22, hebrewLetter: 'ת', letterName: 'Tav', from: 'YE', to: 'MA', archetype: 'Le Sceau du Royaume', elementOrPlanet: 'Saturne', category: 'Double', meaning: 'Portail final reliant le monde subtil au plan physique.' },
];

export const BUILTIN_SIGIL_CATALOG: Array<{
  id: BuiltinSigilId;
  name: string;
  subtitle: string;
  symbol: string;
}> = [
  { id: 'metatron', name: 'Cube de Métatron', subtitle: '13 cercles & géométrie des 5 solides', symbol: '✡' },
  { id: 'flowerOfLife', name: 'Fleur de Vie', subtitle: 'Rosace harmonique à 7 cercles', symbol: '❀' },
  { id: 'hexagram', name: 'Hexagramme', subtitle: 'Sceau d’union Haut / Bas', symbol: '✶' },
  { id: 'sriYantra', name: 'Sri Yantra', subtitle: 'Triangles concentriques d’éveil', symbol: '◈' },
  { id: 'hebrewLetters', name: '22 Lettres Hébraïques', subtitle: 'Aleph à Tav (Sentiers vivants)', symbol: 'א' },
  { id: 'pentagram', name: 'Pentagramme', subtitle: 'Étoile de maîtrise des 5 éléments', symbol: '☆' },
  { id: 'fibonacci', name: 'Spirale de Fibonacci', subtitle: 'Nombre d’or φ = 1.618', symbol: 'φ' },
];

export const KABBALAH_LIBRARY_TOPICS = [
  {
    id: 'ratio-5-1',
    title: "Ratio d'Évolution 5:1",
    category: 'Méthode THIRTY3',
    summary:
      "Pour chaque heure d'étude théorique, 5 actes d'incarnation mesurables (corps, parole, limite, contribution, rituel). Empêche la fuite spirituelle dans l'abstraction.",
    points: [
      '1. Défi comportemental concret à fort levier immédiat',
      '2. Ancrage somatique obligatoire (60–180s) pour engager le système nerveux',
      '3. Validation Tikkoun écrite scellée cryptographiquement en SHA-256',
    ],
  },
  {
    id: 'three-pillars',
    title: 'Les 3 Piliers de l’Arbre',
    category: 'Architecture',
    summary:
      "L'Arbre de Vie s'équilibre autour de trois axes verticaux : Rigueur (Gauche — Binah, Geburah, Hod), Miséricorde (Droite — Chokhmah, Chesed, Netzach) et Équilibre (Centre — Kether, Da'at, Tiferet, Yesod, Malkuth).",
    points: [
      'Excès de Rigueur : froideur, contrôle rigide, paralysie par l’analyse',
      'Excès de Miséricorde : dispersion, naïveté, dilution des frontières',
      'Voie Royale du Pilier Central : synthèse vivante par Tiferet (le Cœur)',
    ],
  },
  {
    id: 'four-worlds',
    title: 'Les 4 Mondes (Atziluth → Assiyah)',
    category: 'Cosmologie',
    summary:
      "Toute création descend à travers quatre plans de densité : Émanation (Atziluth), Création (Beriah), Formation (Yetzirah) et Action (Assiyah).",
    points: [
      'Atziluth (Feu) : Kether, Chokhmah — Impulsion et unité pure',
      'Beriah (Eau) : Binah, Da’at, Chesed — Lois systémiques et vision',
      'Yetzirah (Air) : Geburah, Tiferet, Netzach, Hod, Yesod — Psyché et émotions',
      'Assiyah (Terre) : Malkuth — Corps physique et preuves concrètes',
    ],
  },
  {
    id: 'daat-abyss',
    title: "Da'at & La Traversée de l'Abîme",
    category: 'Initiation',
    summary:
      "Da'at n'est pas une Sephirah ordinaire mais le point de convergence caché dans l'Abîme. Elle ne s'illumine qu'après la stabilisation solide des sept sphères inférieures (Malkuth à Chesed ≥ 7.0/10).",
    points: [
      'Empêche le court-circuit de l’ego vers les sphères supérieures',
      'Transforme le savoir intellectuel accumulé en connaissance vécue',
      'Débloque la résonance directe entre Tiferet et Kether via le sentier Gimel',
    ],
  },
  {
    id: 'pardes-method',
    title: 'Exégèse Psychologique PaRDeS',
    category: 'Journal',
    summary:
      'Méthode herméneutique en 4 couches appliquée à vos expériences quotidiennes pour extraire la structure cachée de chaque épreuve.',
    points: [
      'P — Pshat (Littéral) : les faits bruts sans interprétation émotionnelle',
      'R — Remez (Allusion) : le motif récurrent ou la synchronicité sous-jacente',
      'D — Drash (Interprétation) : la leçon psychologique ou la Kliphah révélée',
      'S — Sod (Secret) : la synthèse silencieuse et le nouvel axe d’alignement',
    ],
  },
];

export const DEFAULT_MATRIX_SETTINGS: MatrixSettings = {
  speed: 1.0,
  sigilDensity: 28,
  brightness: 0.95,
  colorMode: 'hybrid',
  showFloorGrid: true,
  builtinSigils: {
    metatron: true,
    flowerOfLife: true,
    hexagram: true,
    sriYantra: false,
    hebrewLetters: true,
    pentagram: false,
    fibonacci: true,
  },
};

export function createInitialProgress(): Record<SphereCode, SphereProgress> {
  return {
    KE: { code: 'KE', score: 4.8, questsCompleted: 0, lastSealedAt: null, lastHash: null, challengeChecked: false, somaticCompleted: false },
    CH: { code: 'CH', score: 6.2, questsCompleted: 1, lastSealedAt: '2026-12-14T08:15:00.000Z', lastHash: 'a94c71e8f203b41d', challengeChecked: false, somaticCompleted: false },
    BI: { code: 'BI', score: 6.9, questsCompleted: 1, lastSealedAt: '2026-12-14T19:40:00.000Z', lastHash: '3d8b12c409fa67e1', challengeChecked: false, somaticCompleted: false },
    DA: { code: 'DA', score: 3.5, questsCompleted: 0, lastSealedAt: null, lastHash: null, challengeChecked: false, somaticCompleted: false },
    CS: { code: 'CS', score: 7.4, questsCompleted: 2, lastSealedAt: '2026-12-15T11:20:00.000Z', lastHash: '7f1e04b9c82a315d', challengeChecked: false, somaticCompleted: false },
    GE: { code: 'GE', score: 7.2, questsCompleted: 2, lastSealedAt: '2026-12-15T17:05:00.000Z', lastHash: '5c29fa8417eb903c', challengeChecked: false, somaticCompleted: false },
    TI: { code: 'TI', score: 8.1, questsCompleted: 2, lastSealedAt: '2026-12-16T09:10:00.000Z', lastHash: '8e41d0a7f6c2b901', challengeChecked: false, somaticCompleted: false },
    NE: { code: 'NE', score: 6.8, questsCompleted: 1, lastSealedAt: '2026-12-16T14:30:00.000Z', lastHash: '1b74e9d3a58c204f', challengeChecked: false, somaticCompleted: false },
    HO: { code: 'HO', score: 7.9, questsCompleted: 2, lastSealedAt: '2026-12-16T18:50:00.000Z', lastHash: '6a30f8e1c47d9b22', challengeChecked: false, somaticCompleted: false },
    YE: { code: 'YE', score: 7.5, questsCompleted: 2, lastSealedAt: '2026-12-16T21:15:00.000Z', lastHash: '9d52c1b8e73a4f60', challengeChecked: false, somaticCompleted: false },
    MA: { code: 'MA', score: 8.5, questsCompleted: 3, lastSealedAt: '2026-12-17T06:00:00.000Z', lastHash: '296eb3c9f41a8d7e', challengeChecked: false, somaticCompleted: false },
  };
}

export function createInitialPersistedState(): PersistedAppState {
  return {
    version: 1,
    progress: createInitialProgress(),
    ledger: [
      {
        id: 'genesis-0001',
        timestamp: '2026-12-14T06:00:00.000Z',
        type: 'GENESIS',
        sphereCode: 'ALL',
        summary: 'Initialisation du Sanctuaire THIRTY3 — Arbre des Sephiroth (LocalDB)',
        prevHash: '0000000000000000000000000000000000000000000000000000000000000000',
        hash: '296eb3c9f41a8d7e5b02c9418a3f6d10e7c24a9b18f3d6c5e0a2b4f819c7d3e1',
      },
      {
        id: 'act-0002',
        timestamp: '2026-12-16T09:10:00.000Z',
        type: 'ACTIVATION',
        sphereCode: 'TI',
        summary: 'Scellement Tiferet (La Beauté) — Cohérence cardiaque & résolution sans ego',
        reflection: 'Choix de la clarté calme plutôt que de la confrontation défensive lors de la revue stratégique.',
        scoreBefore: 7.3,
        scoreAfter: 8.1,
        prevHash: '296eb3c9f41a8d7e5b02c9418a3f6d10e7c24a9b18f3d6c5e0a2b4f819c7d3e1',
        hash: '8e41d0a7f6c2b9014d93e7a25c8f10b6a3e94d7c2f1b8e5a0c3d6f9148b2e7a4',
      },
      {
        id: 'act-0003',
        timestamp: '2026-12-17T06:00:00.000Z',
        type: 'ACTIVATION',
        sphereCode: 'MA',
        summary: 'Scellement Malkuth (Le Royaume) — Engagement 7 jours discipline matinale & ancrage',
        reflection: 'Espace de travail purgé, sommeil stabilisé à 7h30, 2 minutes d’ancrage plantaire accomplies.',
        scoreBefore: 7.8,
        scoreAfter: 8.5,
        prevHash: '8e41d0a7f6c2b9014d93e7a25c8f10b6a3e94d7c2f1b8e5a0c3d6f9148b2e7a4',
        hash: 'c47f91a2e8b305d619f4c8a72e5b0d319a6c4e8f7b2d105a3c9e6f842b1d7a5c',
      },
    ],
    pardesEntries: [
      {
        id: 'pardes-seed-1',
        createdAt: '2026-12-16T20:45:00.000Z',
        sphereCode: 'TI',
        title: 'Arbitrage sous tension : rigueur vs bienveillance',
        pshat: 'Décision difficile prise à 16h sans hausser la voix ni retarder la limite nécessaire.',
        remez: 'Chaque fois que je retarde un « non » dans Geburah, la friction revient amplifiée en Thagirion.',
        drash: 'La vraie bonté (Chesed) exige une frontière nette (Geburah) ; Tiferet est leur point d’équilibre.',
        sod: 'La paix n’est pas l’absence de limite, mais la justesse silencieuse d’un axe clair.',
        hash: '7b3e91c4a0f82d65e1c4b9a8730f2e1d5c8a4b6e90f3a2c7d1e8b4f602a9c5d3',
      },
    ],
    customSigils: [],
    matrixSettings: DEFAULT_MATRIX_SETTINGS,
  };
}
