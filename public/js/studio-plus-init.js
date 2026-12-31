// Unified additive bootstrapper for Studio Plus upgrades:
//   1. 100+ Chrome Tab Optimizer & Eco-Mode (`perf-tabs.js`)
//   2. Detailed Interiors & New Indoor/Water Locations (`interiors-plus.js`)
//   3. Contextual Desk/Chair Seating & Real Water/Boat Driving (`scene-realism-plus.js`)
//   4. Random New-Story Character Faces & Series Character Lock (`char-lock.js` + `char-lock-ui.js`)
import { initPerfTabs } from './perf-tabs.js';
import { installInteriorsPlus } from './interiors-plus.js';
import { installSceneRealismPlus } from './scene-realism-plus.js';
import { installCharLockStageHook } from './char-lock.js';
import { rehydrateAllAutoLooks } from './auto-cast-ai.js';
import { initCharLockUi } from './char-lock-ui.js';
import { initAuthUi } from './auth-ui.js';
import { initFreeAiStoryUi } from './free-ai-story-ui.js';
import { initCustomGenresUi } from './custom-genres-ui.js';
import { installExplainerStage } from './explainer-stage.js';
import { initExplainerUi } from './explainer-ui.js';
import { initBrandPresetsUi } from './brand-presets-ui.js';
import { initPostKitUi } from './post-kit-ui.js';
import { initLibraryModal } from './library-modal.js';
import { installCinemaStage, initStageActorDrag } from './cinema-stage.js';
import { installCinemaAudioHooks } from './cinema-audio.js';
import { initThumbStylesPlus } from './thumb-styles-plus.js';
import { initBatchExport } from './batch-export.js';
import { initCinemaUi } from './cinema-ui.js';
import { PROP } from './places.js';
import { registerWorldFlagProps } from './flags-world.js';
import { openSeriesLocksModal } from './series-locks-modal.js';
import { clearAudioClipCache } from './audio.js';
import { clearThumbWorkCanvases } from './thumb.js';
import { installSceneWardrobeHook } from './scene-wardrobe.js';
import { initCoverPickerUi } from './cover-picker-ui.js';
import { initUndoHistory } from './undo-history.js';
import { initExportQueueUi } from './export-queue-ui.js';
import { initStudioProTools } from './studio-pro-tools.js';
import { initUxPowerPack } from './ux-power-pack.js';
import { initCreatorSuitePack } from './creator-suite-pack.js';
import { initReliabilityPack } from './reliability-pack.js';
import { initUpdateCheckerUi } from './update-checker-ui.js';
import { initDesktopAuthUi } from './desktop-auth-ui.js';
import { initDesktopEnhancements } from './desktop-enhancements.js';
import { installWorldPack } from './world-pack-init.js';
import { initWorldPackUi } from './world-pack-ui.js';
import { installRealismDetails } from './realism-details-fx.js';
import { installRoadmapFxOverlay } from './film-grain-fx.js';
import { initRoadmapSuiteUi } from './roadmap-suite-ui.js';
import { SETS, INDOOR } from './places.js';
import { LOOK, inHand } from './rig.js';
import { OBJECTS } from './objects.js';
import { INFO } from './names.js';
import { LOOK_KM } from './paste.js';
import { installKhmerAncientPack } from './khmer-ancient-pack.js';
import { PLACE, ROOM, DOOR } from './cuts.js';
import { INSIDE } from './staging.js';
import { installScaryHorrorPack } from './scary-horror-pack.js';
import { installScaryHorrorFx } from './scary-horror-fx.js';
import { RIDES } from './vehicles.js';
import { ACTIONS } from './catalog.js';
import { registerRideableAnimals } from './riding-animals-pack.js';
import { installLegendsHeroesPack } from './legends-heroes-pack.js';
import { installBattlePack } from './battle-pack.js';
import { installEpicPlacesPack } from './epic-places-pack.js';
import { installHeroActionFx } from './hero-action-fx.js';
import { initSubtitleStylesUi } from './subtitle-styles-ui.js';
import { installStoryMotionFx } from './story-motion-fx.js';
import { initStoryMotionUi } from './story-motion-ui.js';
import { initMusicAmbienceUi } from './music-ambience-ui.js';
import { initMega60kUi } from './mega-60k-ui.js';

// Immediately register sets, boat physics, furniture seating & char-lock hooks at module load
// so saved projects referencing new interiors (`classroom`, `bedroom`, `apartment`, `library`,
// `palace_hall`, `lake`) render cleanly on the very first paint.
installWorldPack();
registerRideableAnimals(RIDES, ACTIONS);
installScaryHorrorPack({ SETS, INDOOR, LOOK, LOOK_KM, ROOM, DOOR, INSIDE, PLACE });
installLegendsHeroesPack({ LOOK, LOOK_KM });
installKhmerAncientPack({ LOOK, LOOK_KM, OBJECTS, PROP, inHand, INFO });
installBattlePack({ SETS, PLACE });
installEpicPlacesPack({ SETS, PLACE });
rehydrateAllAutoLooks();
installInteriorsPlus();
installCharLockStageHook();
installSceneWardrobeHook();
installSceneRealismPlus();
installRealismDetails();
installScaryHorrorFx();
installHeroActionFx();
installStoryMotionFx();
installExplainerStage();
installCinemaStage();
installRoadmapFxOverlay();
installCinemaAudioHooks();
registerWorldFlagProps(PROP);

let booted = false;
export function initStudioPlus(studioHooks) {
  if (booted) return;
  booted = true;

  if (typeof document !== 'undefined' && !document.querySelector('link[href="/studio-plus.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/studio-plus.css';
    document.head.append(link);
  }

  initPerfTabs(studioHooks);
  initCharLockUi(studioHooks);
  initFreeAiStoryUi(studioHooks);
  initCustomGenresUi(studioHooks);
  initExplainerUi(studioHooks);
  initBrandPresetsUi(studioHooks);
  initPostKitUi(studioHooks);
  initLibraryModal(studioHooks);
  initWorldPackUi(studioHooks);
  initThumbStylesPlus();
  initBatchExport();
  initStageActorDrag(studioHooks);
  initCinemaUi(studioHooks);
  initRoadmapSuiteUi(studioHooks);
  initCoverPickerUi(studioHooks);
  initUndoHistory(studioHooks);
  if (typeof document !== 'undefined' && !document.querySelector('link[href="/studio-ux-pack.css"]')) {
    const uxLink = document.createElement('link');
    uxLink.rel = 'stylesheet';
    uxLink.href = '/studio-ux-pack.css';
    document.head.append(uxLink);
  }

  initExportQueueUi(studioHooks);
  initStudioProTools();
  const openCreatorSuite = initCreatorSuitePack();
  initUxPowerPack(openCreatorSuite);
  initSubtitleStylesUi(studioHooks);
  initStoryMotionUi(studioHooks);
  initMusicAmbienceUi(studioHooks);
  initMega60kUi(studioHooks);
  // Keep studio-pro.css last in <head> so the calibrated Pro Studio theme always wins the cascade
  if (typeof document !== 'undefined') {
    const proLink = document.querySelector('link[href="/studio-pro.css"]');
    if (proLink) document.head.append(proLink);
    else {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = '/studio-pro.css';
      document.head.append(l);
    }
  }
  initReliabilityPack();
  initUpdateCheckerUi();
  initDesktopAuthUi();
  initDesktopEnhancements(studioHooks);
  if (typeof location !== 'undefined' && /(?:\?|&)autodemo=1(?:&|$)/.test(location.search)) {
    import('./ui-guide-autodemo.js').catch(() => {});
  }
  initAuthUi();

  if (typeof window !== 'undefined' && window.studio) {
    window.studio.audioCacheClear = clearAudioClipCache;
    window.studio.thumbClear = clearThumbWorkCanvases;
    window.studio.openSeriesLocks = () => openSeriesLocksModal(studioHooks);
  }
}
