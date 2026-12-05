/* Cal Pal — interface text in Spanish and French.
   Keys are the English text, so English needs no table: a missing key simply shows the English.
   {name} placeholders are filled in by t(). Exports (.txt / .csv) stay in English on purpose:
   the Gemini coach reads them. Stored data (tag names on entries) also stays in English. */

const LANGS = [
  { code: 'en', label: 'English', locale: 'en-US' },
  { code: 'es', label: 'Español', locale: 'es' },
  { code: 'fr', label: 'Français', locale: 'fr' },
];

const STRINGS = {
  es: {
    // header, banners, nudge
    'Open menu': 'Abrir menú', 'Today': 'Hoy', 'Yesterday': 'Ayer', 'Progress': 'Progreso',
    'Share with Gemini': 'Compartir con Gemini', 'No backup in 30+ days': 'Sin copia en más de 30 días',
    'Back up now': 'Hacer copia', 'Update': 'Actualizar', 'Dismiss': 'Cerrar',
    'Yesterday you burned {n} kcal. Update it now the day is over?': 'Ayer quemaste {n} kcal. ¿Lo actualizas ahora que terminó el día?',
    'Add yesterday’s burned calories now the day is over?': '¿Agregas las calorías quemadas de ayer ahora que terminó el día?',
    // balance card
    'Energy balance': 'Balance de energía', 'Eaten': 'Comido', 'Burned': 'Quemado', 'Net': 'Neto', 'Weight': 'Peso',
    'Add': 'Agregar', 'Set calories burned': 'Calorías quemadas', '{n}% of burned': '{n}% de lo quemado',
    // feed
    'Nothing logged yet. Your first meal goes here.': 'Nada registrado aún. Tu primera comida va aquí.',
    'Nothing logged on this day.': 'Nada registrado este día.', 'Restore from a backup': 'Restaurar una copia',
    'Swipe left to delete.': 'Desliza a la izquierda para borrar.',
    'Dawn': 'Madrugada', 'Morning': 'Mañana', 'Early Afternoon': 'Mediodía', 'Early Aft.': 'Mediodía',
    'Afternoon': 'Tarde', 'Evening': 'Atardecer', 'Night': 'Noche', 'Late Night': 'Trasnoche',
    // dock
    'Pick a date': 'Elegir fecha', 'Log food or drink': 'Registrar comida o bebida',
    // drawer
    'Menu': 'Menú', 'Close': 'Cerrar', 'Share': 'Compartir', 'Back up': 'Copia', 'Restore': 'Restaurar',
    'Presets': 'Favoritos', 'Tags': 'Etiquetas', 'Cancel': 'Cancelar', 'Replace my data': 'Reemplazar mis datos',
    'Appearance': 'Apariencia', 'Language': 'Idioma', 'System': 'Sistema', 'Light': 'Claro', 'Dark': 'Oscuro',
    'Own time for each item': 'Hora propia por ítem', 'when logging several at once': 'al registrar varios a la vez',
    'Morning burn reminder': 'Recordatorio de la mañana',
    'update yesterday’s burned once the day is over': 'actualiza lo quemado ayer cuando termine el día',
    'Storage: persistent.': 'Almacenamiento: persistente.', 'Storage: not persistent yet.': 'Almacenamiento: aún no persistente.',
    'Storage: unknown.': 'Almacenamiento: desconocido.', 'Running from home screen.': 'Abierta desde la pantalla de inicio.',
    'Tip: add to Home Screen so iOS keeps your data.': 'Consejo: agrégala a la pantalla de inicio para que iOS guarde tus datos.',
    'Last backup/export: {date}.': 'Última copia/exportación: {date}.', 'No backup yet.': 'Sin copias aún.',
    '{n} entries.': '{n} registros.', 'Reopen Cal Pal to update the status bar too.': 'Vuelve a abrir Cal Pal para actualizar también la barra de estado.',
    // log sheet
    'Log': 'Registrar', 'Log · {day}': 'Registrar · {day}', 'Edit entry': 'Editar registro', 'When': 'Cuándo',
    'When · item {n}': 'Cuándo · ítem {n}', 'Time of day': 'Hora del día', 'What': 'Qué', 'Tag': 'Etiqueta',
    'Add another item': 'Agregar otro ítem', 'Save this item as a preset': 'Guardar este ítem como favorito',
    'Delete': 'Borrar', 'Add Entry': 'Agregar', 'Add {n} entries': 'Agregar {n} registros', 'Save': 'Guardar',
    'Save + add {n}': 'Guardar + agregar {n}', 'Less': 'Menos', 'More ({n})': 'Más ({n})', 'New tag': 'Nueva etiqueta',
    'e.g. 2 eggs + toast': 'p. ej. 2 huevos + pan', 'Next item': 'Siguiente ítem', 'Item {n} name': 'Nombre del ítem {n}',
    'Item {n} kcal': 'kcal del ítem {n}', 'Item {n} tag: {tag}': 'Etiqueta del ítem {n}: {tag}', 'not set': 'sin elegir',
    'Remove item {n}': 'Quitar ítem {n}', '× How many?': '× ¿Cuántos?', 'How many': 'Cuántos',
    'One less': 'Uno menos', 'One more': 'Uno más', '{n} kcal total': '{n} kcal en total', 'kcal is for one': 'kcal por unidad',
    'Item {n}: ': 'Ítem {n}: ', 'add a name.': 'agrega un nombre.', 'add calories (0 is fine).': 'agrega calorías (0 vale).',
    'pick a tag.': 'elige una etiqueta.', 'Deleted “{name}”': 'Borrado “{name}”', 'Undo': 'Deshacer',
    // number sheet
    'Burned · {day}': 'Quemado · {day}', 'Weigh-in · {day}': 'Peso · {day}', 'Clear': 'Borrar',
    'Total from Google Health / Fitbit (kcal).': 'Total de Google Health / Fitbit (kcal).',
    'Last: {kg} kg on {date}. ': 'Último: {kg} kg el {date}. ',
    'Goal {lo}–{hi} kg. One weigh-in per day, best in the morning.': 'Meta {lo}–{hi} kg. Un pesaje por día, mejor en la mañana.',
    'Whole number of kcal, please.': 'Un número entero de kcal, por favor.', 'Weight in kg, e.g. 84.6': 'Peso en kg, p. ej. 84.6',
    // presets, tags
    'Tick “Save this item as a preset” when you log. Suggestions also learn from what you log most.':
      'Marca “Guardar este ítem como favorito” al registrar. Las sugerencias también aprenden de lo que más registras.',
    'Removed preset “{name}”': 'Favorito quitado “{name}”', 'No presets.': 'Sin favoritos.', 'Remove preset {name}': 'Quitar favorito {name}',
    'Starred tags show first when you log. The rest sit under “More”.': 'Las etiquetas con estrella salen primero al registrar. El resto está en “Más”.',
    'Custom': 'Propia', 'Star {name}': 'Destacar {name}', 'Unstar {name}': 'Quitar estrella a {name}', 'Delete tag {name}': 'Borrar etiqueta {name}',
    'Deleted tag “{name}”': 'Etiqueta borrada “{name}”', 'Name, e.g. Empanadas': 'Nombre, p. ej. Empanadas', 'Colour': 'Color',
    'Colour {n}': 'Color {n}', 'Icon': 'Ícono', 'Save tag': 'Guardar etiqueta', 'Give it a name.': 'Ponle un nombre.',
    'That tag already exists.': 'Esa etiqueta ya existe.', 'Added tag “{name}”': 'Etiqueta agregada “{name}”',
    // progress
    'Range': 'Rango', '{n} day': '{n} día', '{n} days': '{n} días', 'Total eaten': 'Total comido', 'Avg eaten': 'Prom. comido',
    'Total burned': 'Total quemado', 'Avg burned': 'Prom. quemado', 'Total net': 'Neto total', 'Avg net': 'Prom. neto',
    'Weight now': 'Peso actual', 'Weight change': 'Cambio de peso', '{n} of {d} days logged': '{n} de {d} días registrados',
    'per logged day': 'por día registrado', '{x} with burn': '{x} con quemado', 'per day with burn': 'por día con quemado',
    '{x} with both': '{x} con ambos', 'per day': 'por día', 'weighed {date}': 'pesado el {date}', 'no weigh-in yet': 'sin pesajes aún',
    'in the last {x}': 'en los últimos {x}', '{n}-day streak': 'Racha de {n} días', '1-day streak': 'Racha de 1 día', 'No streak': 'Sin racha', 'Best': 'Mejor',
    'Logged today. See you tomorrow.': 'Registrado hoy. Nos vemos mañana.',
    'Log something today to keep it going.': 'Registra algo hoy para mantenerla.', 'Log something today to light it.': 'Registra algo hoy para encenderla.',
    'Eaten vs burned': 'Comido vs quemado', 'Deficit': 'Déficit', 'Near maint. / surplus': 'Cerca de mant. / superávit',
    'Goal 80–83 kg': 'Meta 80–83 kg', 'Tap the chart for a day’s numbers.': 'Toca el gráfico para ver un día.',
    '{day}: eaten {e} · burned {b} kcal': '{day}: comido {e} · quemado {b} kcal', '{day}: net {n}': '{day}: neto {n}',
    'not available': 'no disponible', 'Below the line is a deficit.': 'Debajo de la línea es déficit.',
    'Add Burned on a few days to see your net.': 'Agrega lo quemado en algunos días para ver tu neto.',
    'Shaded band is your 80–83 kg goal.': 'La franja sombreada es tu meta de 80–83 kg.',
    'Weigh in from the Today page to see a trend.': 'Pésate desde Hoy para ver la tendencia.', 'no weigh-in': 'sin pesaje',
    // share / backup
    'Date range': 'Rango de fechas', 'Longer ranges': 'Rangos más largos', 'Share text': 'Compartir texto', 'Copy': 'Copiar',
    '.txt file': 'Archivo .txt', '.csv file': 'Archivo .csv', 'All time': 'Todo', 'All': 'Todo', 'More': 'Más',
    '{n} day with data · {m} entries': '{n} día con datos · {m} registros', '{n} days with data · {m} entries': '{n} días con datos · {m} registros',
    'No data in this range.': 'Sin datos en este rango.', 'Copied. Paste it into Gemini.': 'Copiado. Pégalo en Gemini.',
    'Copy blocked. Use .txt file instead.': 'Copia bloqueada. Usa el archivo .txt.', 'Backup saved': 'Copia guardada',
    'Replace everything on this phone with {n} entries{span}? Your current {m} entries will be gone.':
      '¿Reemplazar todo en este teléfono con {n} registros{span}? Tus {m} registros actuales se perderán.',
    'Can’t restore: {msg}': 'No se puede restaurar: {msg}', 'Restored {n} entries': '{n} registros restaurados',
    'Could not save: storage is full. Back up now.': 'No se pudo guardar: el almacenamiento está lleno. Haz una copia ya.',
    // built-in tag names (stored in English, shown translated)
    'Meal': 'Comida', 'Chicken': 'Pollo', 'Meat': 'Carne', 'Fish & seafood': 'Pescado y mariscos', 'Eggs & dairy': 'Huevos y lácteos',
    'Bread & grains': 'Pan y granos', 'Pasta & noodles': 'Pasta y fideos', 'Soup': 'Sopa', 'Fruit & veg': 'Frutas y verduras',
    'Salty snacks': 'Snacks salados', 'Sweet snacks': 'Snacks dulces', 'Healthy snacks': 'Snacks saludables', 'Dessert': 'Postre',
    'Fast food': 'Comida rápida', 'Burgers': 'Hamburguesas', 'Pizza': 'Pizza', 'Drinks': 'Bebidas', 'Coffee & tea': 'Café y té',
    'Water': 'Agua', 'Soda': 'Gaseosa', 'Juice & smoothies': 'Jugos y batidos', 'Milk': 'Leche', 'Wine': 'Vino', 'Beer': 'Cerveza',
    'Cocktails & spirits': 'Cócteles y licores', 'Shake & supplement': 'Batidos y suplementos', 'Sauce & extras': 'Salsas y extras',
    'Snack': 'Snack', 'Protein': 'Proteína', 'Drink': 'Bebida', 'Alcoholic Beverage': 'Bebida alcohólica',
  },
  fr: {
    'Open menu': 'Ouvrir le menu', 'Today': 'Aujourd’hui', 'Yesterday': 'Hier', 'Progress': 'Progrès',
    'Share with Gemini': 'Partager avec Gemini', 'No backup in 30+ days': 'Pas de sauvegarde depuis 30+ jours',
    'Back up now': 'Sauvegarder', 'Update': 'Mettre à jour', 'Dismiss': 'Fermer',
    'Yesterday you burned {n} kcal. Update it now the day is over?': 'Hier, tu as brûlé {n} kcal. Le mettre à jour maintenant que la journée est finie ?',
    'Add yesterday’s burned calories now the day is over?': 'Ajouter les calories brûlées d’hier maintenant que la journée est finie ?',
    'Energy balance': 'Bilan énergétique', 'Eaten': 'Mangé', 'Burned': 'Brûlé', 'Net': 'Net', 'Weight': 'Poids',
    'Add': 'Ajouter', 'Set calories burned': 'Calories brûlées', '{n}% of burned': '{n} % du brûlé',
    'Nothing logged yet. Your first meal goes here.': 'Rien de noté. Ton premier repas va ici.',
    'Nothing logged on this day.': 'Rien de noté ce jour-là.', 'Restore from a backup': 'Restaurer une sauvegarde',
    'Swipe left to delete.': 'Glisse à gauche pour supprimer.',
    'Dawn': 'Aube', 'Morning': 'Matin', 'Early Afternoon': 'Midi', 'Early Aft.': 'Midi',
    'Afternoon': 'Après-midi', 'Evening': 'Soirée', 'Night': 'Nuit', 'Late Night': 'Tard le soir',
    'Pick a date': 'Choisir une date', 'Log food or drink': 'Noter un repas ou une boisson',
    'Menu': 'Menu', 'Close': 'Fermer', 'Share': 'Partager', 'Back up': 'Sauvegarder', 'Restore': 'Restaurer',
    'Presets': 'Favoris', 'Tags': 'Étiquettes', 'Cancel': 'Annuler', 'Replace my data': 'Remplacer mes données',
    'Appearance': 'Apparence', 'Language': 'Langue', 'System': 'Système', 'Light': 'Clair', 'Dark': 'Sombre',
    'Own time for each item': 'Heure propre à chaque élément', 'when logging several at once': 'quand tu en notes plusieurs',
    'Morning burn reminder': 'Rappel du matin',
    'update yesterday’s burned once the day is over': 'mettre à jour le brûlé d’hier une fois la journée finie',
    'Storage: persistent.': 'Stockage : persistant.', 'Storage: not persistent yet.': 'Stockage : pas encore persistant.',
    'Storage: unknown.': 'Stockage : inconnu.', 'Running from home screen.': 'Ouverte depuis l’écran d’accueil.',
    'Tip: add to Home Screen so iOS keeps your data.': 'Astuce : ajoute-la à l’écran d’accueil pour qu’iOS garde tes données.',
    'Last backup/export: {date}.': 'Dernière sauvegarde/export : {date}.', 'No backup yet.': 'Aucune sauvegarde.',
    '{n} entries.': '{n} entrées.', 'Reopen Cal Pal to update the status bar too.': 'Rouvre Cal Pal pour mettre aussi à jour la barre d’état.',
    'Log': 'Noter', 'Log · {day}': 'Noter · {day}', 'Edit entry': 'Modifier', 'When': 'Quand',
    'When · item {n}': 'Quand · élément {n}', 'Time of day': 'Moment', 'What': 'Quoi', 'Tag': 'Étiquette',
    'Add another item': 'Ajouter un élément', 'Save this item as a preset': 'Enregistrer comme favori',
    'Delete': 'Supprimer', 'Add Entry': 'Ajouter', 'Add {n} entries': 'Ajouter {n} entrées', 'Save': 'Enregistrer',
    'Save + add {n}': 'Enregistrer + ajouter {n}', 'Less': 'Moins', 'More ({n})': 'Plus ({n})', 'New tag': 'Nouvelle étiquette',
    'e.g. 2 eggs + toast': 'ex. 2 œufs + pain grillé', 'Next item': 'Élément suivant', 'Item {n} name': 'Nom de l’élément {n}',
    'Item {n} kcal': 'kcal de l’élément {n}', 'Item {n} tag: {tag}': 'Étiquette de l’élément {n} : {tag}', 'not set': 'non choisie',
    'Remove item {n}': 'Retirer l’élément {n}', '× How many?': '× Combien ?', 'How many': 'Combien',
    'One less': 'Un de moins', 'One more': 'Un de plus', '{n} kcal total': '{n} kcal au total', 'kcal is for one': 'kcal pour un',
    'Item {n}: ': 'Élément {n} : ', 'add a name.': 'ajoute un nom.', 'add calories (0 is fine).': 'ajoute les calories (0 va).',
    'pick a tag.': 'choisis une étiquette.', 'Deleted “{name}”': '« {name} » supprimé', 'Undo': 'Annuler',
    'Burned · {day}': 'Brûlé · {day}', 'Weigh-in · {day}': 'Pesée · {day}', 'Clear': 'Effacer',
    'Total from Google Health / Fitbit (kcal).': 'Total de Google Health / Fitbit (kcal).',
    'Last: {kg} kg on {date}. ': 'Dernier : {kg} kg le {date}. ',
    'Goal {lo}–{hi} kg. One weigh-in per day, best in the morning.': 'Objectif {lo}–{hi} kg. Une pesée par jour, idéalement le matin.',
    'Whole number of kcal, please.': 'Un nombre entier de kcal, s’il te plaît.', 'Weight in kg, e.g. 84.6': 'Poids en kg, ex. 84.6',
    'Tick “Save this item as a preset” when you log. Suggestions also learn from what you log most.':
      'Coche « Enregistrer comme favori » en notant. Les suggestions apprennent aussi de ce que tu notes le plus.',
    'Removed preset “{name}”': 'Favori « {name} » retiré', 'No presets.': 'Aucun favori.', 'Remove preset {name}': 'Retirer le favori {name}',
    'Starred tags show first when you log. The rest sit under “More”.': 'Les étiquettes étoilées apparaissent en premier. Les autres sont sous « Plus ».',
    'Custom': 'Perso', 'Star {name}': 'Étoiler {name}', 'Unstar {name}': 'Retirer l’étoile de {name}', 'Delete tag {name}': 'Supprimer l’étiquette {name}',
    'Deleted tag “{name}”': 'Étiquette « {name} » supprimée', 'Name, e.g. Empanadas': 'Nom, ex. Empanadas', 'Colour': 'Couleur',
    'Colour {n}': 'Couleur {n}', 'Icon': 'Icône', 'Save tag': 'Enregistrer l’étiquette', 'Give it a name.': 'Donne-lui un nom.',
    'That tag already exists.': 'Cette étiquette existe déjà.', 'Added tag “{name}”': 'Étiquette « {name} » ajoutée',
    'Range': 'Période', '{n} day': '{n} jour', '{n} days': '{n} jours', 'Total eaten': 'Total mangé', 'Avg eaten': 'Moy. mangé',
    'Total burned': 'Total brûlé', 'Avg burned': 'Moy. brûlé', 'Total net': 'Net total', 'Avg net': 'Moy. net',
    'Weight now': 'Poids actuel', 'Weight change': 'Évolution du poids', '{n} of {d} days logged': '{n} jours notés sur {d}',
    'per logged day': 'par jour noté', '{x} with burn': '{x} avec brûlé', 'per day with burn': 'par jour avec brûlé',
    '{x} with both': '{x} avec les deux', 'per day': 'par jour', 'weighed {date}': 'pesé le {date}', 'no weigh-in yet': 'pas encore de pesée',
    'in the last {x}': 'sur {x}', '{n}-day streak': 'Série de {n} jours', '1-day streak': 'Série de 1 jour', 'No streak': 'Pas de série', 'Best': 'Record',
    'Logged today. See you tomorrow.': 'Noté aujourd’hui. À demain.',
    'Log something today to keep it going.': 'Note quelque chose aujourd’hui pour la garder.', 'Log something today to light it.': 'Note quelque chose aujourd’hui pour l’allumer.',
    'Eaten vs burned': 'Mangé vs brûlé', 'Deficit': 'Déficit', 'Near maint. / surplus': 'Proche maintien / surplus',
    'Goal 80–83 kg': 'Objectif 80–83 kg', 'Tap the chart for a day’s numbers.': 'Touche le graphique pour voir un jour.',
    '{day}: eaten {e} · burned {b} kcal': '{day} : mangé {e} · brûlé {b} kcal', '{day}: net {n}': '{day} : net {n}',
    'not available': 'indisponible', 'Below the line is a deficit.': 'Sous la ligne, c’est un déficit.',
    'Add Burned on a few days to see your net.': 'Ajoute le brûlé sur quelques jours pour voir ton net.',
    'Shaded band is your 80–83 kg goal.': 'La bande grisée est ton objectif de 80–83 kg.',
    'Weigh in from the Today page to see a trend.': 'Pèse-toi depuis Aujourd’hui pour voir une tendance.', 'no weigh-in': 'pas de pesée',
    'Date range': 'Période', 'Longer ranges': 'Périodes plus longues', 'Share text': 'Partager le texte', 'Copy': 'Copier',
    '.txt file': 'Fichier .txt', '.csv file': 'Fichier .csv', 'All time': 'Tout', 'All': 'Tout', 'More': 'Plus',
    '{n} day with data · {m} entries': '{n} jour avec données · {m} entrées', '{n} days with data · {m} entries': '{n} jours avec données · {m} entrées',
    'No data in this range.': 'Aucune donnée sur cette période.', 'Copied. Paste it into Gemini.': 'Copié. Colle-le dans Gemini.',
    'Copy blocked. Use .txt file instead.': 'Copie bloquée. Utilise le fichier .txt.', 'Backup saved': 'Sauvegarde enregistrée',
    'Replace everything on this phone with {n} entries{span}? Your current {m} entries will be gone.':
      'Tout remplacer sur ce téléphone par {n} entrées{span} ? Tes {m} entrées actuelles seront perdues.',
    'Can’t restore: {msg}': 'Restauration impossible : {msg}', 'Restored {n} entries': '{n} entrées restaurées',
    'Could not save: storage is full. Back up now.': 'Enregistrement impossible : stockage plein. Sauvegarde maintenant.',
    'Meal': 'Repas', 'Chicken': 'Poulet', 'Meat': 'Viande', 'Fish & seafood': 'Poisson et fruits de mer', 'Eggs & dairy': 'Œufs et laitages',
    'Bread & grains': 'Pain et céréales', 'Pasta & noodles': 'Pâtes et nouilles', 'Soup': 'Soupe', 'Fruit & veg': 'Fruits et légumes',
    'Salty snacks': 'Snacks salés', 'Sweet snacks': 'Snacks sucrés', 'Healthy snacks': 'Snacks sains', 'Dessert': 'Dessert',
    'Fast food': 'Fast-food', 'Burgers': 'Burgers', 'Pizza': 'Pizza', 'Drinks': 'Boissons', 'Coffee & tea': 'Café et thé',
    'Water': 'Eau', 'Soda': 'Soda', 'Juice & smoothies': 'Jus et smoothies', 'Milk': 'Lait', 'Wine': 'Vin', 'Beer': 'Bière',
    'Cocktails & spirits': 'Cocktails et alcools', 'Shake & supplement': 'Shakes et compléments', 'Sauce & extras': 'Sauces et extras',
    'Snack': 'Snack', 'Protein': 'Protéines', 'Drink': 'Boisson', 'Alcoholic Beverage': 'Boisson alcoolisée',
  },
};

function currentLang() {
  try {
    const l = (JSON.parse(localStorage.getItem('calpal') || '{}').settings || {}).lang;
    if (LANGS.some((x) => x.code === l)) return l;
  } catch (e) { /* fall through */ }
  return 'en';
}
const LANG = currentLang();
const LOCALE = LANGS.find((x) => x.code === LANG).locale;

function t(key, vars) {
  const table = STRINGS[LANG];
  let s = (table && table[key]) || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}

// Translate the static page once: text that is exactly a key, plus placeholder / aria-label / title.
function translateStatic(root = document.body) {
  if (LANG === 'en') return;
  document.documentElement.lang = LANG;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const k = n.nodeValue.trim();
    if (k && STRINGS[LANG][k]) n.nodeValue = n.nodeValue.replace(k, STRINGS[LANG][k]);
  }
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach((e) => {
    for (const a of ['placeholder', 'aria-label', 'title']) {
      const v = e.getAttribute(a);
      if (v && STRINGS[LANG][v]) e.setAttribute(a, STRINGS[LANG][v]);
    }
  });
}
