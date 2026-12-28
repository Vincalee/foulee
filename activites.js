// Les noms français des activités, et la façon d'écrire durées et distances.
const Activites = (() => {
  const COURSES = { route: 'Course', trail: 'Trail', tapis: 'Tapis' };

  // Les types de Garmin. Un type absent d'ici s'affiche « Autre activité ».
  const NOMS = {
    walking: 'Marche', casual_walking: 'Marche', speed_walking: 'Marche rapide', indoor_walking: 'Marche sur tapis',
    treadmill_walking: 'Marche sur tapis', hiking: 'Randonnée', rucking: 'Marche avec sac', snow_shoe: 'Raquettes',
    snowshoeing: 'Raquettes', mountaineering: 'Alpinisme',

    cycling: 'Vélo', road_biking: 'Vélo de route', mountain_biking: 'VTT', gravel_cycling: 'Gravel',
    indoor_cycling: 'Vélo d\'intérieur', virtual_ride: 'Vélo virtuel', cyclocross: 'Cyclo-cross',
    downhill_biking: 'VTT de descente', track_cycling: 'Vélo sur piste', recumbent_cycling: 'Vélo couché', bmx: 'BMX',
    e_bike_fitness: 'Vélo électrique', e_bike_mountain: 'VTT électrique', hand_cycling: 'Handbike', bike_commute: 'Trajet à vélo',

    strength_training: 'Renforcement', fitness_equipment: 'Salle de sport', indoor_cardio: 'Cardio', cardio_training: 'Cardio',
    hiit: 'Fractionné (HIIT)', elliptical: 'Elliptique', stair_climbing: 'Escaliers', floor_climbing: 'Escaliers',
    indoor_rowing: 'Rameur', jump_rope: 'Corde à sauter', yoga: 'Yoga', pilates: 'Pilates', mobility: 'Mobilité',
    stretching: 'Étirements', breathwork: 'Respiration', meditation: 'Méditation', dance: 'Danse',

    swimming: 'Natation', lap_swimming: 'Natation en piscine', open_water_swimming: 'Natation en eau libre',
    rowing: 'Aviron', kayaking: 'Kayak', paddling: 'Pagaie', stand_up_paddleboarding: 'Paddle', surfing: 'Surf',
    sailing: 'Voile', kitesurfing: 'Kitesurf', windsurfing: 'Planche à voile', diving: 'Plongée',

    skiing: 'Ski', resort_skiing: 'Ski de piste', resort_skiing_snowboarding: 'Ski ou snowboard', resort_snowboarding: 'Snowboard',
    backcountry_skiing: 'Ski de randonnée', backcountry_skiing_snowboarding: 'Ski de randonnée',
    cross_country_skiing: 'Ski de fond', skate_skiing: 'Ski de fond', skating: 'Patinage', ice_skating: 'Patinage',
    inline_skating: 'Roller',

    rock_climbing: 'Escalade', indoor_climbing: 'Escalade en salle', bouldering: 'Escalade de bloc',
    tennis: 'Tennis', table_tennis: 'Tennis de table', badminton: 'Badminton', squash: 'Squash', padel: 'Padel',
    pickleball: 'Pickleball', soccer: 'Football', basketball: 'Basket', volleyball: 'Volley', rugby: 'Rugby',
    handball: 'Handball', golf: 'Golf', boxing: 'Boxe', mixed_martial_arts: 'Arts martiaux',
    horseback_riding: 'Équitation', multi_sport: 'Multisport', triathlon: 'Triathlon'
  };

  const estCourse = (type) => Object.hasOwn(COURSES, type || 'route');

  const simplifier = (type) => type.replace(/_(v\d+|ws)$/, ''); // Garmin ajoute parfois « _v2 » ou « _ws »
  const RENFORCEMENTS = ['strength_training', 'fitness_equipment', 'indoor_cardio', 'cardio_training', 'hiit', 'pilates', 'mobility'];
  const estRenforcement = (type) => RENFORCEMENTS.includes(simplifier(type));
  // Tous les vélos, mais pas la moto (« motorcycling »).
  const estVelo = (type) => /(^|_)(cycling|biking|bike|bmx|cyclocross)(_|$)|^virtual_ride/.test(type);

  function nom(type) {
    if (estCourse(type)) return COURSES[type || 'route'];
    const simple = simplifier(type);
    return Object.hasOwn(NOMS, simple) ? NOMS[simple] : 'Autre activité';
  }

  const nombreDistance = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const formaterDistance = (km) => nombreDistance.format(km) + ' km';

  // « 45 min », « 1 h 00 », « 1 h 05 min 20 s ».
  function formaterDuree(total) {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h && !s) return h + ' h ' + String(m).padStart(2, '0');
    const morceaux = [];
    if (h) morceaux.push(h + ' h');
    if (m || h) morceaux.push((h ? String(m).padStart(2, '0') : m) + ' min');
    if (s) morceaux.push((h || m ? String(s).padStart(2, '0') : s) + ' s');
    return morceaux.join(' ');
  }

  // « 6:12 /km »
  function formaterAllure(km, secondes) {
    if (!km || !secondes) return null;
    const parKm = Math.round(secondes / km);
    return Math.floor(parKm / 60) + ':' + String(parKm % 60).padStart(2, '0') + ' /km';
  }

  // Sans les secondes, pour les longues durées : « 7 h 30 ».
  function formaterHeures(total) {
    const minutes = Math.round(total / 60);
    if (minutes < 60) return minutes + ' min';
    return Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0');
  }

  // De la plus récente à la plus ancienne.
  const comparer = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const plusRecente = (a, b) => comparer(b.date, a.date) || comparer(b.heure || '', a.heure || '');

  return { estCourse, estRenforcement, estVelo, simplifier, nom, formaterDistance, formaterDuree, formaterAllure, formaterHeures, plusRecente };
})();
