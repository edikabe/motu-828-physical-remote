import { outputs, displayDb } from './volume.js';

const languages = ['fr', 'en', 'es', 'de'];
const index = Math.max(0, languages.indexOf(document.documentElement.lang));
export const lang = languages[index];
export const diagonal = `${(1.91).toLocaleString(lang)}″`;

// French, English, Spanish, German
const messages = {
  title: ['Prototype 3D de contrôleur', '3D controller prototype', 'Prototipo 3D de controlador', '3D-Prototyp des Controllers'],
  back: ['← Retour au projet', '← Back to project', '← Volver al proyecto', '← Zurück zum Projekt'],
  mode: ['Mode de contrôle', 'Control mode', 'Modo de control', 'Steuerungsmodus'],
  demo: ['Simulation', 'Simulation', 'Simulación', 'Simulation'],
  live: ['MOTU réelle', 'Live MOTU', 'MOTU real', 'Echte MOTU'],
  range: ['Vumètre plein à', 'Full scale at', 'Escala completa a', 'Vollausschlag bei'],
  palette: ['Palette de couleurs', 'Color palette', 'Paleta de colores', 'Farbpalette'],
  language: ['Langue', 'Language', 'Idioma', 'Sprache'],
  stage: ['Télécommande 3D', '3D remote control', 'Mando a distancia 3D', '3D-Fernbedienung'],
  controls: ['Commandes', 'Controls', 'Controles', 'Bedienung'],
  panel: ['Façade', 'Front panel', 'Panel frontal', 'Frontplatte'],
  previous: ['Façade précédente', 'Previous front panel', 'Panel frontal anterior', 'Vorherige Frontplatte'],
  next: ['Façade suivante', 'Next front panel', 'Panel frontal siguiente', 'Nächste Frontplatte'],
  view: ['Angle de vue', 'Viewing angle', 'Ángulo de visión', 'Blickwinkel'],
  close: ['Fermer', 'Close', 'Cerrar', 'Schließen'],
  musicHelp: [
    '<b>Jazz house</b> · En simulation, écoutez la sortie sélectionnée : MONITORING ou PHONES #1 et #2. Les sorties ligne restent silencieuses. Commencez à faible niveau.',
    '<b>Jazz house</b> · In simulation, listen to the selected output: MONITORING, PHONES #1 or PHONES #2. Line outputs stay silent. Start at low volume.',
    '<b>Jazz house</b> · En la simulación, escucha la salida seleccionada: MONITORING, PHONES #1 o PHONES #2. Las salidas de línea permanecen en silencio. Empieza con el volumen bajo.',
    '<b>Jazz house</b> · In der Simulation hörst du den ausgewählten Ausgang: MONITORING, PHONES #1 oder PHONES #2. Die Line-Ausgänge bleiben stumm. Beginne mit niedriger Lautstärke.',
  ],
  volumeHelp: [
    '<b>Volume</b> · Glissez la molette vers le haut ou la droite pour augmenter, vers le bas ou la gauche pour diminuer. Le défilement au survol et les touches ↑ ↓ règlent aussi le volume.',
    '<b>Volume</b> · Drag the knob up or right to increase the volume, down or left to decrease it. You can also scroll over the knob or use the ↑ ↓ keys.',
    '<b>Volumen</b> · Arrastra el mando hacia arriba o a la derecha para subir el volumen, hacia abajo o a la izquierda para bajarlo. También puedes usar la rueda del ratón sobre el mando o las teclas ↑ ↓.',
    '<b>Lautstärke</b> · Ziehe den Regler nach oben oder rechts, um die Lautstärke zu erhöhen, nach unten oder links, um sie zu senken. Du kannst auch über dem Regler scrollen oder die Tasten ↑ ↓ verwenden.',
  ],
  outputHelp: [
    '<b>Sortie</b> · Utilisez les boutons ‹ et › sur la façade ou les touches d’accès direct du modèle B.',
    '<b>Output</b> · Use the ‹ and › buttons on the front panel or the direct access keys on model B.',
    '<b>Salida</b> · Usa los botones ‹ y › del panel frontal o las teclas de acceso directo del modelo B.',
    '<b>Ausgang</b> · Verwende die Tasten ‹ und › auf der Frontplatte oder die Direktwahltasten von Modell B.',
  ],
  panelHelp: [
    '<b>Façade</b> · Comparez les modèles avec ← et →. Changer de vue ne modifie pas le son.',
    '<b>Front panel</b> · Compare models with ← and →. Changing the view does not affect the sound.',
    '<b>Panel frontal</b> · Compara los modelos con ← y →. Cambiar de vista no afecta al sonido.',
    '<b>Frontplatte</b> · Vergleiche die Modelle mit ← und →. Ein Wechsel der Ansicht ändert den Klang nicht.',
  ],
  modesHelp: [
    '<b>MUTE</b> coupe la sortie sélectionnée. <b>MONO</b> est réservé à MONITORING. Voyant éteint : indisponible ou état inconnu. Vert : disponible et inactif. Orange : actif.',
    '<b>MUTE</b> silences the selected output. <b>MONO</b> is only available for MONITORING. Light off: unavailable or unknown state. Green: available but inactive. Orange: active.',
    '<b>MUTE</b> silencia la salida seleccionada. <b>MONO</b> solo está disponible para MONITORING. Indicador apagado: no disponible o estado desconocido. Verde: disponible e inactivo. Naranja: activo.',
    '<b>MUTE</b> schaltet den ausgewählten Ausgang stumm. <b>MONO</b> ist nur für MONITORING verfügbar. Anzeige aus: nicht verfügbar oder Status unbekannt. Grün: verfügbar und inaktiv. Orange: aktiv.',
  ],
  stop: ['■ Arrêter', '■ Stop', '■ Detener', '■ Stoppen'],
  musicError: ['Musique indisponible', 'Music unavailable', 'Música no disponible', 'Musik nicht verfügbar'],
  retry: ['Audio indisponible · Réessayer', 'Audio unavailable · Retry', 'Audio no disponible · Reintentar', 'Audio nicht verfügbar · Erneut versuchen'],
  unknown: ['Volume inconnu · Vérifiez CueMix', 'Volume unknown · Check CueMix', 'Volumen desconocido · Comprueba CueMix', 'Lautstärke unbekannt · CueMix prüfen'],
  noModes: ['Volume estimé · MUTE et MONO indisponibles', 'Estimated volume · MUTE and MONO unavailable', 'Volumen estimado · MUTE y MONO no disponibles', 'Lautstärke geschätzt · MUTE und MONO nicht verfügbar'],
  estimated: ['Volume et modes estimés', 'Estimated volume and modes', 'Volumen y modos estimados', 'Lautstärke und Modi geschätzt'],
  silent: ['Simulation · Sortie silencieuse', 'Simulation · Silent output', 'Simulación · Salida en silencio', 'Simulation · Ausgang stumm'],
  interactive: ['Simulation interactive', 'Interactive simulation', 'Simulación interactiva', 'Interaktive Simulation'],
  connected: ['Connecté', 'Connected', 'Conectado', 'Verbunden'],
  reconnect: ['Déconnecté · Reconnexion dans', 'Disconnected · Reconnecting in', 'Desconectado · Reconexión en', 'Getrennt · Neuverbindung in'],
  connecting: ['Connexion…', 'Connecting…', 'Conectando…', 'Verbindung wird hergestellt…'],
  webgl: [
    'Affichage 3D impossible. Vérifiez la prise en charge de WebGL 2.',
    'Cannot display the 3D model. Check for WebGL 2 support.',
    'No se puede mostrar el modelo 3D. Comprueba la compatibilidad con WebGL 2.',
    '3D-Modell kann nicht angezeigt werden. Prüfe, ob WebGL 2 unterstützt wird.',
  ],
  screen: ['Écran cible', 'Target display', 'Pantalla prevista', 'Geplantes Display'],
  studio: ['Studio', 'Studio', 'Estudio', 'Studio'],
  direct: ['Accès direct', 'Direct access', 'Acceso directo', 'Direktwahl'],
  compact: ['Compacte', 'Compact', 'Compacto', 'Kompakt'],
  '3d': ['Vue 3D', '3D view', 'Vista 3D', '3D-Ansicht'],
  top: ['Vue de dessus', 'Top view', 'Vista superior', 'Draufsicht'],
  left: ['Trois-quarts gauche', 'Left three-quarter view', 'Tres cuartos izquierdo', 'Schräg von links'],
  right: ['Trois-quarts droit', 'Right three-quarter view', 'Tres cuartos derecho', 'Schräg von rechts'],
  front: ['Vue de face', 'Front view', 'Vista frontal', 'Vorderansicht'],
  rear: ['Vue arrière', 'Rear view', 'Vista trasera', 'Rückansicht'],
  bottom: ['Vue du dessous', 'Bottom view', 'Vista inferior', 'Unteransicht'],
  unavailable: ['indisponible', 'unavailable', 'no disponible', 'nicht verfügbar'],
  active: ['actif', 'active', 'activo', 'aktiv'],
  inactive: ['inactif', 'inactive', 'inactivo', 'inaktiv'],
  output: ['Sortie', 'Output', 'Salida', 'Ausgang'],
  previousOutput: ['Sortie précédente', 'Previous output', 'Salida anterior', 'Vorheriger Ausgang'],
  nextOutput: ['Sortie suivante', 'Next output', 'Salida siguiente', 'Nächster Ausgang'],
  volume: ['Volume', 'Volume', 'Volumen', 'Lautstärke'],
};

export const t = key => messages[key][index];

export function levelText(output, db) {
  const value = db == null ? t('unknown') : `${displayDb(db)} dB`;
  return `${outputs[output]}${lang === 'fr' ? ' :' : ':'} ${value}`;
}

export function translatePage() {
  document.title = `MOTU 828 · ${t('title')}`;
  for (const el of document.querySelectorAll('[data-i18n]')) el.innerHTML = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-aria]')) el.setAttribute('aria-label', t(el.dataset.aria));
}
